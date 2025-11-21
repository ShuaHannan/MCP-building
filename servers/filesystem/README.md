# Filesystem MCP Server

Controlled filesystem access for reading and writing files on your Unraid server with path restrictions.

## Overview

This is a wrapper/configuration guide for the official `@modelcontextprotocol/server-filesystem` MCP server. It provides safe, controlled access to the filesystem with path allowlisting.

## Features

- Read files and directories
- Write files
- Create directories
- Delete files (with safety checks)
- Path allowlisting for security
- Works with Unraid file structure

## Installation

The filesystem server is installed via npm and doesn't require custom code:

```bash
npm install -g @modelcontextprotocol/server-filesystem
```

## Configuration

### Claude Desktop Configuration

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "unraid-filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/mnt/user/appdata",
        "/mnt/user/domains",
        "/boot/config"
      ]
    }
  }
}
```

### Path Configuration

The paths specified in the `args` array are the ONLY paths the AI can access. This is a critical security feature.

#### Recommended Unraid Paths

```json
{
  "mcpServers": {
    "unraid-filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/mnt/user/appdata",      // Docker appdata
        "/mnt/user/domains",       // VM configurations
        "/boot/config",            // Unraid config files
        "/mnt/user/system",        // System files
        "/var/log"                 // Log files (read-only recommended)
      ]
    }
  }
}
```

## Common Use Cases

### Docker Configuration Management

Access Docker container configurations:
- `/mnt/user/appdata/plex/` - Plex configuration
- `/mnt/user/appdata/nginx/` - Nginx configuration
- `/mnt/user/appdata/*/` - All container configs

### Script Management

Store and manage scripts:
- `/boot/config/plugins/` - Unraid plugin scripts
- `/mnt/user/scripts/` - Custom user scripts

### Log Analysis

Read system and application logs:
- `/var/log/syslog` - System logs
- `/mnt/user/appdata/*/logs/` - Application logs

### VM Configuration

Manage VM configurations:
- `/mnt/user/domains/` - VM XML files

## Available Tools

The filesystem server provides these tools:

### read_file

Read the contents of a file.

**Input:**
- `path` (string): Absolute path to the file

### write_file

Write content to a file.

**Input:**
- `path` (string): Absolute path to the file
- `content` (string): Content to write

### read_directory

List contents of a directory.

**Input:**
- `path` (string): Absolute path to the directory

### create_directory

Create a new directory.

**Input:**
- `path` (string): Absolute path for the new directory

### delete_file

Delete a file.

**Input:**
- `path` (string): Absolute path to the file

### move_file

Move or rename a file.

**Input:**
- `source` (string): Current path
- `destination` (string): New path

## Security Best Practices

### Path Allowlisting

Only include paths that the AI needs to access:

```json
// Good - Specific paths
["/mnt/user/appdata/nginx", "/mnt/user/appdata/plex"]

// Bad - Too broad
["/mnt/user/", "/"]
```

### Read-Only Access

For sensitive directories like logs, consider using read-only permissions:

```bash
# Make log directory read-only
chmod -R 555 /var/log
```

### Backup Strategy

Before allowing AI to modify files:
1. Create backups of critical configurations
2. Use version control (Git) for tracking changes
3. Test changes in a safe environment

### Dangerous Paths to Avoid

DO NOT include these paths unless absolutely necessary:

- `/` - Root filesystem
- `/boot/` - Boot configuration (except specific subdirs)
- `/mnt/disk*/` - Direct disk access
- `/proc/`, `/sys/` - System internals

## Usage Examples

### Read a Docker Configuration

```typescript
{
  "tool": "read_file",
  "arguments": {
    "path": "/mnt/user/appdata/plex/Preferences.xml"
  }
}
```

### Write a Script

```typescript
{
  "tool": "write_file",
  "arguments": {
    "path": "/mnt/user/scripts/backup.sh",
    "content": "#!/bin/bash\n# Backup script\ntar -czf /mnt/user/backups/appdata.tar.gz /mnt/user/appdata/"
  }
}
```

### List Docker Containers' Appdata

```typescript
{
  "tool": "read_directory",
  "arguments": {
    "path": "/mnt/user/appdata"
  }
}
```

### Create Configuration Directory

```typescript
{
  "tool": "create_directory",
  "arguments": {
    "path": "/mnt/user/appdata/my-app"
  }
}
```

## Integration with Other MCP Servers

The filesystem server works great with other MCP servers:

### With SSH Server

1. Use filesystem to create a script
2. Use SSH to execute the script

```typescript
// Step 1: Write script with filesystem
{
  "tool": "write_file",
  "arguments": {
    "path": "/tmp/deploy.sh",
    "content": "#!/bin/bash\ndocker restart plex"
  }
}

// Step 2: Execute with SSH
{
  "tool": "ssh_execute",
  "arguments": {
    "command": "bash /tmp/deploy.sh"
  }
}
```

### With Git Server

1. Modify configuration files with filesystem
2. Commit changes with Git

```typescript
// Step 1: Modify file
{
  "tool": "write_file",
  "arguments": {
    "path": "/mnt/user/appdata/nginx/nginx.conf",
    "content": "server { ... }"
  }
}

// Step 2: Commit with Git
{
  "tool": "git_commit",
  "arguments": {
    "message": "Update nginx configuration"
  }
}
```

## Troubleshooting

### Permission Denied

- Check file permissions: `ls -l /path/to/file`
- Verify MCP server runs as appropriate user
- Ensure path is in allowlist

### Path Not Allowed

- Add path to the `args` array in configuration
- Restart Claude Desktop
- Verify path is absolute, not relative

### File Not Found

- Verify path exists: `ls /path/to/file`
- Check for typos in path
- Ensure using absolute paths

## Unraid-Specific Tips

### AppData Structure

Unraid stores Docker appdata in `/mnt/user/appdata/[container-name]/`

Common structure:
```
/mnt/user/appdata/
├── plex/
│   ├── Preferences.xml
│   ├── Library/
│   └── Logs/
├── nginx/
│   ├── nginx.conf
│   └── sites-enabled/
└── ...
```

### User Share vs Disk

- Use `/mnt/user/` for User Shares (recommended)
- Avoid `/mnt/disk1/`, `/mnt/disk2/` (direct disk access)

### Array Mounting

Be aware of Unraid's array mounting:
- Array must be started for `/mnt/user/` access
- Cache drive may affect path availability

## Advanced Configuration

### Multiple Filesystem Instances

You can run multiple filesystem servers with different allowlists:

```json
{
  "mcpServers": {
    "unraid-filesystem-configs": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/mnt/user/appdata"
      ]
    },
    "unraid-filesystem-logs": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/var/log"
      ]
    }
  }
}
```

### Remote Filesystem Access

To access Unraid filesystem from Windows:

1. Use the SSH MCP server to create/read files remotely
2. Or mount Unraid shares on Windows and use local filesystem server
3. Or run the filesystem server directly on Unraid

## Further Reading

- [Official MCP Filesystem Server](https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem)
- [Unraid Documentation](https://docs.unraid.net/)
- [Docker on Unraid](https://docs.unraid.net/unraid-os/manual/docker-management/)

## License

The official `@modelcontextprotocol/server-filesystem` is licensed under MIT.
