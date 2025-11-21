# Quick Configuration Helper

This script helps you generate the correct `claude_desktop_config.json` configuration.

## Interactive Configuration Generator

Save this as `generate-config.ps1` in your MCP-building directory:

```powershell
#!/usr/bin/env pwsh

Write-Host "=== Unraid MCP Configuration Generator ===" -ForegroundColor Cyan
Write-Host ""

# Get user inputs
Write-Host "Please provide the following information:" -ForegroundColor Yellow
Write-Host ""

# MCP Building directory
Write-Host "MCP Building Directory" -ForegroundColor Green
Write-Host "Current directory: $(Get-Location)"
$mcpPath = Read-Host "Is this correct? (Y/n)"
if ($mcpPath -eq "n" -or $mcpPath -eq "N") {
    $mcpPath = Read-Host "Enter full path to MCP-building directory"
} else {
    $mcpPath = Get-Location
}

# Unraid details
Write-Host "`nUnraid Server Details" -ForegroundColor Green
$unraidHost = Read-Host "Unraid hostname or IP (e.g., 192.168.1.100 or unraid.local)"
$unraidUser = Read-Host "SSH username (default: root)"
if ([string]::IsNullOrWhiteSpace($unraidUser)) {
    $unraidUser = "root"
}

# SSH key path
Write-Host "`nSSH Key Path" -ForegroundColor Green
$defaultKeyPath = "$env:USERPROFILE\.ssh\id_ed25519"
Write-Host "Default: $defaultKeyPath"
$keyPath = Read-Host "SSH key path (press Enter for default)"
if ([string]::IsNullOrWhiteSpace($keyPath)) {
    $keyPath = $defaultKeyPath
}

# Filesystem paths
Write-Host "`nFilesystem Access Paths" -ForegroundColor Green
Write-Host "Enter paths the AI can access (press Enter when done):"
$fsPaths = @()
$defaultPaths = @("/mnt/user/appdata", "/mnt/user/domains", "/boot/config")
Write-Host "Suggested: /mnt/user/appdata, /mnt/user/domains, /boot/config"
$useDefaults = Read-Host "Use suggested paths? (Y/n)"
if ($useDefaults -ne "n" -and $useDefaults -ne "N") {
    $fsPaths = $defaultPaths
} else {
    do {
        $path = Read-Host "Path (or press Enter to finish)"
        if (![string]::IsNullOrWhiteSpace($path)) {
            $fsPaths += $path
        }
    } while (![string]::IsNullOrWhiteSpace($path))
}

# Git repo path
Write-Host "`nGit Repository Path (optional)" -ForegroundColor Green
Write-Host "Default: /mnt/user/appdata"
$gitPath = Read-Host "Git repository path (press Enter for default)"
if ([string]::IsNullOrWhiteSpace($gitPath)) {
    $gitPath = "/mnt/user/appdata"
}

# Generate configuration
Write-Host "`nGenerating configuration..." -ForegroundColor Yellow

