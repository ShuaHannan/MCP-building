# Using Unraid MCP Servers from Windows

This guide specifically covers how to use the Unraid MCP servers from a Windows computer to manage your Unraid server remotely.

## Architecture

```
Windows Computer                    Unraid Server
┌─────────────────┐                ┌──────────────────┐
│ Claude Desktop  │                │                  │
│                 │                │  Docker Daemon   │
│  MCP Servers    │  SSH/Network  │  SSH Service     │
│  ├─ SSH ────────┼───────────────>│  Filesystem      │
│  ├─ Docker ─────┼───────────────>│  Git Repos       │
│  ├─ Filesystem ─┼───────────────>│                  │
│  └─ Git ────────┼───────────────>│                  │
└─────────────────┘                └──────────────────┘
```

## Key Concepts

### Remote Execution

All MCP servers run on your Windows machine but execute operations on Unraid:

- **SSH MCP**: Connects to Unraid, executes commands, returns results
- **Docker MCP**: Connects to Docker daemon on Unraid over SSH
- **Filesystem MCP**: Accesses Unraid filesystem over SSH
- **Git MCP**: Manages Git repos on Unraid over SSH

### No Installation on Unraid Required

You don't need to install anything on Unraid beyond:
- SSH access (built-in)
- Docker (built-in)

Everything else runs on Windows!

## Windows-Specific Setup

### 1. Install Node.js on Windows

