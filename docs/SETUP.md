# Setup Guide for Unraid MCP Servers

This guide will walk you through setting up the MCP servers to manage your Unraid server from Claude Desktop on Windows.

## Prerequisites

### On Windows (Your Computer)

- Node.js 18+ and npm installed
- Claude Desktop installed
- SSH client (built into Windows 10+)
- Git (optional, for version control)

### On Unraid Server

- SSH access enabled
- Docker running (default on Unraid)
- Network connectivity from Windows to Unraid

## Step 1: Enable SSH on Unraid

1. Open Unraid Web GUI
2. Go to **Settings** > **Management Access**
3. Enable **SSH** (Use Public Key recommended)
4. Set **SSH Port** (default: 22)
5. Click **Apply**

## Step 2: Set Up SSH Keys (Recommended)

### Generate SSH Key on Windows

```powershell
# Open PowerShell
ssh-keygen -t ed25519 -C "your_email@example.com"
# Save to: C:\Users\YourName\.ssh\id_ed25519
```

### Copy Public Key to Unraid

```powershell
# View your public key
Get-Content C:\Users\YourName\.ssh\id_ed25519.pub

# SSH to Unraid and add the key
ssh root@unraid.local
mkdir -p ~/.ssh
echo "YOUR_PUBLIC_KEY_HERE" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
exit
```

### Test SSH Connection

```powershell
ssh root@unraid.local
```

If you can log in without a password, SSH keys are working!

## Step 3: Clone and Build MCP Servers

### Clone Repository

```powershell
cd C:\Users\YourName\Projects
git clone <your-repo-url> unraid-mcp-servers
cd unraid-mcp-servers
```

### Install Dependencies

```powershell
npm install
```

### Build All Servers

```powershell
npm run build
```

This will build:
- SSH MCP Server (`servers/ssh/dist/`)
- Docker MCP Server (`servers/docker/dist/`)

## Step 4: Configure Claude Desktop

### Locate Configuration File

The Claude Desktop configuration file is located at:

**Windows:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

Or navigate to:
```
C:\Users\YourName\AppData\Roaming\Claude\claude_desktop_config.json
```

### Edit Configuration

Open `claude_desktop_config.json` in a text editor and add:

```json
{
  "mcpServers": {
    "unraid-ssh": {
      "command": "node",
      "args": [
        "C:\\Users\\YourName\\Projects\\unraid-mcp-servers\\servers\\ssh\\dist\\index.js"
      ],
      "env": {
        "SSH_HOST": "unraid.local",
        "SSH_PORT": "22",
        "SSH_USER": "root",
        "SSH_KEY_PATH": "C:\\Users\\YourName\\.ssh\\id_ed25519",
        "SSH_TIMEOUT": "30000"
      }
    },
    "unraid-docker": {
      "command": "node",
      "args": [
        "C:\\Users\\YourName\\Projects\\unraid-mcp-servers\\servers\\docker\\dist\\index.js"
      ],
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
        "/mnt/user/domains"
      ]
    },
    "unraid-git": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-git",
        "/mnt/user/appdata"
      ],
      "env": {
        "GIT_AUTHOR_NAME": "Unraid AI",
        "GIT_AUTHOR_EMAIL": "ai@unraid.local"
      }
    }
  }
}
```

**Important Notes:**
- Use double backslashes `\\` in Windows paths
- Replace `YourName` with your actual Windows username
- Replace `unraid.local` with your Unraid server's hostname or IP
- Adjust paths according to your setup

## Step 5: Restart Claude Desktop

1. Completely quit Claude Desktop (right-click system tray icon > Quit)
2. Start Claude Desktop again
3. The MCP servers will initialize on startup

## Step 6: Verify Connection

In Claude Desktop, try these commands:

### Test SSH Connection

```
Can you test the SSH connection to my Unraid server?
```

Claude should use the `ssh_test_connection` tool and return system information.

### List Docker Containers

```
Can you list all Docker containers on my Unraid server?
```

Claude should use the `docker_list_containers` tool.

### Check Filesystem Access

```
Can you list the contents of /mnt/user/appdata?
```

Claude should use the `read_directory` tool.

## Step 7: Security Hardening (Recommended)

### Restrict SSH User

Create a dedicated user for AI operations:

```bash
# On Unraid
ssh root@unraid.local

# Create AI user
useradd -m -s /bin/bash aiuser

# Add to docker group
usermod -aG docker aiuser

# Set up SSH keys for aiuser
mkdir -p /home/aiuser/.ssh
cp /root/.ssh/authorized_keys /home/aiuser/.ssh/
chown -R aiuser:aiuser /home/aiuser/.ssh
chmod 600 /home/aiuser/.ssh/authorized_keys
```

Update Claude configuration to use `aiuser` instead of `root`.

### Limit Filesystem Access

Only include necessary paths in filesystem server configuration:

