namespace MCPHub.Models;

public record CatalogueEntry
{
    public string Name { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Transport { get; init; } = "stdio";
    public string InstallCommand { get; init; } = string.Empty;
    public string? GitHubUrl { get; init; }
    public string[] Tags { get; init; } = Array.Empty<string>();
}
