# Quick Start Guide

Get up and running with Unraid MCP servers in 15 minutes!

## What You'll Get

After following this guide, Claude Desktop will be able to:
- Execute commands on your Unraid server via SSH
- Manage Docker containers (start, stop, logs, create)
- Read and write files on Unraid
- Track configuration changes with Git

## Prerequisites

- Windows 10/11 computer
- Node.js 18+ installed ([download here](https://nodejs.org/))
- Claude Desktop installed
- Unraid server with SSH enabled

## Step 1: Enable SSH on Unraid (2 minutes)

1. Open Unraid Web GUI → **Settings** → **Management Access**
2. Enable **SSH** and click **Apply**
3. Note your Unraid IP address (e.g., `192.168.1.100`)

## Step 2: Set Up SSH Keys (3 minutes)

Open PowerShell on Windows:

```powershell
# Generate SSH key
ssh-keygen -t ed25519 -C "claude@unraid"
# Press Enter for default location
# Press Enter twice for no password (or set a password)

# Copy public key
Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub | clip

# SSH to Unraid
ssh root@192.168.1.100
# (Replace 192.168.1.100 with your Unraid IP)

# On Unraid, paste your public key
mkdir -p ~/.ssh
echo "PASTE_YOUR_PUBLIC_KEY_HERE" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
exit

# Test connection (should work without password)
ssh root@192.168.1.100
exit
```

## Step 3: Install MCP Servers (5 minutes)

```powershell
# Clone repository
cd $env:USERPROFILE\Documents
git clone https://github.com/YOUR_USERNAME/MCP-building.git
cd MCP-building

# Install and build
npm install
npm run build
```

## Step 4: Configure Claude Desktop (3 minutes)

1. Open Claude Desktop configuration file:
   ```powershell
   notepad $env:APPDATA\Claude\claude_desktop_config.json
   ```

2. Replace contents with (update paths and IP):
   ```json
   {
     "mcpServers": {
       "unraid-ssh": {
         "command": "node",
         "args": [
           "C:\\Users\\YourUsername\\Documents\\MCP-building\\servers\\ssh\\dist\\index.js"
         ],
         "env": {
           "SSH_HOST": "192.168.1.100",
           "SSH_USER": "root",
           "SSH_KEY_PATH": "C:\\Users\\YourUsername\\.ssh\\id_ed25519"
         }
       },
       "unraid-docker": {
         "command": "node",
         "args": [
           "C:\\Users\\YourUsername\\Documents\\MCP-building\\servers\\docker\\dist\\index.js"
         ],
         "env": {
           "DOCKER_HOST": "ssh://root@192.168.1.100"
         }
       },
       "unraid-filesystem": {
         "command": "npx",
         "args": [
           "-y",
           "@modelcontextprotocol/server-filesystem",
           "/mnt/user/appdata"
         ]
       }
     }
   }
   ```

3. Replace `YourUsername` with your actual Windows username
4. Replace `192.168.1.100` with your Unraid IP address
5. Save and close

## Step 5: Restart Claude Desktop (1 minute)

1. Quit Claude Desktop completely (right-click tray icon → Quit)
2. Start Claude Desktop again

## Step 6: Test It! (1 minute)

In Claude Desktop, try these:

### Test SSH Connection
```
Can you test the SSH connection to my Unraid server and show me the system information?
```

### List Docker Containers
```
Can you list all Docker containers running on my Unraid server?
```

### Check Appdata Directory
```
Can you list the contents of /mnt/user/appdata?
```

## Common Issues

### "SSH connection failed"
- Verify Unraid IP address
- Test manually: `ssh root@192.168.1.100`
- Check firewall settings

### "Cannot find module"
- Verify paths in `claude_desktop_config.json`
- Ensure you ran `npm run build`
- Use absolute paths with `\\` on Windows

### "Authentication failed"
- Verify SSH key is in `~/.ssh/authorized_keys` on Unraid
- Check key path in configuration
- Try SSH manually to test

### "Node not found"
- Restart PowerShell/Command Prompt after installing Node.js
- Verify: `node --version`

## What's Next?

Now that everything works, try:

### Deploy a Container
```
Can you deploy an nginx container on my Unraid server?
Name it "nginx-test", use nginx:alpine image, and map port 8080 to 80.
```

### Analyze Logs
```
Can you show me the last 50 lines of logs from the Plex container
and tell me if there are any errors?
```

### Backup Configurations
```
Can you create a script that backs up all Docker appdata to /mnt/user/backups?
```

### Monitor System
```
Can you check the system status on my Unraid server including:
- Disk usage
- Memory usage
- Running Docker containers
- System uptime
```

## Documentation

- [Full Setup Guide](docs/SETUP.md) - Detailed installation instructions
- [Windows Usage Guide](docs/WINDOWS_USAGE.md) - Windows-specific tips
- [SSH Server](servers/ssh/README.md) - SSH MCP documentation
- [Docker Server](servers/docker/README.md) - Docker MCP documentation
- [Filesystem Server](servers/filesystem/README.md) - Filesystem MCP documentation
- [Git Server](servers/git/README.md) - Git MCP documentation

## Support

Having trouble? Check:

1. [Troubleshooting section in SETUP.md](docs/SETUP.md#troubleshooting)
2. Test connections manually (SSH, Docker)
3. Review Claude Desktop logs in `%APPDATA%\Claude\logs\`
4. Open an issue on GitHub

## Security Note

Remember to:
- Never commit SSH keys or passwords
- Use SSH keys instead of passwords
- Restrict filesystem paths to only what's needed
- Regularly update your Unraid server

---

**Time to set up:** ~15 minutes
**Difficulty:** Beginner
**Platform:** Windows + Unraid

Ready to supercharge your Unraid management with AI? Let's go! 🚀
