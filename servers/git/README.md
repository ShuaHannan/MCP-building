# Git MCP Server

Version control integration for tracking configuration changes on your Unraid server through the Model Context Protocol.

## Overview

This is a wrapper/configuration guide for the official `@modelcontextprotocol/server-git` MCP server. It provides Git operations for tracking changes to your Unraid configurations.

## Features

- Initialize Git repositories
- Commit changes with messages
- View commit history
- Create and switch branches
- Push and pull from remotes
- View diffs and status
- Tag releases

## Installation

The Git server is installed via npm:

```bash
npm install -g @modelcontextprotocol/server-git
```

## Configuration

### Claude Desktop Configuration

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "unraid-git": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-git",
        "/mnt/user/appdata"
      ],
      "env": {
        "GIT_AUTHOR_NAME": "Unraid AI",
        "GIT_AUTHOR_EMAIL": "ai@unraid.local",
        "GIT_COMMITTER_NAME": "Unraid AI",
        "GIT_COMMITTER_EMAIL": "ai@unraid.local"
      }
    }
  }
}
```

### Environment Variables

```bash
GIT_AUTHOR_NAME="Unraid AI"
GIT_AUTHOR_EMAIL="ai@unraid.local"
GIT_COMMITTER_NAME="Unraid AI"
GIT_COMMITTER_EMAIL="ai@unraid.local"
```

## Common Use Cases

### Configuration Version Control

Track changes to Docker configurations:
```
/mnt/user/appdata/
├── .git/
├── nginx/
│   └── nginx.conf
├── plex/
│   └── Preferences.xml
└── ...
```

### Backup and Rollback

1. Commit configurations regularly
2. Tag stable versions
3. Rollback when needed

### Audit Trail

Track who (or what AI) made changes and when:
```
git log --oneline
a1b2c3d Update nginx proxy configuration
e4f5g6h Add Plex remote access settings
```

### Multi-Environment Management

Use branches for different environments:
- `main` - Production configuration
- `testing` - Test configurations
- `backup` - Backup branch

## Available Tools

The Git server provides these tools:

### git_init

Initialize a new Git repository.

**Input:**
- `path` (string): Path to initialize repository

### git_status

Show the working tree status.

**Input:**
- `repo_path` (string): Path to repository

### git_diff

Show changes between commits.

**Input:**
- `repo_path` (string): Path to repository
- `target` (string, optional): Commit/branch to compare

### git_commit

Record changes to the repository.

**Input:**
- `repo_path` (string): Path to repository
- `message` (string): Commit message

### git_log

Show commit logs.

**Input:**
- `repo_path` (string): Path to repository
- `max_count` (number, optional): Limit number of commits

### git_add

Add file contents to the staging area.

**Input:**
- `repo_path` (string): Path to repository
- `files` (array): Files to add

### git_branch

List, create, or delete branches.

**Input:**
- `repo_path` (string): Path to repository
- `action` (string): list, create, delete
- `branch_name` (string, optional): Branch name

### git_checkout

Switch branches or restore files.

**Input:**
- `repo_path` (string): Path to repository
- `target` (string): Branch or commit to checkout

### git_push

Update remote refs.

**Input:**
- `repo_path` (string): Path to repository
- `remote` (string, optional): Remote name (default: origin)
- `branch` (string, optional): Branch name

### git_pull

Fetch from and integrate with another repository.

**Input:**
- `repo_path` (string): Path to repository

## Usage Examples

### Initialize Repository

```typescript
{
  "tool": "git_init",
  "arguments": {
    "path": "/mnt/user/appdata"
  }
}
```

### Check Status

```typescript
{
  "tool": "git_status",
  "arguments": {
    "repo_path": "/mnt/user/appdata"
  }
}
```

### Commit Changes

```typescript
// Step 1: Add files
{
  "tool": "git_add",
  "arguments": {
    "repo_path": "/mnt/user/appdata",
    "files": ["nginx/nginx.conf"]
  }
}

