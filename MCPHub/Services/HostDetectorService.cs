using MCPHub.Models;

namespace MCPHub.Services;

public class HostDetectorService
{
    public IReadOnlyList<HostApp> DetectInstalledHosts(string? customConfigPath = null)
    {
        var appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        var hosts = new List<HostApp>
        {
            BuildHost("claude", "Claude Desktop", Path.Combine(appData, "Claude", "claude_desktop_config.json")),
            BuildHost("vscode", "VS Code (Copilot)", Path.Combine(appData, "Code", "User", "settings.json")),
            BuildHost("cursor", "Cursor", Path.Combine(appData, "Cursor", "User", "settings.json")),
            BuildHost("windsurf", "Windsurf", Path.Combine(appData, "Windsurf", "User", "settings.json")),
        };

        if (!string.IsNullOrWhiteSpace(customConfigPath))
        {
            hosts.Add(BuildHost("custom", "Custom", customConfigPath!));
        }

        return hosts;
    }

    private static HostApp BuildHost(string id, string name, string path)
    {
        return new HostApp
        {
            Id = id,
            Name = name,
            ConfigPath = path,
            IsDetected = File.Exists(path),
        };
    }
}
