using System.Diagnostics;
using MCPHub.Models;

namespace MCPHub.Services;

public class CatalogueService
{
    public IReadOnlyList<CatalogueEntry> GetBundledCatalogue()
    {
        return new List<CatalogueEntry>
        {
            new()
            {
                Name = "Filesystem",
                Description = "Expose a directory tree as MCP resources.",
                Transport = "stdio",
                InstallCommand = "npm install -g @modelcontextprotocol/server-filesystem",
                GitHubUrl = "https://github.com/modelcontextprotocol/servers/tree/main/packages/filesystem",
                Tags = new [] { "filesystem", "local" }
            },
            new()
            {
                Name = "Git",
                Description = "Interact with Git repositories via MCP.",
                Transport = "stdio",
                InstallCommand = "npm install -g @modelcontextprotocol/server-git",
                GitHubUrl = "https://github.com/modelcontextprotocol/servers/tree/main/packages/git",
                Tags = new [] { "git" }
            },
            new()
            {
                Name = "Fetch",
                Description = "HTTP/S fetch server for MCP.",
                Transport = "stdio",
                InstallCommand = "npm install -g @modelcontextprotocol/server-fetch",
                GitHubUrl = "https://github.com/modelcontextprotocol/servers/tree/main/packages/fetch",
                Tags = new [] { "http" }
            },
        };
    }

    public async Task<bool> InstallAsync(CatalogueEntry entry, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(entry.InstallCommand))
        {
            return false;
        }

        var psi = new ProcessStartInfo
        {
            FileName = "cmd.exe",
            Arguments = $"/c {entry.InstallCommand}",
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true,
        };

        var process = Process.Start(psi);
        if (process is null)
        {
            return false;
        }

        await process.WaitForExitAsync(cancellationToken);
        return process.ExitCode == 0;
    }
}
