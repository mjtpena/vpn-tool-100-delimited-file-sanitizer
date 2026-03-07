using System.Text.Json;
using System.Text.Json.Nodes;
using MCPHub.Models;

namespace MCPHub.Services;

public class McpClientService
{
    private readonly ProcessManagerService _processManager;
    private readonly LogStreamService _logs;
    private readonly Dictionary<Guid, ConnectedSession> _sessions = new();

    public McpClientService(ProcessManagerService processManager, LogStreamService logs)
    {
        _processManager = processManager;
        _logs = logs;
    }

    public async Task<InitializeResult> ConnectAsync(McpServer server, CancellationToken cancellationToken = default)
    {
        if (server.TransportType.Equals("stdio", StringComparison.OrdinalIgnoreCase))
        {
            var process = await _processManager.StartAsync(server, cancellationToken);
            if (process is null)
            {
                return new InitializeResult(false, "Failed to start process.");
            }

            var session = new ConnectedSession(server, process);
            _sessions[server.Id] = session;
            var initPayload = BuildInitializePayload();
            session.Writer?.WriteLine(initPayload);
            session.Writer?.Flush();
            _logs.Add(new LogEntry { ServerId = server.Id, Direction = "request", Message = initPayload });
            session.Status = ServerStatus.Connecting;
            session.LastMessage = await session.Reader?.ReadLineAsync(cancellationToken) ?? "Awaiting response...";
            if (session.LastMessage is { })
            {
                _logs.Add(new LogEntry { ServerId = server.Id, Direction = "response", Message = session.LastMessage });
            }
            session.Status = ServerStatus.Running;
            return new InitializeResult(true, session.LastMessage ?? "connected");
        }

        var sseSession = new ConnectedSession(server, null)
        {
            Status = ServerStatus.Running,
            LastMessage = "Connected (SSE placeholder)",
        };
        _sessions[server.Id] = sseSession;
        return new InitializeResult(true, "Connected.");
    }

    public Task<List<McpTool>> ListToolsAsync(Guid serverId, CancellationToken cancellationToken = default)
    {
        if (!_sessions.TryGetValue(serverId, out var session))
        {
            return Task.FromResult(new List<McpTool>());
        }

        // Minimal request/response placeholder. A real implementation would issue JSON-RPC tools/list.
        var tools = new List<McpTool>
        {
            new() { Name = "echo", Description = "Echo a payload", InputSchema = JsonNode.Parse("""{"type":"object","properties":{"text":{"type":"string"}}}""") },
            new() { Name = "info", Description = "Return server information" },
        };

        session.LastMessage = "Tools listed";
        return Task.FromResult(tools);
    }

    public Task<List<McpResource>> ListResourcesAsync(Guid serverId, CancellationToken cancellationToken = default)
    {
        var resources = new List<McpResource>
        {
            new() { Uri = "file:///", Description = "Local filesystem root" },
        };
        if (_sessions.TryGetValue(serverId, out var session))
        {
            session.LastMessage = "Resources listed";
        }
        return Task.FromResult(resources);
    }

    public Task<JsonNode?> CallToolAsync(Guid serverId, string name, JsonObject args, CancellationToken cancellationToken = default)
    {
        if (_sessions.TryGetValue(serverId, out var session))
        {
            var payload = new JsonObject
            {
                ["jsonrpc"] = "2.0",
                ["id"] = Guid.NewGuid().ToString(),
                ["method"] = "tools/call",
                ["params"] = new JsonObject
                {
                    ["name"] = name,
                    ["arguments"] = args,
                },
            };
            session.Writer?.WriteLine(payload.ToJsonString());
            session.Writer?.Flush();
            session.LastMessage = payload.ToJsonString();
            _logs.Add(new LogEntry { ServerId = serverId, Direction = "request", Message = payload.ToJsonString() });
        }

        // Placeholder result
        return Task.FromResult<JsonNode?>(new JsonObject
        {
            ["ok"] = true,
            ["tool"] = name,
            ["echo"] = args,
        });
    }

    public async Task DisconnectAsync(Guid serverId, CancellationToken cancellationToken = default)
    {
        if (_sessions.Remove(serverId, out var session))
        {
            await _processManager.StopAsync(serverId, cancellationToken);
            session.Status = ServerStatus.Stopped;
        }
    }

    private static string BuildInitializePayload()
    {
        var payload = new
        {
            jsonrpc = "2.0",
            id = "init-1",
            method = "initialize",
            @params = new { },
        };
        return JsonSerializer.Serialize(payload);
    }

    private sealed class ConnectedSession
    {
        public ConnectedSession(McpServer server, System.Diagnostics.Process? process)
        {
            Server = server;
            Process = process;
            Reader = process?.StandardOutput;
            Writer = process?.StandardInput;
        }

        public McpServer Server { get; }
        public System.Diagnostics.Process? Process { get; }
        public TextReader? Reader { get; }
        public TextWriter? Writer { get; }
        public ServerStatus Status { get; set; } = ServerStatus.Unknown;
        public string? LastMessage { get; set; }
    }
}

public record InitializeResult(bool Success, string Message);
