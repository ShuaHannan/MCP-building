#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import Docker from "dockerode";
import { z } from "zod";

// Configuration schema
const ConfigSchema = z.object({
  socketPath: z.string().optional(),
  host: z.string().optional(),
  port: z.number().optional(),
  protocol: z.enum(["http", "https", "ssh"]).optional(),
});

type Config = z.infer<typeof ConfigSchema>;

// Tool input schemas
const ListContainersSchema = z.object({
  all: z.boolean().default(true).describe("Include stopped containers"),
  filters: z.record(z.array(z.string())).optional().describe("Filter containers"),
});

const InspectContainerSchema = z.object({
  containerId: z.string().describe("Container ID or name"),
});

const ContainerLogsSchema = z.object({
  containerId: z.string().describe("Container ID or name"),
  tail: z.number().default(100).describe("Number of lines to show from end"),
  follow: z.boolean().default(false).describe("Follow log output"),
  timestamps: z.boolean().default(false).describe("Show timestamps"),
});

const ContainerControlSchema = z.object({
  containerId: z.string().describe("Container ID or name"),
  action: z.enum(["start", "stop", "restart", "pause", "unpause"]).describe("Action to perform"),
  timeout: z.number().optional().describe("Timeout for stop/restart in seconds"),
});

const CreateContainerSchema = z.object({
  name: z.string().describe("Container name"),
  image: z.string().describe("Image to use"),
  env: z.array(z.string()).optional().describe("Environment variables (KEY=value)"),
  ports: z.record(z.array(z.object({
    HostPort: z.string(),
  }))).optional().describe("Port bindings"),
  volumes: z.record(z.object({
    bind: z.string(),
    mode: z.string().optional(),
  })).optional().describe("Volume mounts"),
  restart: z.string().default("unless-stopped").describe("Restart policy"),
  networkMode: z.string().optional().describe("Network mode"),
  command: z.union([z.string(), z.array(z.string())]).optional().describe("Command to run"),
});

const RemoveContainerSchema = z.object({
  containerId: z.string().describe("Container ID or name"),
  force: z.boolean().default(false).describe("Force removal of running container"),
  removeVolumes: z.boolean().default(false).describe("Remove associated volumes"),
});

const ListImagesSchema = z.object({
  all: z.boolean().default(false).describe("Show all images (including intermediates)"),
});

const PullImageSchema = z.object({
  image: z.string().describe("Image name (e.g., nginx:latest)"),
});

const NetworkListSchema = z.object({
  filters: z.record(z.array(z.string())).optional().describe("Filter networks"),
});

const VolumeListSchema = z.object({
  filters: z.record(z.array(z.string())).optional().describe("Filter volumes"),
});

class DockerMCPServer {
  private server: Server;
  private docker: Docker;