Download from [nodejs.org](https://nodejs.org/) and install:

```powershell
# Verify installation
node --version
npm --version
```

### 2. Set Up SSH Keys

Generate SSH key if you don't have one:

```powershell
ssh-keygen -t ed25519 -C "your_email@example.com"
```

Default location: `C:\Users\YourName\.ssh\id_ed25519`

### 3. Configure Windows Paths

Windows uses different path formats. In `claude_desktop_config.json`:

**Option 1: Double Backslashes**
```json
{
  "SSH_KEY_PATH": "C:\\Users\\YourName\\.ssh\\id_ed25519"
}
```

**Option 2: Forward Slashes**
```json
{
  "SSH_KEY_PATH": "C:/Users/YourName/.ssh/id_ed25519"
}
```

**Option 3: Environment Variables**
```json
{
  "SSH_KEY_PATH": "%USERPROFILE%\\.ssh\\id_ed25519"
}
```

### 4. Network Access

Ensure your Windows computer can reach Unraid:

```powershell
# Test connectivity
ping unraid.local

# Test SSH
ssh root@unraid.local

# Test Docker over SSH
docker -H ssh://root@unraid.local ps
```

## Common Windows Issues and Solutions

### Issue: Cannot Find SSH Key

**Error:**
```
Failed to read private key: ENOENT
```

**Solution:**
```powershell
# Check if key exists
Test-Path C:\Users\YourName\.ssh\id_ed25519

# If not, generate it
ssh-keygen -t ed25519

# Verify path in config matches actual location
```

### Issue: Permission Denied (publickey)

**Error:**
```
Permission denied (publickey)
```

**Solution:**

1. Copy public key to Unraid:
```powershell
# Display your public key
Get-Content C:\Users\YourName\.ssh\id_ed25519.pub

# SSH to Unraid
ssh root@unraid.local

# Add key
mkdir -p ~/.ssh
echo "PASTE_PUBLIC_KEY_HERE" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
exit
```

2. Test again:
```powershell
ssh root@unraid.local
```

### Issue: Node Command Not Found

**Error:**
```
'node' is not recognized as an internal or external command
```

**Solution:**

1. Restart PowerShell/Command Prompt after installing Node.js
2. Verify installation:
```powershell
node --version
```

3. Check PATH environment variable includes Node.js

### Issue: NPX Not Working

**Error:**
```
'npx' is not recognized
```

**Solution:**

```powershell
# NPX comes with npm, verify:
npm --version
npx --version

# If missing, reinstall Node.js
# Or use full npm command:
npm install -g @modelcontextprotocol/server-filesystem
```

### Issue: Path Too Long

**Error:**
```
ENAMETOOLONG: name too long
```

**Solution:**

Windows has 260-character path limit. Enable long paths:

```powershell
# Run PowerShell as Administrator
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
```

Or install in shorter path:
```powershell
cd C:\mcp
git clone <repo>
```

### Issue: Firewall Blocking Connections

**Error:**
```
Connection timeout
```

**Solution:**

Allow SSH in Windows Firewall:

1. Open Windows Security
2. Firewall & Network Protection
3. Allow an app through firewall
4. Allow Node.js and SSH

Or temporarily disable firewall for testing.

### Issue: VPN Conflicts

If using VPN, SSH connections may fail.

**Solution:**

1. Ensure VPN allows local network access
2. Add Unraid subnet to VPN split tunnel
3. Or disconnect VPN when managing Unraid

## Windows-Specific Configuration

### Using Windows Task Scheduler

Automate MCP operations using Task Scheduler:

```powershell
# Create script: C:\Scripts\backup-unraid.ps1
node C:\mcp\servers\ssh\dist\index.js
# Add your automation logic
```

Schedule it in Task Scheduler for regular execution.

### Using PowerShell Scripts

Create PowerShell scripts to wrap MCP functionality:

```powershell
# restart-container.ps1
$env:SSH_HOST = "unraid.local"
$env:SSH_USER = "root"
$env:SSH_KEY_PATH = "$env:USERPROFILE\.ssh\id_ed25519"

node C:\mcp\servers\docker\dist\index.js
# Container restart logic
```

### Using WSL (Windows Subsystem for Linux)

For a more Unix-like experience:

```bash
# In WSL
cd /mnt/c/mcp/unraid-mcp-servers
npm install
npm run build

# Use Linux-style paths
export SSH_KEY_PATH="/mnt/c/Users/YourName/.ssh/id_ed25519"
```

## Path Translation

When working between Windows and Unraid:

### Windows Paths
```
C:\Users\YourName\Projects\
D:\Data\
```

### Unraid Paths
```
/mnt/user/appdata/
/mnt/user/data/
```

### Mounted Network Drives

You can mount Unraid shares on Windows:

```powershell
# Map Unraid share
net use Z: \\unraid.local\appdata /persistent:yes

# Now accessible as
Z:\nginx\nginx.conf
```

## Performance Considerations

### Network Latency

Operations over network are slower than local:

- **SSH commands**: 100-500ms
- **Docker operations**: 200-1000ms
- **File transfers**: Depends on network speed

Optimize by:
- Using gigabit Ethernet instead of Wi-Fi
- Batching operations
- Keeping MCP servers running (connection pooling)

### SSH Connection Pooling

The SSH MCP server doesn't maintain persistent connections. Each command creates a new connection.

For better performance, consider SSH multiplexing:

```powershell
# In ~/.ssh/config (or equivalent)
Host unraid.local
    ControlMaster auto
    ControlPath ~/.ssh/control-%r@%h:%p
    ControlPersist 10m
```

## Security Best Practices for Windows

### 1. Protect SSH Keys

```powershell
# Set proper permissions on SSH key
icacls C:\Users\YourName\.ssh\id_ed25519 /inheritance:r /grant:r "%USERNAME%:R"
```

### 2. Use Windows Hello

Consider using Windows Hello to protect your SSH key:

```powershell
# Generate key with password protection
ssh-keygen -t ed25519 -C "your_email@example.com"
# Enter password when prompted
```

### 3. Enable Windows Defender

Ensure Windows Defender is active and scanning.

### 4. Use Credential Manager

Store SSH passwords securely:

```powershell
# Windows Credential Manager can store SSH credentials
cmdkey /add:unraid.local /user:root /pass:your_password
```

### 5. Regular Updates

Keep Windows and Node.js updated:

```powershell
# Update npm
npm update -g

# Update MCP servers
cd C:\mcp\unraid-mcp-servers
git pull
npm install
npm run build
```

## Troubleshooting Checklist

When something doesn't work:

- [ ] Can you ping Unraid? `ping unraid.local`
- [ ] Can you SSH manually? `ssh root@unraid.local`
- [ ] Are paths correct in config? (use `\\` or `/`)
- [ ] Is Node.js in PATH? `node --version`
- [ ] Is Claude Desktop restarted?
- [ ] Are MCP servers built? `npm run build`
- [ ] Check Claude logs in `%APPDATA%\Claude\logs\`
- [ ] Is Windows Firewall blocking?
- [ ] Is SSH key readable? Check permissions
- [ ] Is Unraid array started?

## Example: Complete Windows Setup

Here's a complete working example:

### Directory Structure
```
C:\mcp\
├── unraid-mcp-servers\
│   ├── servers\
│   │   ├── ssh\dist\index.js
│   │   └── docker\dist\index.js
│   └── package.json
```

### SSH Key
```
C:\Users\John\.ssh\
├── id_ed25519
└── id_ed25519.pub
```

### Claude Config
```json
{
  "mcpServers": {
    "unraid-ssh": {
      "command": "node",
      "args": ["C:\\mcp\\unraid-mcp-servers\\servers\\ssh\\dist\\index.js"],
      "env": {
        "SSH_HOST": "192.168.1.100",
        "SSH_PORT": "22",
        "SSH_USER": "root",
        "SSH_KEY_PATH": "C:\\Users\\John\\.ssh\\id_ed25519"
      }
    },
    "unraid-docker": {
      "command": "node",
      "args": ["C:\\mcp\\unraid-mcp-servers\\servers\\docker\\dist\\index.js"],
      "env": {
        "DOCKER_HOST": "ssh://root@192.168.1.100"
      }
    }
  }
}
```

### Test Commands

```powershell
# Test Node.js
node --version

# Test SSH
ssh root@192.168.1.100

# Test MCP server directly
$env:SSH_HOST="192.168.1.100"
$env:SSH_USER="root"
$env:SSH_KEY_PATH="C:\Users\John\.ssh\id_ed25519"
node C:\mcp\unraid-mcp-servers\servers\ssh\dist\index.js
```

## Getting Help

If you're stuck:

1. Check Windows Event Viewer for errors
2. Review Claude logs in `%APPDATA%\Claude\logs\`
3. Test each component individually
4. Ask in Unraid forums
5. Open GitHub issue with:
   - Windows version
   - Node.js version
   - Error messages
   - Claude log excerpts

## Conclusion

Running Unraid MCP servers from Windows is straightforward once you understand:

1. All servers run on Windows
2. Connections are made over network (SSH)
3. Path formats differ between Windows and Linux
4. Network connectivity is critical

With proper setup, you get full Unraid management from Claude Desktop on Windows!
