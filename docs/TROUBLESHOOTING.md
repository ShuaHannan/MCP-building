# Troubleshooting MCP Server Connection

If Claude Desktop doesn't know about your MCP servers, follow these steps:

## Step 1: Verify Configuration File Location

The Claude Desktop configuration file should be at:

**Windows:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

Or the full path:
```
C:\Users\YourUsername\AppData\Roaming\Claude\claude_desktop_config.json
```

**To open it:**
```powershell
# Option 1: Open in Notepad
notepad $env:APPDATA\Claude\claude_desktop_config.json

# Option 2: Open folder
explorer $env:APPDATA\Claude
```

## Step 2: Verify File Exists

```powershell
# Check if file exists
Test-Path $env:APPDATA\Claude\claude_desktop_config.json

# If it returns "False", create the file:
New-Item -Path "$env:APPDATA\Claude" -Name "claude_desktop_config.json" -ItemType File -Force
```

## Step 3: Verify Configuration Content

Your `claude_desktop_config.json` should look like this:

```json
{
  "mcpServers": {
    "unraid-ssh": {
      "command": "node",
      "args": [
        "C:\\Users\\YourUsername\\path\\to\\MCP-building\\servers\\ssh\\dist\\index.js"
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
        "C:\\Users\\YourUsername\\path\\to\\MCP-building\\servers\\docker\\dist\\index.js"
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

**IMPORTANT:** Replace these placeholders:
- `YourUsername` - Your actual Windows username
- `192.168.1.100` - Your actual Unraid IP address
- Path to `MCP-building` - Where you cloned the repository

## Step 4: Verify Servers Are Built

```powershell
# Navigate to your MCP-building directory
cd C:\Users\YourUsername\path\to\MCP-building

# Install dependencies
npm install

# Build the servers
npm run build

# Verify SSH server exists
Test-Path .\servers\ssh\dist\index.js

# Verify Docker server exists
Test-Path .\servers\docker\dist\index.js
```

Both should return `True`.

## Step 5: Test Servers Manually

Before using with Claude Desktop, test each server:

### Test SSH Server

```powershell
# Set environment variables
$env:SSH_HOST = "192.168.1.100"
$env:SSH_USER = "root"
$env:SSH_KEY_PATH = "C:\Users\YourUsername\.ssh\id_ed25519"

# Run the server (it will wait for input)
node .\servers\ssh\dist\index.js
```

You should see:
```
Unraid SSH MCP Server running on stdio
Connected to: root@192.168.1.100:22
```

Press `Ctrl+C` to exit.

### Test SSH Connection Manually

```powershell
# Test SSH without the MCP server
ssh root@192.168.1.100

# If this fails, the MCP server will fail too
```

### Test Docker Server

```powershell
# Set environment variable
$env:DOCKER_HOST = "ssh://root@192.168.1.100"

# Run the server
node .\servers\docker\dist\index.js
```

You should see:
```
Unraid Docker MCP Server running on stdio
```

## Step 6: Check Claude Desktop Logs

Claude Desktop logs can reveal connection issues:

```powershell
# Open logs directory
explorer $env:APPDATA\Claude\logs

# Or view the latest log
Get-Content "$env:APPDATA\Claude\logs\mcp*.log" | Select-Object -Last 50
```

Look for errors like:
- "Cannot find module" - Path is wrong in config
- "Connection refused" - Can't reach Unraid
- "Authentication failed" - SSH key issue

## Step 7: Restart Claude Desktop Properly

**IMPORTANT:** You must fully quit and restart Claude Desktop:

1. **Right-click** Claude Desktop icon in system tray (bottom-right corner)
2. Click **"Quit"** (not just close the window!)
3. Wait 5 seconds
4. Start Claude Desktop again
5. Wait for it to fully load

## Step 8: Verify MCP Servers Are Loaded

Once Claude Desktop is running, try this prompt:

```
What MCP tools do you have access to? Please list all available tools.
```

You should see tools like:
- `ssh_execute`
- `ssh_execute_script`
- `ssh_test_connection`
- `docker_list_containers`
- `docker_container_logs`
- etc.

## Common Issues and Solutions

### Issue: "Cannot find module"

**Cause:** Path in `claude_desktop_config.json` is incorrect

**Solution:**
```powershell
# Get the exact path
cd C:\Users\YourUsername\path\to\MCP-building\servers\ssh\dist
pwd
# Copy this path and use it in config (with \\ instead of \)
```

### Issue: "node is not recognized"

**Cause:** Node.js not installed or not in PATH

**Solution:**
```powershell
# Check Node.js
node --version

# If not found, download from https://nodejs.org/
# After installing, restart PowerShell
```

### Issue: "Connection refused" or "Connection timeout"

**Cause:** Can't reach Unraid server

**Solution:**
```powershell
# Test connectivity
ping 192.168.1.100

# Test SSH
ssh root@192.168.1.100

# Check Unraid has SSH enabled (Settings > Management Access)
```

### Issue: "Authentication failed" or "Permission denied"

**Cause:** SSH key not properly set up

**Solution:**
```powershell
# Verify key exists
Test-Path C:\Users\YourUsername\.ssh\id_ed25519

# View public key
Get-Content C:\Users\YourUsername\.ssh\id_ed25519.pub

