# Docker MCP Server

Manage Docker containers, images, networks, and volumes on your Unraid server through the Model Context Protocol.

## Features

- List, inspect, and control containers
- View container logs
- Create and remove containers
- Manage images (list, pull)
- List networks and volumes
- Get Docker system information
- Support for local and remote Docker hosts

## Installation

```bash
cd servers/docker
npm install
npm run build
```

## Configuration

### Environment Variables

```bash
# Local socket (default)
DOCKER_SOCKET=/var/run/docker.sock

# Or remote Docker host
DOCKER_HOST=tcp://unraid.local:2375
DOCKER_HOST=ssh://root@unraid.local
DOCKER_HOST=unix:///var/run/docker.sock
```

### Claude Desktop Configuration

#### Local Docker (if running on Unraid)

```json
{
  "mcpServers": {
    "unraid-docker": {
      "command": "node",
      "args": ["/absolute/path/to/servers/docker/dist/index.js"]
    }
  }
}
```

#### Remote Docker via SSH

```json
{
  "mcpServers": {
    "unraid-docker": {
      "command": "node",
      "args": ["/absolute/path/to/servers/docker/dist/index.js"],
      "env": {
        "DOCKER_HOST": "ssh://root@unraid.local"
      }
    }
  }
}
```

## Tools

### docker_list_containers

List all containers on the Unraid server.

**Input:**
- `all` (boolean, default: true): Include stopped containers
- `filters` (object, optional): Filter containers

**Example:**
```json
{
  "all": true,
  "filters": {
    "status": ["running"]
  }
}
```

### docker_inspect_container

Get detailed information about a specific container.

**Input:**
- `containerId` (string, required): Container ID or name

### docker_container_logs

Get logs from a container.

**Input:**
- `containerId` (string, required): Container ID or name
- `tail` (number, default: 100): Number of lines to show
- `timestamps` (boolean, default: false): Show timestamps

### docker_container_control

Control container lifecycle.

**Input:**
- `containerId` (string, required): Container ID or name
- `action` (string, required): One of: start, stop, restart, pause, unpause
- `timeout` (number, optional): Timeout for stop/restart in seconds

**Example:**
```json
{
  "containerId": "plex",
  "action": "restart",
  "timeout": 10
}
```

### docker_create_container

Create a new Docker container.

**Input:**
- `name` (string, required): Container name
- `image` (string, required): Image to use
- `env` (array, optional): Environment variables
- `ports` (object, optional): Port bindings
- `volumes` (object, optional): Volume mounts
- `restart` (string, default: "unless-stopped"): Restart policy
- `networkMode` (string, optional): Network mode
- `command` (string/array, optional): Command to run

**Example:**
```json
{
  "name": "nginx-test",
  "image": "nginx:latest",
  "ports": {
    "80/tcp": [{"HostPort": "8080"}]
  },
  "volumes": {
    "/mnt/user/appdata/nginx": {
      "bind": "/etc/nginx",
      "mode": "rw"
    }
  },
  "restart": "unless-stopped"
}
```

### docker_remove_container

Remove a container.

**Input:**
- `containerId` (string, required): Container ID or name
- `force` (boolean, default: false): Force removal of running container
- `removeVolumes` (boolean, default: false): Remove associated volumes

### docker_list_images

List all Docker images.

**Input:**
- `all` (boolean, default: false): Show all images including intermediates

### docker_pull_image

Pull a Docker image from registry.

**Input:**
- `image` (string, required): Image name (e.g., nginx:latest)

### docker_list_networks

List Docker networks.

### docker_list_volumes

List Docker volumes.

### docker_system_info

Get Docker system information and stats.

## Usage Examples

### List Running Containers

```typescript
{
  "tool": "docker_list_containers",
  "arguments": {
    "all": false,
    "filters": {
      "status": ["running"]
    }
  }
}
```

### View Container Logs

```typescript
{
  "tool": "docker_container_logs",
  "arguments": {
    "containerId": "plex",
    "tail": 50,
    "timestamps": true
  }
}
```

### Restart a Container

```typescript
{
  "tool": "docker_container_control",
  "arguments": {
    "containerId": "plex",
    "action": "restart",
    "timeout": 30
  }
}
```

### Create a New Container

```typescript
{
  "tool": "docker_create_container",
  "arguments": {
    "name": "my-app",
    "image": "nginx:alpine",
    "env": [
      "ENV=production",
      "PORT=80"
    ],
    "ports": {
      "80/tcp": [{"HostPort": "8080"}]
    },
    "volumes": {
      "/mnt/user/appdata/my-app": {
        "bind": "/usr/share/nginx/html",
        "mode": "ro"
      }
    },
    "restart": "unless-stopped",
    "networkMode": "bridge"
  }
}
```

### Pull an Image

```typescript
{
  "tool": "docker_pull_image",
  "arguments": {
    "image": "linuxserver/plex:latest"
  }
}
```

### Get System Information

```typescript
{
  "tool": "docker_system_info",
  "arguments": {}
}
```

## Security Best Practices

1. **Socket Permissions**: Ensure proper permissions on Docker socket
2. **Remote Access**: Use SSH tunneling for remote Docker access
3. **TLS**: Enable TLS for TCP connections
4. **User Permissions**: Run with minimal required permissions
5. **Network Isolation**: Use Docker networks for container isolation

## Troubleshooting

### Cannot Connect to Docker Daemon

- Verify Docker is running: `systemctl status docker`
- Check socket permissions: `ls -l /var/run/docker.sock`
- For remote: Verify SSH access or TCP connectivity

### Permission Denied

- Add user to docker group: `usermod -aG docker $USER`
- Restart Docker service
- Check socket ownership

### Container Creation Fails

- Verify image exists or can be pulled
- Check port conflicts
- Verify volume paths exist
- Review container logs for errors

## Docker on Unraid

Unraid uses Docker extensively for applications. This MCP server can:

- Manage Community Applications (Docker containers)
- View logs from Unraid Docker containers
- Create custom containers
- Monitor container health
- Automate container deployments

### Unraid-Specific Considerations

- Containers are typically in `/mnt/user/appdata/`
- Use bridge or host networking
- Respect Unraid's array mounting
- Follow Unraid Docker best practices

## Development

### Build

```bash
npm run build
```

### Watch Mode

```bash
npm run watch
```

## License

MIT
