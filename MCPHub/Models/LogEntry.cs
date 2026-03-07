namespace MCPHub.Models;

public record LogEntry
{
    public Guid ServerId { get; init; }
    public DateTimeOffset Timestamp { get; init; } = DateTimeOffset.Now;
    public string Direction { get; init; } = string.Empty; // request/response/notification
    public string Message { get; init; } = string.Empty;
}
