# SSH MCP Server

Execute commands on your Unraid server remotely via SSH through the Model Context Protocol.

## Features

- Execute single commands with `ssh_execute`
- Run multi-line scripts with `ssh_execute_script`
- Test connection with `ssh_test_connection`
- Support for SSH key or password authentication
- Configurable timeouts
- Automatic connection management

## Installation

```bash
cd servers/ssh
npm install
npm run build
```

## Configuration

### Environment Variables

```bash
SSH_HOST=unraid.local          # Unraid server hostname/IP
SSH_PORT=22                     # SSH port (default: 22)
SSH_USER=root                   # SSH username
SSH_KEY_PATH=/path/to/key       # Path to private key (preferred)
SSH_PASSWORD=your_password      # Password (if not using key)
SSH_TIMEOUT=30000               # Connection timeout in ms
```

### Claude Desktop Configuration

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "unraid-ssh": {
      "command": "node",
      "args": ["/absolute/path/to/servers/ssh/dist/index.js"],
      "env": {
        "SSH_HOST": "unraid.local",
        "SSH_USER": "root",
        "SSH_KEY_PATH": "/path/to/private/key"
      }
    }
  }
}
```

## Tools

### ssh_execute

Execute a single command on the Unraid server.

**Input:**
- `command` (string, required): The command to execute
- `timeout` (number, optional): Timeout in milliseconds

**Example:**
```json
{
  "command": "docker ps -a"
}
```

**Output:**
```json
{
  "command": "docker ps -a",
  "exitCode": 0,
  "stdout": "CONTAINER ID   IMAGE     ...",
  "stderr": ""
}
```

### ssh_execute_script

Execute a multi-line script on the Unraid server.

**Input:**
- `script` (string, required): The script content
- `interpreter` (string, optional): Interpreter to use (default: "bash")
- `timeout` (number, optional): Timeout in milliseconds

**Example:**
```json
{
  "script": "#!/bin/bash\nfor i in {1..5}; do\n  echo $i\ndone",
  "interpreter": "bash"
}
```

### ssh_test_connection

Test the SSH connection and get basic system information.

**Output:**
```json
{
  "status": "connected",
  "host": "unraid.local",
  "port": 22,
  "username": "root",
  "systemInfo": "Linux unraid 6.12.0 ..."
}
```

## Security Best Practices

1. **Use SSH Keys**: Prefer SSH key authentication over passwords
2. **Restrict Permissions**: Use a dedicated user account with minimal permissions
3. **Firewall Rules**: Limit SSH access to trusted IP addresses
4. **Monitor Logs**: Regularly check SSH access logs
5. **Key Management**: Keep private keys secure and never commit them to version control

## Usage Examples

### Check System Status

```typescript
{
  "tool": "ssh_execute",
  "arguments": {
    "command": "uptime && free -h && df -h"
  }
}
```

### Restart a Docker Container

```typescript
{
  "tool": "ssh_execute",
  "arguments": {
    "command": "docker restart plex"
  }
}
```

### Run a Complex Script

```typescript
{
  "tool": "ssh_execute_script",
  "arguments": {
    "script": `#!/bin/bash
# Backup docker appdata
BACKUP_DIR=/mnt/user/backups
DATE=$(date +%Y%m%d)
tar -czf $BACKUP_DIR/appdata-$DATE.tar.gz /mnt/user/appdata/
echo "Backup completed: appdata-$DATE.tar.gz"
`,
    "interpreter": "bash"
  }
}
```

### Check Docker Container Logs

```typescript
{
  "tool": "ssh_execute",
  "arguments": {
    "command": "docker logs --tail 50 plex"
  }
}
```

## Troubleshooting

### Connection Refused

- Verify SSH service is running: `systemctl status sshd`
- Check firewall rules
- Verify hostname/IP is correct

### Authentication Failed

- Verify username is correct
- For key auth: Check key file path and permissions
- For password auth: Verify password is correct

### Command Timeout

- Increase timeout value in command arguments
- Check if command is hanging on remote server
- Verify network connectivity

### Permission Denied

- Verify user has permission to execute command
- Some commands may require sudo access
- Check file/directory permissions on Unraid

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