# Convert Windows path for JSON
$mcpPathJson = $mcpPath.ToString().Replace('\', '\\')
$keyPathJson = $keyPath.Replace('\', '\\')

$config = @{
    mcpServers = @{
        "unraid-ssh" = @{
            command = "node"
            args = @("$mcpPathJson\\servers\\ssh\\dist\\index.js")
            env = @{
                SSH_HOST = $unraidHost
                SSH_PORT = "22"
                SSH_USER = $unraidUser
                SSH_KEY_PATH = $keyPathJson
                SSH_TIMEOUT = "30000"
            }
        }
        "unraid-docker" = @{
            command = "node"
            args = @("$mcpPathJson\\servers\\docker\\dist\\index.js")
            env = @{
                DOCKER_HOST = "ssh://$unraidUser@$unraidHost"
            }
        }
        "unraid-filesystem" = @{
            command = "npx"
            args = @("-y", "@modelcontextprotocol/server-filesystem") + $fsPaths
        }
        "unraid-git" = @{
            command = "npx"
            args = @("-y", "@modelcontextprotocol/server-git", $gitPath)
            env = @{
                GIT_AUTHOR_NAME = "Unraid AI"
                GIT_AUTHOR_EMAIL = "ai@unraid.local"
                GIT_COMMITTER_NAME = "Unraid AI"
                GIT_COMMITTER_EMAIL = "ai@unraid.local"
            }
        }
    }
}

# Convert to JSON
$jsonConfig = $config | ConvertTo-Json -Depth 10

# Output to file
$outputPath = ".\claude_desktop_config.json"
$jsonConfig | Out-File -FilePath $outputPath -Encoding UTF8

Write-Host "`n✓ Configuration generated!" -ForegroundColor Green
Write-Host "  Saved to: $outputPath" -ForegroundColor Cyan
Write-Host ""

# Show the config
Write-Host "=== Generated Configuration ===" -ForegroundColor Cyan
Write-Host $jsonConfig
Write-Host ""

# Instructions
Write-Host "=== Next Steps ===" -ForegroundColor Yellow
Write-Host "1. Review the configuration above"
Write-Host "2. Copy the generated config to Claude Desktop:"
Write-Host "   Copy-Item '$outputPath' '$env:APPDATA\Claude\claude_desktop_config.json'"
Write-Host "3. Restart Claude Desktop"
Write-Host "4. Test with: 'Can you test the SSH connection to my Unraid server?'"
Write-Host ""

# Offer to copy
$autoCopy = Read-Host "Copy to Claude Desktop now? (Y/n)"
if ($autoCopy -ne "n" -and $autoCopy -ne "N") {
    $claudeConfigPath = "$env:APPDATA\Claude\claude_desktop_config.json"

    # Backup existing config if it exists
    if (Test-Path $claudeConfigPath) {
        $backupPath = "$env:APPDATA\Claude\claude_desktop_config.json.backup"
        Copy-Item $claudeConfigPath $backupPath
        Write-Host "✓ Backed up existing config to $backupPath" -ForegroundColor Green
    }

    # Create directory if needed
    $claudeDir = "$env:APPDATA\Claude"
    if (!(Test-Path $claudeDir)) {
        New-Item -ItemType Directory -Path $claudeDir | Out-Null
    }

    # Copy config
    Copy-Item $outputPath $claudeConfigPath
    Write-Host "✓ Configuration copied to Claude Desktop" -ForegroundColor Green
    Write-Host ""
    Write-Host "Now restart Claude Desktop!" -ForegroundColor Yellow
}

Write-Host "`n=== Configuration Complete ===" -ForegroundColor Cyan
```

## How to Use

1. **Open PowerShell** in your MCP-building directory
2. **Run the script:**
   ```powershell
   .\generate-config.ps1
   ```
3. **Answer the prompts:**
   - MCP-building directory location
   - Unraid IP/hostname
   - SSH username (usually root)
   - SSH key path
   - Filesystem paths to allow access
   - Git repository path

4. **The script will:**
   - Generate the correct configuration
   - Show you the configuration
   - Optionally copy it to Claude Desktop
   - Create a backup of your existing config

## Manual Copy

If you don't want to auto-copy, copy manually:

```powershell
# Copy generated config to Claude Desktop
Copy-Item .\claude_desktop_config.json $env:APPDATA\Claude\claude_desktop_config.json

# Restart Claude Desktop
Write-Host "Now restart Claude Desktop"
```

## Validation Script

To validate your configuration after creation:

```powershell
#!/usr/bin/env pwsh

Write-Host "=== Validating Configuration ===" -ForegroundColor Cyan

$configPath = "$env:APPDATA\Claude\claude_desktop_config.json"

if (!(Test-Path $configPath)) {
    Write-Host "✗ Config file not found at $configPath" -ForegroundColor Red
    exit 1
}

Write-Host "✓ Config file exists" -ForegroundColor Green

# Load and validate JSON
try {
    $config = Get-Content $configPath | ConvertFrom-Json
    Write-Host "✓ Config is valid JSON" -ForegroundColor Green
} catch {
    Write-Host "✗ Config is not valid JSON: $_" -ForegroundColor Red
    exit 1
}

# Check for MCP servers
if ($config.mcpServers) {
    Write-Host "✓ mcpServers defined" -ForegroundColor Green

    # Check each server
    foreach ($serverName in $config.mcpServers.PSObject.Properties.Name) {
        Write-Host "`nChecking $serverName..." -ForegroundColor Yellow
        $server = $config.mcpServers.$serverName

        # Check command exists
        if ($server.command -eq "node") {
            if (Get-Command node -ErrorAction SilentlyContinue) {
                Write-Host "  ✓ Node.js available" -ForegroundColor Green
            } else {
                Write-Host "  ✗ Node.js not found" -ForegroundColor Red
            }

            # Check script path exists
            if ($server.args -and $server.args[0]) {
                $scriptPath = $server.args[0].Replace('\\', '\')
                if (Test-Path $scriptPath) {
                    Write-Host "  ✓ Script exists: $scriptPath" -ForegroundColor Green
                } else {
                    Write-Host "  ✗ Script not found: $scriptPath" -ForegroundColor Red
                }
            }
        } elseif ($server.command -eq "npx") {
            if (Get-Command npx -ErrorAction SilentlyContinue) {
                Write-Host "  ✓ NPX available" -ForegroundColor Green
            } else {
                Write-Host "  ✗ NPX not found" -ForegroundColor Red
            }
        }

        # Check SSH key if specified
        if ($server.env.SSH_KEY_PATH) {
            $keyPath = $server.env.SSH_KEY_PATH.Replace('\\', '\')
            if (Test-Path $keyPath) {
                Write-Host "  ✓ SSH key exists: $keyPath" -ForegroundColor Green
            } else {
                Write-Host "  ✗ SSH key not found: $keyPath" -ForegroundColor Red
            }
        }
    }
} else {
    Write-Host "✗ mcpServers not defined" -ForegroundColor Red
    exit 1
}

Write-Host "`n=== Validation Complete ===" -ForegroundColor Cyan
```

Save as `validate-config.ps1` and run:
```powershell
.\validate-config.ps1
```
