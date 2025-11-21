# Unraid MCP Servers

A collection of Model Context Protocol (MCP) servers designed for managing Unraid servers through AI assistants.

## Overview

This repository contains MCP servers that enable AI assistants to interact with your Unraid server:

- **SSH MCP Server** - Execute commands remotely on Unraid
- **Docker MCP Server** - Manage Docker containers
- **Filesystem MCP Server** - Read/write files with controlled access
- **Git MCP Server** - Version control for configurations
- **Unraid API MCP Server** - Direct Unraid API integration

## Project Structure

```
unraid-mcp-servers/
├── servers/
│   ├── ssh/                 # SSH command execution
│   ├── docker/              # Docker container management
│   ├── filesystem/          # File operations wrapper
│   ├── git/                 # Git operations wrapper
│   └── unraid-api/          # Unraid API integration
├── config/
│   └── examples/            # Configuration examples
└── docs/                    # Documentation
```

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- SSH access to your Unraid server
- Docker socket access (for Docker MCP)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd unraid-mcp-servers

# Install dependencies
npm install

# Build all servers
npm run build
```

### Configuration

Each MCP server requires configuration. See the `config/examples/` directory for sample configurations.

## MCP Servers

### 1. SSH MCP Server (HIGH PRIORITY)

Execute commands on your Unraid server via SSH.

**Features:**
- Remote command execution
- Output streaming
- Error handling
- Connection pooling

**Use Cases:**
- Deploy Docker containers
- Restart services
- Check system status
- Run Unraid CLI commands

### 2. Docker MCP Server (HIGH PRIORITY)

Manage Docker containers on your Unraid server.

**Features:**
- Start/stop containers
- View container logs
- Create new containers
- List and inspect containers
- Manage networks and volumes

**Use Cases:**
- Container orchestration
- Log analysis
- Automated deployments

### 3. Filesystem MCP Server (HIGH PRIORITY)

Controlled filesystem access with path restrictions.

**Features:**
- Read/write files
- Directory operations
- Path allowlisting
- Safe file deletion

**Use Cases:**
- Create configuration files
- Read application logs
- Manage scripts

### 4. Git MCP Server (OPTIONAL)

Version control integration for tracking changes.

**Features:**
- Commit changes
- Push/pull operations
- Branch management
- Change history

**Use Cases:**
- Track configuration changes
- Enable rollbacks
- Audit trail

### 5. Unraid API MCP Server (NICE TO HAVE)

Direct integration with Unraid's API.

**Features:**
- Manage shares
- Control VMs
- System settings
- User management

**Use Cases:**
- High-level Unraid configuration
- Resource management

## Security Considerations

### Access Control

Each MCP server implements access controls:

- **SSH**: Requires SSH credentials per session
- **Docker**: Docker socket permissions
- **Filesystem**: Path allowlisting
- **Git**: Git credentials per session
- **Unraid API**: API key authentication

### Best Practices

1. Use dedicated service accounts with minimal permissions
2. Implement path restrictions for filesystem access
3. Use SSH keys instead of passwords
4. Regularly rotate credentials
5. Monitor MCP server logs
6. Run MCP servers in isolated environments

## Configuration Examples

### Claude Desktop Configuration

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "unraid-ssh": {
      "command": "node",
      "args": ["/path/to/servers/ssh/dist/index.js"],
      "env": {
        "SSH_HOST": "unraid.local",
        "SSH_USER": "root",
        "SSH_KEY_PATH": "/path/to/ssh/key"
      }
    },
    "unraid-docker": {
      "command": "node",
      "args": ["/path/to/servers/docker/dist/index.js"],
      "env": {
        "DOCKER_HOST": "ssh://root@unraid.local"
      }
    },
    "unraid-filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/mnt/user/appdata",
        "/mnt/user/configs"
      ]
    }
  }
}
```

### Environment Variables

Create a `.env` file (never commit this):

```env
# SSH Configuration
SSH_HOST=unraid.local
SSH_PORT=22
SSH_USER=root
SSH_KEY_PATH=/path/to/private/key

# Docker Configuration
DOCKER_HOST=ssh://root@unraid.local

# Unraid API Configuration
UNRAID_API_URL=http://unraid.local
UNRAID_API_KEY=your-api-key-here
```

## Development

### Building

```bash
npm run build
```

### Testing

```bash
npm test
```

### Adding a New Server

1. Create directory in `servers/`
2. Add `package.json` with dependencies
3. Implement MCP server interface
4. Add documentation
5. Update root README

## Deployment on Unraid

### Option 1: Run on Windows, Connect to Unraid

- Install Node.js on Windows
- Configure SSH access to Unraid
- Run MCP servers locally
- Servers connect to Unraid remotely

### Option 2: Run on Unraid (Advanced)

- Install Node.js on Unraid
- Deploy MCP servers as Unraid containers
- Configure Claude Desktop to connect remotely

## Troubleshooting

### SSH Connection Issues

- Verify SSH credentials
- Check firewall rules
- Test SSH connection manually: `ssh root@unraid.local`

### Docker Permission Errors

- Ensure user has Docker socket access
- Check Docker daemon status on Unraid

### Filesystem Access Denied

- Verify path is in allowlist
- Check file permissions on Unraid

## Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT

## Support

For issues and questions:
- GitHub Issues: [Link to issues]
- Documentation: See `docs/` directory

## Roadmap

- [x] SSH MCP Server
- [x] Docker MCP Server
- [x] Filesystem wrapper
- [x] Git wrapper
- [ ] Unraid API Server
- [ ] Web UI for configuration
- [ ] Container orchestration examples
- [ ] Automated testing suite