// Step 2: Commit
{
  "tool": "git_commit",
  "arguments": {
    "repo_path": "/mnt/user/appdata",
    "message": "Update nginx proxy configuration"
  }
}
```

### View History

```typescript
{
  "tool": "git_log",
  "arguments": {
    "repo_path": "/mnt/user/appdata",
    "max_count": 10
  }
}
```

### Create Branch

```typescript
{
  "tool": "git_branch",
  "arguments": {
    "repo_path": "/mnt/user/appdata",
    "action": "create",
    "branch_name": "testing"
  }
}
```

### Push to Remote

```typescript
{
  "tool": "git_push",
  "arguments": {
    "repo_path": "/mnt/user/appdata",
    "remote": "origin",
    "branch": "main"
  }
}
```

## Integration Workflow

### Typical Configuration Change Workflow

1. **Check Status**
```typescript
{
  "tool": "git_status",
  "arguments": {
    "repo_path": "/mnt/user/appdata"
  }
}
```

2. **Make Changes** (using filesystem MCP)
```typescript
{
  "tool": "write_file",
  "arguments": {
    "path": "/mnt/user/appdata/nginx/nginx.conf",
    "content": "..."
  }
}
```

3. **Review Changes**
```typescript
{
  "tool": "git_diff",
  "arguments": {
    "repo_path": "/mnt/user/appdata"
  }
}
```

4. **Commit Changes**
```typescript
{
  "tool": "git_add",
  "arguments": {
    "repo_path": "/mnt/user/appdata",
    "files": ["nginx/nginx.conf"]
  }
}

{
  "tool": "git_commit",
  "arguments": {
    "repo_path": "/mnt/user/appdata",
    "message": "Update nginx configuration for new service"
  }
}
```

5. **Push to Remote** (optional)
```typescript
{
  "tool": "git_push",
  "arguments": {
    "repo_path": "/mnt/user/appdata"
  }
}
```

## Best Practices

### Commit Messages

Use clear, descriptive commit messages:

```
Good:
- "Add Plex remote access configuration"
- "Update nginx SSL certificates"
- "Fix Docker restart policy for all containers"

Bad:
- "Update"
- "Fix stuff"
- "Changes"
```

### Repository Structure

Organize your repository:

```
/mnt/user/appdata/
├── .git/
├── .gitignore          # Ignore sensitive files
├── README.md           # Document your setup
├── nginx/
│   └── nginx.conf
├── plex/
│   └── Preferences.xml
└── scripts/
    └── backup.sh
```

### .gitignore

Create a `.gitignore` to exclude sensitive files:

```gitignore
# Credentials
*.key
*.pem
*.env
**/secrets/

# Logs
*.log
**/logs/

# Databases
*.db
*.sqlite

# Cache
**/cache/
**/tmp/
```

### Remote Backups

Set up a remote repository for off-site backups:

```bash
# On Unraid
cd /mnt/user/appdata
git remote add origin git@github.com:user/unraid-configs.git
git push -u origin main
```

### Regular Commits

Commit changes regularly:
- After major configuration changes
- Before risky operations
- Daily automated commits

### Tagging Releases

Tag stable configurations:

```bash
git tag -a v1.0 -m "Stable configuration - 2024-01-15"
git push origin v1.0
```

## Security Considerations

### Sensitive Data

Never commit:
- API keys
- Passwords
- Private keys
- Tokens
- Personal information

Use environment variables or separate secret management.

### Private Repositories

Always use private repositories for Unraid configurations:
- GitHub private repos
- GitLab private repos
- Self-hosted Git server

### Access Control

Protect your repository:
- Use SSH keys for authentication
- Enable 2FA on Git hosting
- Limit access to necessary personnel

## Automated Backups

### Cron Job for Daily Commits

Create a script `/boot/config/plugins/user.scripts/scripts/git-backup/script`:

```bash
#!/bin/bash
cd /mnt/user/appdata
git add -A
git commit -m "Automated backup - $(date +%Y-%m-%d)"
git push origin main
```

Schedule it to run daily.

## Troubleshooting

### Repository Not Found

- Verify path exists: `ls /mnt/user/appdata/.git`
- Initialize repository if needed: `git init`

### Permission Denied

- Check file permissions: `ls -la /mnt/user/appdata/.git`
- Run as appropriate user

### Merge Conflicts

- View conflicts: `git status`
- Resolve manually or use: `git checkout --ours file` or `git checkout --theirs file`

### Detached HEAD

- Return to branch: `git checkout main`

## Unraid-Specific Considerations

### Flash Drive Considerations

Don't version control the `/boot` directory extensively:
- Flash drives have limited write cycles
- Focus on `/boot/config` only if needed

### Array Mounting

Ensure the array is mounted before Git operations:
- Array must be started
- Cache drive considerations

### Docker AppData

Best for version control:
- Configuration files
- Scripts
- Settings

Not recommended:
- Databases
- Media files
- Cache directories

## Integration with CI/CD

### GitHub Actions Example

Automatically test configuration changes:

```yaml
name: Validate Configs

on: [push]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Validate nginx config
        run: nginx -t -c nginx/nginx.conf
```

## Further Reading

- [Official MCP Git Server](https://github.com/modelcontextprotocol/servers/tree/main/src/git)
- [Git Documentation](https://git-scm.com/doc)
- [Pro Git Book](https://git-scm.com/book/en/v2)

## License

The official `@modelcontextprotocol/server-git` is licensed under MIT.
