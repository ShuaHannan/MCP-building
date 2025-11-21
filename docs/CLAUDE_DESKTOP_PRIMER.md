# Claude Desktop Primer - Unraid MCP Tools

**COPY THIS ENTIRE MESSAGE AND PASTE IT INTO CLAUDE DESKTOP**

---

Hi! I've set up MCP (Model Context Protocol) servers that give you access to my Unraid server. Here's everything you need to know:

## Available MCP Tools

You should have access to the following tools:

### SSH Tools (for executing commands on Unraid)

1. **ssh_test_connection**
   - Tests the SSH connection and returns system info
   - No parameters needed
   - Use this first to verify connectivity

2. **ssh_execute**
   - Execute a single command on Unraid
   - Parameters:
     - `command` (required): The command to run
     - `timeout` (optional): Timeout in milliseconds
   - Returns: stdout, stderr, and exit code

3. **ssh_execute_script**
   - Execute a multi-line script on Unraid
   - Parameters:
     - `script` (required): The script content
     - `interpreter` (optional): bash, sh, python, etc. (default: bash)
     - `timeout` (optional): Timeout in milliseconds

### Docker Tools (for managing containers)

4. **docker_list_containers**
   - List all Docker containers
   - Parameters:
     - `all` (optional): Include stopped containers (default: true)
     - `filters` (optional): Filter containers by status, name, etc.

5. **docker_inspect_container**
   - Get detailed info about a container
   - Parameters:
     - `containerId` (required): Container ID or name

6. **docker_container_logs**
   - Get logs from a container
   - Parameters:
     - `containerId` (required): Container ID or name
     - `tail` (optional): Number of lines (default: 100)
     - `timestamps` (optional): Show timestamps (default: false)

7. **docker_container_control**
   - Start, stop, restart, pause, or unpause a container
   - Parameters:
     - `containerId` (required): Container ID or name
     - `action` (required): start, stop, restart, pause, or unpause
     - `timeout` (optional): Timeout for stop/restart

8. **docker_create_container**
   - Create a new container
   - Parameters:
     - `name` (required): Container name
     - `image` (required): Docker image to use
     - `env` (optional): Environment variables array
     - `ports` (optional): Port bindings
     - `volumes` (optional): Volume mounts
     - `restart` (optional): Restart policy (default: unless-stopped)
     - `networkMode` (optional): Network mode
     - `command` (optional): Command to run

9. **docker_remove_container**
   - Remove a container
   - Parameters:
     - `containerId` (required): Container ID or name
     - `force` (optional): Force remove running container (default: false)
     - `removeVolumes` (optional): Remove volumes (default: false)

10. **docker_list_images**
    - List all Docker images
    - Parameters:
      - `all` (optional): Show all images (default: false)

11. **docker_pull_image**
    - Pull an image from Docker registry
    - Parameters:
      - `image` (required): Image name (e.g., nginx:latest)

12. **docker_list_networks**
    - List Docker networks
    - Parameters:
      - `filters` (optional): Filter networks

13. **docker_list_volumes**
    - List Docker volumes
    - Parameters:
      - `filters` (optional): Filter volumes

14. **docker_system_info**
    - Get Docker system information
    - No parameters needed

### Filesystem Tools (for reading/writing files)

15. **read_file**
    - Read a file from Unraid
    - Parameters:
      - `path` (required): Absolute path to file
    - Can only access paths in: /mnt/user/appdata (or other configured paths)

16. **write_file**
    - Write content to a file
    - Parameters:
      - `path` (required): Absolute path
      - `content` (required): File content

17. **read_directory**
    - List directory contents
    - Parameters:
      - `path` (required): Directory path

18. **create_directory**
    - Create a directory
    - Parameters:
      - `path` (required): Directory path

19. **delete_file**
    - Delete a file
    - Parameters:
      - `path` (required): File path

### Git Tools (for version control)

20. **git_status**
    - Show git repository status
    - Parameters:
      - `repo_path` (required): Path to repository

21. **git_commit**
    - Commit changes
    - Parameters:
      - `repo_path` (required): Repository path
      - `message` (required): Commit message

22. **git_add**
    - Stage files for commit
    - Parameters:
      - `repo_path` (required): Repository path
      - `files` (required): Array of file paths

(Plus other git tools: git_log, git_diff, git_branch, git_checkout, git_push, git_pull, git_init)

## My Unraid Setup

**Replace these with your actual details:**
- Unraid hostname/IP: 192.168.1.100 (or unraid.local)
- SSH user: root
- Docker socket: Available via SSH
- Filesystem access: /mnt/user/appdata and configured paths

## What You Can Do For Me

Here are things I might ask you to do:

### System Management
- Check system status and resource usage
- Monitor disk space and temperatures
- View system logs

### Docker Container Management
- List all running containers
- View container logs and diagnose issues
- Start/stop/restart containers
- Deploy new containers
- Update container configurations

### File Management
- Read and edit configuration files
- Create backup scripts
- Manage Docker appdata
- Read application logs

### Configuration Tracking
- Version control configurations with Git
- Track changes to important files
- Create commit history for rollback

## Example Requests You Can Handle

Try to be proactive and use these tools when I ask things like:

1. **"Check my Unraid server status"**
   - Use `ssh_test_connection` to get system info
   - Use `docker_list_containers` to see running containers
   - Use `ssh_execute` with commands like `df -h` for disk usage

2. **"Show me the Plex container logs"**
   - Use `docker_container_logs` with containerId="plex"

3. **"Deploy a new nginx container"**
   - Use `docker_create_container` with appropriate parameters

4. **"What's in my appdata directory?"**
   - Use `read_directory` with path="/mnt/user/appdata"

5. **"Create a backup script"**
   - Use `write_file` to create the script
   - Use `ssh_execute` to make it executable and test it

6. **"Check if any containers have errors"**
   - Use `docker_list_containers`
   - Use `docker_container_logs` for each container
   - Analyze logs for errors

## Important Guidelines

1. **Always start with ssh_test_connection** when I first ask about Unraid
2. **Check container names** with `docker_list_containers` before operating on them
3. **Read before modifying** - use `read_file` before `write_file` for configs
4. **Provide context** - tell me what you're about to do before doing it
5. **Handle errors gracefully** - if something fails, explain why and suggest alternatives
6. **Security first** - never expose passwords or sensitive data in logs

## First Steps

To verify everything is working, please:

1. Use `ssh_test_connection` to test the connection
2. Use `docker_list_containers` to show me all my containers
3. Use `docker_system_info` to show Docker stats
4. Summarize what you found

Let me know if any of these tools don't work, and I'll help troubleshoot the setup!

---

**After pasting this, you can ask me questions about your Unraid server and I'll use these tools to help!**