# SSH to Unraid and add key
ssh root@192.168.1.100
# On Unraid:
mkdir -p ~/.ssh
echo "YOUR_PUBLIC_KEY_HERE" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
exit

# Test
ssh root@192.168.1.100
```

### Issue: Claude Desktop says "I don't have access to those tools"

**Causes:**
1. Configuration file not loaded (need to restart)
2. Syntax error in JSON configuration
3. Servers failed to start

**Solution:**
```powershell
# Validate JSON syntax
# Copy your claude_desktop_config.json content to: https://jsonlint.com/

# Check logs for errors
Get-Content "$env:APPDATA\Claude\logs\mcp*.log" | Select-Object -Last 100

# Try a minimal config first (just SSH):
{
  "mcpServers": {
    "unraid-ssh": {
      "command": "node",
      "args": [
        "C:\\Users\\YourUsername\\MCP-building\\servers\\ssh\\dist\\index.js"
      ],
      "env": {
        "SSH_HOST": "192.168.1.100",
        "SSH_USER": "root",
        "SSH_KEY_PATH": "C:\\Users\\YourUsername\\.ssh\\id_ed25519"
      }
    }
  }
}
```

## Step 9: Working Configuration Checklist

Use this checklist to verify everything:

- [ ] Node.js installed (`node --version` works)
- [ ] Repository cloned and in known location
- [ ] `npm install` completed successfully
- [ ] `npm run build` completed successfully
- [ ] `servers/ssh/dist/index.js` exists
- [ ] `servers/docker/dist/index.js` exists
- [ ] SSH key exists at specified path
- [ ] Can SSH manually to Unraid: `ssh root@192.168.1.100`
- [ ] `claude_desktop_config.json` exists in `%APPDATA%\Claude\`
- [ ] Paths in config use `\\` or `/` (not single `\`)
- [ ] Paths in config are absolute, not relative
- [ ] Username, IP, and paths updated in config
- [ ] Claude Desktop fully quit and restarted
- [ ] No errors in Claude Desktop logs

## Step 10: Get Help

If still not working:

1. **Check logs:**
   ```powershell
   Get-Content "$env:APPDATA\Claude\logs\mcp*.log" | Select-Object -Last 100 > mcp-debug.txt
   ```

2. **Test each component:**
   - Node.js: `node --version`
   - SSH: `ssh root@192.168.1.100`
   - Server: `node .\servers\ssh\dist\index.js`

3. **Share error details:**
   - What error message you see
   - Contents of `claude_desktop_config.json` (remove passwords!)
   - Output from `node --version`
   - Output from manual SSH test
   - Relevant log entries

## Quick Test Script

Save this as `test-mcp-setup.ps1` and run it:

```powershell
#!/usr/bin/env pwsh

Write-Host "=== MCP Setup Test ===" -ForegroundColor Cyan

# Check Node.js
Write-Host "`nChecking Node.js..." -ForegroundColor Yellow
if (Get-Command node -ErrorAction SilentlyContinue) {
    $nodeVersion = node --version
    Write-Host "✓ Node.js installed: $nodeVersion" -ForegroundColor Green
} else {
    Write-Host "✗ Node.js not found" -ForegroundColor Red
}

# Check config file
Write-Host "`nChecking Claude Desktop config..." -ForegroundColor Yellow
$configPath = "$env:APPDATA\Claude\claude_desktop_config.json"
if (Test-Path $configPath) {
    Write-Host "✓ Config file exists" -ForegroundColor Green
    Write-Host "  Location: $configPath"
} else {
    Write-Host "✗ Config file not found" -ForegroundColor Red
    Write-Host "  Expected: $configPath"
}

# Check SSH key
Write-Host "`nChecking SSH key..." -ForegroundColor Yellow
$keyPath = "$env:USERPROFILE\.ssh\id_ed25519"
if (Test-Path $keyPath) {
    Write-Host "✓ SSH key exists" -ForegroundColor Green
} else {
    Write-Host "✗ SSH key not found at $keyPath" -ForegroundColor Red
}

# Check built servers
Write-Host "`nChecking built servers..." -ForegroundColor Yellow
if (Test-Path ".\servers\ssh\dist\index.js") {
    Write-Host "✓ SSH server built" -ForegroundColor Green
} else {
    Write-Host "✗ SSH server not built (run 'npm run build')" -ForegroundColor Red
}

if (Test-Path ".\servers\docker\dist\index.js") {
    Write-Host "✓ Docker server built" -ForegroundColor Green
} else {
    Write-Host "✗ Docker server not built (run 'npm run build')" -ForegroundColor Red
}

Write-Host "`n=== Test Complete ===" -ForegroundColor Cyan
Write-Host "If you see any ✗ marks, address those issues first." -ForegroundColor Yellow
```

Run it:
```powershell
cd C:\path\to\MCP-building
.\test-mcp-setup.ps1
```

## Next Steps

Once everything is working:
1. See [CLAUDE_DESKTOP_PRIMER.md](CLAUDE_DESKTOP_PRIMER.md) for a prompt to paste into Claude Desktop
2. Try the example commands in [QUICKSTART.md](../QUICKSTART.md)
3. Refer to individual server READMEs for advanced usage
