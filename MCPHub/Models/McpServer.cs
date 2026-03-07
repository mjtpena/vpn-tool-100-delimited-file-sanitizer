namespace MCPHub.Models;

public record McpServer
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string Name { get; init; } = string.Empty;
    public string TransportType { get; init; } = "stdio"; // stdio | sse | http
    public string Command { get; init; } = string.Empty;
    public string[] Args { get; init; } = Array.Empty<string>();
    public Dictionary<string, string> Env { get; init; } = new();
    public string SseUrl { get; init; } = string.Empty;
    public bool IsEnabled { get; set; }
    public ServerStatus Status { get; set; } = ServerStatus.Unknown;
    public string[] RegisteredInApps { get; init; } = Array.Empty<string>();
    public string? WorkingDirectory { get; init; }
}
