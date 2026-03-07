namespace MCPHub.Models;

public record HostApp
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string ConfigPath { get; init; } = string.Empty;
    public bool IsDetected { get; init; }
}
