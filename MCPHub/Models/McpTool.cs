using System.Text.Json.Nodes;

namespace MCPHub.Models;

public record McpTool
{
    public string Name { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public JsonNode? InputSchema { get; init; }
}
