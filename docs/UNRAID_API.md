# Unraid API MCP Server (Future Development)

This document outlines the planned Unraid API MCP Server for direct integration with Unraid's management API.

## Status: Planned

This server is currently in the planning phase. The SSH and Docker servers provide most functionality needed, but a dedicated API server would offer:

- Native Unraid integration
- Better performance for certain operations
- Access to Unraid-specific features
- Simplified authentication

## Proposed Features

### Share Management

- Create/delete/modify user shares
- Set share permissions
- Configure share settings (cache, encryption, etc.)
- List all shares and their configurations

### VM Management

- Start/stop virtual machines
- Create new VMs
- Modify VM configurations
- View VM status and resources

### Array Management

- View array status
- Start/stop array
- Monitor disk health
- Get SMART data
- Manage disk assignments

### System Settings

- View system information
- Modify system settings
- User management
- Plugin management
- Update notifications

### Monitoring

- Real-time system stats
- Disk usage and temperature
- Network statistics
- Docker container metrics
- Parity check status

## API Research Needed

### Unraid API Documentation

Unraid doesn't have an official REST API, but provides:

1. **Web API Endpoints**: Reverse-engineer from web GUI
2. **Emhttp**: Unraid's web interface
3. **CLI Commands**: Via SSH (current approach)
4. **Docker API**: Already implemented via Docker MCP

### Potential Approaches

#### Option 1: Reverse-Engineer Web API

```typescript
// Example pseudo-code
class UnraidAPI {
  async getShares() {
    // Parse from /shares
  }

  async getArrayStatus() {
    // Parse from /Main
  }
}
```

**Pros:**
- Direct API access
- Potentially faster

**Cons:**
- Undocumented
- May break with updates
- Requires authentication cookies

#### Option 2: Parse CLI Output

```typescript
// Use SSH MCP to execute commands and parse
const shares = await ssh.execute("ls -la /mnt/user/");
const parsed = parseShares(shares.stdout);
```

**Pros:**
- Stable interface
- Uses existing SSH MCP

**Cons:**
- Slower
- Parsing complexity

#### Option 3: Unraid Plugin

Create an Unraid plugin that exposes a proper REST API:

```bash
# Install plugin on Unraid
/boot/config/plugins/unraid-api/
```

**Pros:**
- Clean, documented API
- Secure authentication
- Best integration

**Cons:**
- Requires plugin development
- Installation on Unraid needed

## Proposed Tool Interface

### get_shares

List all user shares.

**Output:**
```json
{
  "shares": [
    {
      "name": "appdata",
      "path": "/mnt/user/appdata",
      "useCache": "yes",
      "encrypted": false,
      "size": "50GB"
    }
  ]
}
```

### create_share

Create a new user share.

**Input:**
```json
{
  "name": "backups",
  "useCache": "yes",
  "encrypted": false,
  "included": ["disk1", "disk2"],
  "excluded": []
}
```

### get_array_status

Get array status and disk information.

**Output:**
```json
{
  "status": "started",
  "disks": [
    {
      "name": "disk1",
      "device": "/dev/sda1",
      "size": "8TB",
      "used": "4TB",
      "temp": "35C",
      "health": "healthy"
    }
  ],
  "parity": {
    "valid": true,
    "lastCheck": "2024-01-15"
  }
}
```

### manage_vm

Control virtual machines.

**Input:**
```json
{
  "vm": "Windows10",
  "action": "start"
}
```

### get_system_info

Get comprehensive system information.

**Output:**
```json
{
  "version": "6.12.6",
  "hostname": "unraid",
  "uptime": "15 days",
  "cpu": {
    "model": "Intel Xeon",
    "cores": 8,
    "usage": "25%"
  },
  "memory": {
    "total": "64GB",
    "used": "32GB"
  },
  "network": {
    "interfaces": [...]
  }
}
```

## Implementation Plan

When developing this server:

1. **Research Phase**
   - Document Unraid's internal APIs
   - Test reverse-engineering approach
   - Evaluate plugin option

2. **Prototype**
   - Build basic share management
   - Test authentication
   - Verify stability

3. **Core Features**
   - Share management
   - Array status
   - System information

4. **Extended Features**
   - VM management
   - Disk management
   - Plugin management

5. **Testing**
   - Test across Unraid versions
   - Security audit
   - Performance testing

## Alternative: Use Existing Tools

Until a dedicated API server is built, use:

### For Share Management
```typescript
// Via SSH MCP
{
  "tool": "ssh_execute",
  "arguments": {
    "command": "ls -la /mnt/user/"
  }
}
```

### For Array Status
```typescript
{
  "tool": "ssh_execute",
  "arguments": {
    "command": "mdcmd status"
  }
}
```

### For VM Management
```typescript
{
  "tool": "ssh_execute",
  "arguments": {
    "command": "virsh list --all"
  }
}
```

### For System Info
```typescript
{
  "tool": "ssh_execute",
  "arguments": {
    "command": "uname -a && free -h && df -h"
  }
}
```

## Community Contributions

If you're interested in developing the Unraid API MCP Server:

1. **Fork the repository**
2. **Create a new branch**: `git checkout -b feature/unraid-api`
3. **Research Unraid APIs**
4. **Implement the server**
5. **Submit a pull request**

### Helpful Resources

- [Unraid Forums](https://forums.unraid.net/)
- [Unraid Documentation](https://docs.unraid.net/)
- [Unraid GitHub](https://github.com/unraid)
- [Emhttp Source](https://github.com/bergware/webgui)

## Questions to Answer

Before implementation:

1. Does Unraid have any official API plans?
2. What's the best authentication method?
3. Should we build a plugin or use reverse-engineering?
4. What features are most valuable to users?
5. How do we handle Unraid version differences?

## Conclusion

The Unraid API MCP Server would be a valuable addition, but the SSH and Docker servers already provide most functionality. Development of this server is deferred until:

- Community demand is high
- Unraid provides official API documentation
- A stable implementation approach is identified

For now, the SSH MCP Server can execute any Unraid CLI command, providing full functionality albeit with less convenience.
