using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using MCPHub.Models;

namespace MCPHub.Services;

public class ServerRegistryService
{
    private readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = true,
    };

    public async Task<IDictionary<string, McpServer>> ReadAsync(string configPath, CancellationToken cancellationToken = default)
    {
        if (!File.Exists(configPath))
        {
            return new Dictionary<string, McpServer>(StringComparer.OrdinalIgnoreCase);
        }

        await using var stream = File.OpenRead(configPath);
        using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
        if (!doc.RootElement.TryGetProperty("mcpServers", out var serversElement) || serversElement.ValueKind != JsonValueKind.Object)
        {
            return new Dictionary<string, McpServer>(StringComparer.OrdinalIgnoreCase);
        }

        var result = new Dictionary<string, McpServer>(StringComparer.OrdinalIgnoreCase);
        foreach (var serverProp in serversElement.EnumerateObject())
        {
            var obj = serverProp.Value;
            var command = obj.TryGetProperty("command", out var cmdEl) ? cmdEl.GetString() ?? string.Empty : string.Empty;
            var args = obj.TryGetProperty("args", out var argsEl) && argsEl.ValueKind == JsonValueKind.Array
                ? argsEl.EnumerateArray().Select(a => a.GetString() ?? string.Empty).ToArray()
                : Array.Empty<string>();
            var env = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            if (obj.TryGetProperty("env", out var envEl) && envEl.ValueKind == JsonValueKind.Object)
            {
                foreach (var pair in envEl.EnumerateObject())
                {
                    env[pair.Name] = pair.Value.GetString() ?? string.Empty;
                }
            }

            var server = new McpServer
            {
                Name = serverProp.Name,
                Command = command,
                Args = args,
                Env = env,
                TransportType = obj.TryGetProperty("transport", out var tEl) ? tEl.GetString() ?? "stdio" : "stdio",
                SseUrl = obj.TryGetProperty("sseUrl", out var sseEl) ? sseEl.GetString() ?? string.Empty : string.Empty,
                IsEnabled = true,
                RegisteredInApps = Array.Empty<string>(),
            };

            result[server.Name] = server;
        }

        return result;
    }

    public async Task WriteAsync(string configPath, IDictionary<string, McpServer> servers, CancellationToken cancellationToken = default)
    {
        JsonNode root;
        if (File.Exists(configPath))
        {
            var existing = await File.ReadAllTextAsync(configPath, cancellationToken);
            root = JsonNode.Parse(existing) ?? new JsonObject();
        }
        else
        {
            root = new JsonObject();
        }

        if (root is not JsonObject obj)
        {
            root = new JsonObject();
            obj = (JsonObject)root;
        }

        var mcpServers = new JsonObject();
        foreach (var server in servers.Values)
        {
            var serverObj = new JsonObject
            {
                ["command"] = server.Command,
                ["args"] = new JsonArray(server.Args.Select(a => (JsonNode?)a).ToArray()),
                ["env"] = new JsonObject(server.Env.ToDictionary(kv => kv.Key, kv => (JsonNode?)kv.Value, StringComparer.OrdinalIgnoreCase)),
            };

            if (!string.IsNullOrWhiteSpace(server.TransportType) && server.TransportType != "stdio")
            {
                serverObj["transport"] = server.TransportType;
            }

            if (!string.IsNullOrWhiteSpace(server.SseUrl))
            {
                serverObj["sseUrl"] = server.SseUrl;
            }

            mcpServers[server.Name] = serverObj;
        }

        obj["mcpServers"] = mcpServers;

        var tempPath = Path.GetTempFileName();
        await File.WriteAllTextAsync(tempPath, obj.ToJsonString(_jsonOptions), Encoding.UTF8, cancellationToken);

        Directory.CreateDirectory(Path.GetDirectoryName(configPath)!);
        File.Move(tempPath, configPath, true);
    }

    public async Task ApplyToAllAsync(IEnumerable<HostApp> hosts, IDictionary<string, McpServer> servers, CancellationToken cancellationToken = default)
    {
        foreach (var host in hosts)
        {
            await WriteAsync(host.ConfigPath, servers, cancellationToken);
        }
    }
}