  constructor() {
    this.server = new Server(
      {
        name: "unraid-docker-mcp",
        version: "1.0.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.docker = this.initializeDocker();
    this.setupHandlers();
    this.setupErrorHandling();
  }

  private initializeDocker(): Docker {
    const config = this.loadConfig();

    if (config.socketPath) {
      return new Docker({ socketPath: config.socketPath });
    } else if (config.host) {
      return new Docker({
        host: config.host,
        port: config.port,
        protocol: config.protocol,
      });
    } else {
      // Default to local socket
      return new Docker({ socketPath: "/var/run/docker.sock" });
    }
  }

  private loadConfig(): Config {
    const dockerHost = process.env.DOCKER_HOST;

    if (dockerHost) {
      // Parse DOCKER_HOST environment variable
      // Examples: unix:///var/run/docker.sock, tcp://host:2375, ssh://user@host
      if (dockerHost.startsWith("unix://")) {
        return { socketPath: dockerHost.replace("unix://", "") };
      } else if (dockerHost.startsWith("tcp://")) {
        const url = new URL(dockerHost);
        return {
          host: url.hostname,
          port: parseInt(url.port) || 2375,
          protocol: "http",
        };
      } else if (dockerHost.startsWith("ssh://")) {
        const url = new URL(dockerHost);
        return {
          host: url.hostname,
          port: parseInt(url.port) || 22,
          protocol: "ssh",
        };
      }
    }

    return {
      socketPath: process.env.DOCKER_SOCKET || "/var/run/docker.sock",
    };
  }

  private setupErrorHandling(): void {
    this.server.onerror = (error) => {
      console.error("[MCP Error]", error);
    };

    process.on("SIGINT", async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private setupHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: this.getTools(),
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        switch (request.params.name) {
          case "docker_list_containers":
            return await this.handleListContainers(request.params.arguments);

          case "docker_inspect_container":
            return await this.handleInspectContainer(request.params.arguments);

          case "docker_container_logs":
            return await this.handleContainerLogs(request.params.arguments);

          case "docker_container_control":
            return await this.handleContainerControl(request.params.arguments);

          case "docker_create_container":
            return await this.handleCreateContainer(request.params.arguments);

          case "docker_remove_container":
            return await this.handleRemoveContainer(request.params.arguments);

          case "docker_list_images":
            return await this.handleListImages(request.params.arguments);

          case "docker_pull_image":
            return await this.handlePullImage(request.params.arguments);

          case "docker_list_networks":
            return await this.handleListNetworks(request.params.arguments);

          case "docker_list_volumes":
            return await this.handleListVolumes(request.params.arguments);

          case "docker_system_info":
            return await this.handleSystemInfo();

          default:
            throw new Error(`Unknown tool: ${request.params.name}`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
          content: [
            {
              type: "text",
              text: `Error: ${errorMessage}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  private getTools(): Tool[] {
    return [
      {
        name: "docker_list_containers",
        description: "List all Docker containers on the Unraid server",
        inputSchema: {
          type: "object",
          properties: {
            all: {
              type: "boolean",
              description: "Include stopped containers",
              default: true,
            },
            filters: {
              type: "object",
              description: "Filter containers (e.g., {\"status\": [\"running\"]})",
            },
          },
        },
      },
      {
        name: "docker_inspect_container",
        description: "Get detailed information about a specific container",
        inputSchema: {
          type: "object",
          properties: {
            containerId: {
              type: "string",
              description: "Container ID or name",
            },
          },
          required: ["containerId"],
        },
      },
      {
        name: "docker_container_logs",
        description: "Get logs from a container",
        inputSchema: {
          type: "object",
          properties: {
            containerId: {
              type: "string",
              description: "Container ID or name",
            },
            tail: {
              type: "number",
              description: "Number of lines to show from end",
              default: 100,
            },
            timestamps: {
              type: "boolean",
              description: "Show timestamps",
              default: false,
            },
          },
          required: ["containerId"],
        },
      },
      {
        name: "docker_container_control",
        description: "Control container lifecycle (start, stop, restart, pause, unpause)",
        inputSchema: {
          type: "object",
          properties: {
            containerId: {
              type: "string",
              description: "Container ID or name",
            },
            action: {
              type: "string",
              enum: ["start", "stop", "restart", "pause", "unpause"],
              description: "Action to perform",
            },
            timeout: {
              type: "number",
              description: "Timeout for stop/restart in seconds",
            },
          },
          required: ["containerId", "action"],
        },
      },
      {
        name: "docker_create_container",
        description: "Create a new Docker container",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Container name",
            },
            image: {
              type: "string",
              description: "Image to use",
            },
            env: {
              type: "array",
              items: { type: "string" },
              description: "Environment variables (KEY=value)",
            },
            ports: {
              type: "object",
              description: "Port bindings (e.g., {\"80/tcp\": [{\"HostPort\": \"8080\"}]})",
            },
            volumes: {
              type: "object",
              description: "Volume mounts",
            },
            restart: {
              type: "string",
              description: "Restart policy",
              default: "unless-stopped",
            },
            networkMode: {
              type: "string",
              description: "Network mode",
            },
            command: {
              description: "Command to run",
            },
          },
          required: ["name", "image"],
        },
      },
      {
        name: "docker_remove_container",
        description: "Remove a container",
        inputSchema: {
          type: "object",
          properties: {
            containerId: {
              type: "string",
              description: "Container ID or name",
            },
            force: {
              type: "boolean",
              description: "Force removal of running container",
              default: false,
            },
            removeVolumes: {
              type: "boolean",
              description: "Remove associated volumes",
              default: false,
            },
          },
          required: ["containerId"],
        },
      },
      {
        name: "docker_list_images",
        description: "List all Docker images",
        inputSchema: {
          type: "object",
          properties: {
            all: {
              type: "boolean",
              description: "Show all images (including intermediates)",
              default: false,
            },
          },
        },
      },
      {
        name: "docker_pull_image",
        description: "Pull a Docker image from registry",
        inputSchema: {
          type: "object",
          properties: {
            image: {
              type: "string",
              description: "Image name (e.g., nginx:latest)",
            },
          },
          required: ["image"],
        },
      },
      {
        name: "docker_list_networks",
        description: "List Docker networks",
        inputSchema: {
          type: "object",
          properties: {
            filters: {
              type: "object",
              description: "Filter networks",
            },
          },
        },
      },
      {
        name: "docker_list_volumes",
        description: "List Docker volumes",
        inputSchema: {
          type: "object",
          properties: {
            filters: {
              type: "object",
              description: "Filter volumes",
            },
          },
        },
      },
      {
        name: "docker_system_info",
        description: "Get Docker system information and stats",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ];
  }

  private async handleListContainers(args: unknown) {
    const parsed = ListContainersSchema.parse(args);
    const containers = await this.docker.listContainers({
      all: parsed.all,
      filters: parsed.filters,
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(containers, null, 2),
        },
      ],
    };
  }

  private async handleInspectContainer(args: unknown) {
    const parsed = InspectContainerSchema.parse(args);
    const container = this.docker.getContainer(parsed.containerId);
    const info = await container.inspect();

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(info, null, 2),
        },
      ],
    };
  }

  private async handleContainerLogs(args: unknown) {
    const parsed = ContainerLogsSchema.parse(args);
    const container = this.docker.getContainer(parsed.containerId);

    const logs = await container.logs({
      stdout: true,
      stderr: true,
      tail: parsed.tail,
      timestamps: parsed.timestamps,
    });

    return {
      content: [
        {
          type: "text",
          text: logs.toString("utf-8"),
        },
      ],
    };
  }

  private async handleContainerControl(args: unknown) {
    const parsed = ContainerControlSchema.parse(args);
    const container = this.docker.getContainer(parsed.containerId);

    let result: any;
    switch (parsed.action) {
      case "start":
        result = await container.start();
        break;
      case "stop":
        result = await container.stop({ t: parsed.timeout });
        break;
      case "restart":
        result = await container.restart({ t: parsed.timeout });
        break;
      case "pause":
        result = await container.pause();
        break;
      case "unpause":
        result = await container.unpause();
        break;
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              containerId: parsed.containerId,
              action: parsed.action,
              status: "success",
            },
            null,
            2
          ),
        },
      ],
    };
  }

  private async handleCreateContainer(args: unknown) {
    const parsed = CreateContainerSchema.parse(args);

    const container = await this.docker.createContainer({
      name: parsed.name,
      Image: parsed.image,
      Env: parsed.env,
      ExposedPorts: parsed.ports ? Object.keys(parsed.ports).reduce((acc, port) => {
        acc[port] = {};
        return acc;
      }, {} as any) : undefined,
      HostConfig: {
        PortBindings: parsed.ports,
        Binds: parsed.volumes ? Object.entries(parsed.volumes).map(
          ([source, target]) => `${source}:${target.bind}${target.mode ? ':' + target.mode : ''}`
        ) : undefined,
        RestartPolicy: {
          Name: parsed.restart,
        },
        NetworkMode: parsed.networkMode,
      },
      Cmd: typeof parsed.command === "string" ? parsed.command.split(" ") : parsed.command,
    });

    const info = await container.inspect();

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              id: info.Id,
              name: info.Name,
              status: "created",
            },
            null,
            2
          ),
        },
      ],
    };
  }

  private async handleRemoveContainer(args: unknown) {
    const parsed = RemoveContainerSchema.parse(args);
    const container = this.docker.getContainer(parsed.containerId);

    await container.remove({
      force: parsed.force,
      v: parsed.removeVolumes,
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              containerId: parsed.containerId,
              status: "removed",
            },
            null,
            2
          ),
        },
      ],
    };
  }

  private async handleListImages(args: unknown) {
    const parsed = ListImagesSchema.parse(args);
    const images = await this.docker.listImages({ all: parsed.all });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(images, null, 2),
        },
      ],
    };
  }

  private async handlePullImage(args: unknown) {
    const parsed = PullImageSchema.parse(args);

    return new Promise((resolve, reject) => {
      this.docker.pull(parsed.image, (err: any, stream: any) => {
        if (err) {
          reject(err);
          return;
        }

        let output = "";

        stream.on("data", (chunk: Buffer) => {
          output += chunk.toString();
        });

        stream.on("end", () => {
          resolve({
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    image: parsed.image,
                    status: "pulled",
                    output: output,
                  },
                  null,
                  2
                ),
              },
            ],
          });
        });

        stream.on("error", reject);
      });
    });
  }

  private async handleListNetworks(args: unknown) {
    const parsed = NetworkListSchema.parse(args);
    const networks = await this.docker.listNetworks({ filters: parsed.filters });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(networks, null, 2),
        },
      ],
    };
  }

  private async handleListVolumes(args: unknown) {
    const parsed = VolumeListSchema.parse(args);
    const volumes = await this.docker.listVolumes({ filters: parsed.filters });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(volumes, null, 2),
        },
      ],
    };
  }

  private async handleSystemInfo() {
    const info = await this.docker.info();

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(info, null, 2),
        },
      ],
    };
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("Unraid Docker MCP Server running on stdio");
  }
}

const server = new DockerMCPServer();
server.run().catch(console.error);
