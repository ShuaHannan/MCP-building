#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { Client, ConnectConfig } from "ssh2";
import { z } from "zod";
import * as fs from "fs";
import * as path from "path";

// Configuration schema
const ConfigSchema = z.object({
  host: z.string(),
  port: z.number().default(22),
  username: z.string(),
  privateKeyPath: z.string().optional(),
  password: z.string().optional(),
  timeout: z.number().default(30000),
});

type Config = z.infer<typeof ConfigSchema>;

// Tool input schemas
const ExecuteCommandSchema = z.object({
  command: z.string().describe("The command to execute on the remote server"),
  timeout: z.number().optional().describe("Command timeout in milliseconds (default: 30000)"),
});

const ExecuteScriptSchema = z.object({
  script: z.string().describe("Multi-line script to execute"),
  interpreter: z.string().default("bash").describe("Script interpreter (bash, sh, python, etc.)"),
  timeout: z.number().optional().describe("Script timeout in milliseconds"),
});

class SSHMCPServer {
  private server: Server;
  private config: Config;

  constructor() {
    this.server = new Server(
      {
        name: "unraid-ssh-mcp",
        version: "1.0.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // Load configuration from environment variables
    this.config = this.loadConfig();
    this.setupHandlers();
    this.setupErrorHandling();
  }

  private loadConfig(): Config {
    const config = {
      host: process.env.SSH_HOST || "localhost",
      port: parseInt(process.env.SSH_PORT || "22"),
      username: process.env.SSH_USER || "root",
      privateKeyPath: process.env.SSH_KEY_PATH,
      password: process.env.SSH_PASSWORD,
      timeout: parseInt(process.env.SSH_TIMEOUT || "30000"),
    };

    return ConfigSchema.parse(config);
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
          case "ssh_execute":
            return await this.handleExecuteCommand(request.params.arguments);

          case "ssh_execute_script":
            return await this.handleExecuteScript(request.params.arguments);

          case "ssh_test_connection":
            return await this.handleTestConnection();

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
        name: "ssh_execute",
        description:
          "Execute a command on the Unraid server via SSH. Returns stdout, stderr, and exit code. " +
          "Use this for running system commands, managing services, checking status, etc.",
        inputSchema: {
          type: "object",
          properties: {
            command: {
              type: "string",
              description: "The command to execute on the remote server",
            },
            timeout: {
              type: "number",
              description: "Command timeout in milliseconds (default: 30000)",
            },
          },
          required: ["command"],
        },
      },
      {
        name: "ssh_execute_script",
        description:
          "Execute a multi-line script on the Unraid server. Useful for complex operations " +
          "that require multiple commands or control flow. The script is executed atomically.",
        inputSchema: {
          type: "object",
          properties: {
            script: {
              type: "string",
              description: "Multi-line script to execute",
            },
            interpreter: {
              type: "string",
              description: "Script interpreter (bash, sh, python, etc.)",
              default: "bash",
            },
            timeout: {
              type: "number",
              description: "Script timeout in milliseconds",
            },
          },
          required: ["script"],
        },
      },
      {
        name: "ssh_test_connection",
        description:
          "Test the SSH connection to the Unraid server. Returns connection status and basic system information.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ];
  }

  private async createSSHClient(): Promise<Client> {
    return new Promise((resolve, reject) => {
      const client = new Client();

      const connectConfig: ConnectConfig = {
        host: this.config.host,
        port: this.config.port,
        username: this.config.username,
        readyTimeout: this.config.timeout,
      };

      // Add authentication method
      if (this.config.privateKeyPath) {
        try {
          connectConfig.privateKey = fs.readFileSync(
            path.resolve(this.config.privateKeyPath)
          );
        } catch (error) {
          reject(new Error(`Failed to read private key: ${error}`));
          return;
        }
      } else if (this.config.password) {
        connectConfig.password = this.config.password;
      } else {
        reject(new Error("No authentication method provided (privateKey or password)"));
        return;
      }

      client.on("ready", () => resolve(client));
      client.on("error", (err) => reject(err));

      client.connect(connectConfig);
    });
  }

  private async executeCommand(
    command: string,
    timeout?: number
  ): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    const client = await this.createSSHClient();

    try {
      return await new Promise((resolve, reject) => {
        let stdout = "";
        let stderr = "";
        let timedOut = false;

        const timer = setTimeout(() => {
          timedOut = true;
          client.end();
          reject(new Error(`Command timed out after ${timeout || this.config.timeout}ms`));
        }, timeout || this.config.timeout);

        client.exec(command, (err, stream) => {
          if (err) {
            clearTimeout(timer);
            reject(err);
            return;
          }

          stream.on("data", (data: Buffer) => {
            stdout += data.toString();
          });

          stream.stderr.on("data", (data: Buffer) => {
            stderr += data.toString();
          });

          stream.on("close", (exitCode: number) => {
            clearTimeout(timer);
            if (!timedOut) {
              resolve({ stdout, stderr, exitCode });
            }
          });
        });
      });
    } finally {
      client.end();
    }
  }

  private async handleExecuteCommand(args: unknown) {
    const parsed = ExecuteCommandSchema.parse(args);
    const result = await this.executeCommand(parsed.command, parsed.timeout);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              command: parsed.command,
              exitCode: result.exitCode,
              stdout: result.stdout,
              stderr: result.stderr,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  private async handleExecuteScript(args: unknown) {
    const parsed = ExecuteScriptSchema.parse(args);

    // Create a temporary script file and execute it
    const scriptCommand = `
tmpfile=$(mktemp)
cat > "$tmpfile" << 'SCRIPT_EOF'
${parsed.script}
SCRIPT_EOF
${parsed.interpreter} "$tmpfile"
exit_code=$?
rm -f "$tmpfile"
exit $exit_code
    `.trim();

    const result = await this.executeCommand(scriptCommand, parsed.timeout);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              interpreter: parsed.interpreter,
              exitCode: result.exitCode,
              stdout: result.stdout,
              stderr: result.stderr,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  private async handleTestConnection() {
    try {
      const result = await this.executeCommand("uname -a && uptime && df -h /");

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                status: "connected",
                host: this.config.host,
                port: this.config.port,
                username: this.config.username,
                systemInfo: result.stdout,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                status: "failed",
                error: error instanceof Error ? error.message : String(error),
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("Unraid SSH MCP Server running on stdio");
    console.error(`Connected to: ${this.config.username}@${this.config.host}:${this.config.port}`);
  }
}

const server = new SSHMCPServer();
server.run().catch(console.error);
