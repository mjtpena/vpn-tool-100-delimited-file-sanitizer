using System.Collections.ObjectModel;
using System.Text.Json.Nodes;
using CommunityToolkit.Mvvm.ComponentModel;
using MCPHub.Models;
using MCPHub.Services;

namespace MCPHub.ViewModels;

public partial class ServerDetailViewModel : ObservableObject
{
    private readonly McpClientService _client;

    [ObservableProperty]
    private McpServer? _server;

    [ObservableProperty]
    private string? _rawResponse;

    [ObservableProperty]
    private string? _toolInputJson;

    public ObservableCollection<McpTool> Tools { get; } = new();
    public ObservableCollection<McpResource> Resources { get; } = new();
    public ObservableCollection<McpPrompt> Prompts { get; } = new();

    public ServerDetailViewModel(McpClientService client)
    {
        _client = client;
    }

    public async Task LoadAsync(McpServer server, CancellationToken cancellationToken = default)
    {
        Server = server;
        Tools.Clear();
        Resources.Clear();
        Prompts.Clear();

        foreach (var tool in await _client.ListToolsAsync(server.Id, cancellationToken))
        {
            Tools.Add(tool);
        }

        foreach (var resource in await _client.ListResourcesAsync(server.Id, cancellationToken))
        {
            Resources.Add(resource);
        }
    }

    public async Task InvokeToolAsync(McpTool tool, CancellationToken cancellationToken = default)
    {
        if (Server is null)
        {
            return;
        }

        JsonObject args;
        try
        {
            args = string.IsNullOrWhiteSpace(ToolInputJson)
                ? new JsonObject()
                : JsonNode.Parse(ToolInputJson!) as JsonObject ?? new JsonObject();
        }
        catch (Exception ex)
        {
            RawResponse = $"Invalid JSON: {ex.Message}";
            return;
        }

        var response = await _client.CallToolAsync(Server.Id, tool.Name, args, cancellationToken);
        RawResponse = response?.ToJsonString(new System.Text.Json.JsonSerializerOptions { WriteIndented = true }) ?? "No response";
    }
}