```json
{
  "command": "npx",
  "args": [
    "-y",
    "@modelcontextprotocol/server-filesystem",
    "/mnt/user/appdata/nginx",
    "/mnt/user/appdata/plex"
  ]
}
```

### Enable Firewall Rules

Restrict SSH access to your Windows machine's IP:

```bash
# On Unraid (if using iptables)
iptables -A INPUT -p tcp --dport 22 -s YOUR_WINDOWS_IP -j ACCEPT
iptables -A INPUT -p tcp --dport 22 -j DROP
```

## Troubleshooting

### SSH Connection Failed

**Error:** "Connection refused" or "Connection timeout"

**Solutions:**
1. Verify SSH is enabled on Unraid
2. Check firewall rules
3. Verify hostname/IP is correct
4. Test with `ssh root@unraid.local` manually

### SSH Authentication Failed

**Error:** "Authentication failed"

**Solutions:**
1. Verify SSH key path is correct
2. Check key permissions (should be readable)
3. Try password authentication temporarily
4. Verify public key is in Unraid's `~/.ssh/authorized_keys`

### MCP Server Not Found

**Error:** "Cannot find module"

**Solutions:**
1. Verify build completed: `npm run build`
2. Check paths in `claude_desktop_config.json`
3. Use absolute paths, not relative
4. Restart Claude Desktop

### Docker Connection Failed

**Error:** "Cannot connect to Docker daemon"

**Solutions:**
1. Verify Docker is running on Unraid
2. Check `DOCKER_HOST` environment variable
3. For SSH: Ensure SSH connection works
4. Test manually: `docker -H ssh://root@unraid.local ps`

### Filesystem Access Denied

**Error:** "Path not allowed"

**Solutions:**
1. Add path to `args` array in configuration
2. Use absolute paths (e.g., `/mnt/user/appdata`)
3. Restart Claude Desktop after config changes

### Windows Path Issues

**Error:** Path-related errors on Windows

**Solutions:**
1. Use double backslashes: `C:\\Users\\...`
2. Or use forward slashes: `C:/Users/...`
3. Avoid spaces in paths or use quotes

## Advanced Configuration

### Multiple Unraid Servers

Manage multiple Unraid servers by creating separate MCP server instances:

```json
{
  "mcpServers": {
    "unraid-main-ssh": {
      "command": "node",
      "args": ["..."],
      "env": {
        "SSH_HOST": "unraid-main.local"
      }
    },
    "unraid-backup-ssh": {
      "command": "node",
      "args": ["..."],
      "env": {
        "SSH_HOST": "unraid-backup.local"
      }
    }
  }
}
```

### Custom Ports

If using non-standard ports:

```json
{
  "env": {
    "SSH_HOST": "unraid.local",
    "SSH_PORT": "2222",
    ...
  }
}
```

### VPN Access

If accessing Unraid over VPN:

1. Connect to VPN
2. Use Unraid's VPN IP in configuration
3. Ensure VPN allows SSH and Docker connections

## Next Steps

Now that your MCP servers are set up, you can:

1. **Automate Container Management**: Ask Claude to deploy, restart, or monitor containers
2. **Configuration Management**: Edit Docker configs with AI assistance
3. **Log Analysis**: Ask Claude to analyze container logs
4. **Backup Automation**: Create automated backup scripts
5. **System Monitoring**: Check system health and resource usage

## Example Workflows

### Deploy a New Container

```
Can you deploy an nginx container on my Unraid server?
- Name: nginx-proxy
- Image: nginx:alpine
- Port: 80 mapped to 8080
- Volume: /mnt/user/appdata/nginx to /etc/nginx
- Restart policy: unless-stopped
```

### Update Configuration

```
Can you update the nginx configuration at /mnt/user/appdata/nginx/nginx.conf
to add a new proxy_pass directive for my Plex server at 192.168.1.100:32400?
```

### Analyze Logs

```
Can you check the last 100 lines of logs from the Plex container
and tell me if there are any errors?
```

### Backup Configurations

```
Can you:
1. Initialize a git repository in /mnt/user/appdata
2. Add all configuration files
3. Commit with message "Initial configuration backup"
```

## Support and Documentation

- [SSH MCP Server Documentation](../servers/ssh/README.md)
- [Docker MCP Server Documentation](../servers/docker/README.md)
- [Filesystem Server Documentation](../servers/filesystem/README.md)
- [Git Server Documentation](../servers/git/README.md)
- [Main README](../README.md)

## Getting Help

If you encounter issues:

1. Check the troubleshooting section above
2. Review server logs in Claude Desktop
3. Test connections manually (SSH, Docker)
4. Open an issue on GitHub
5. Check Unraid forums for server-specific issues

## Security Reminder

Remember to:
- Never commit SSH keys or passwords to Git
- Use SSH keys instead of passwords
- Restrict filesystem access to necessary paths only
- Regularly update and patch both Unraid and MCP servers
- Monitor access logs
- Use strong, unique passwords for Unraid
