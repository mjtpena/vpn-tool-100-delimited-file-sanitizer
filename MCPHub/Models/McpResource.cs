namespace MCPHub.Models;

public record McpResource
{
    public string Uri { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
}
