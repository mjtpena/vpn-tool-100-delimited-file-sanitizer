using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using MCPHub.Models;
using MCPHub.Services;

namespace MCPHub.ViewModels;

public partial class ServersViewModel : ObservableObject
{
    private readonly HostDetectorService _hostDetector;
    private readonly ServerRegistryService _registry;
    private readonly ProcessManagerService _processes;
    private readonly McpClientService _client;
    private readonly HealthMonitorService _health;

    [ObservableProperty]
    private McpServer? _selectedServer;

    public ObservableCollection<McpServer> Servers { get; } = new();
    public ObservableCollection<HostApp> Hosts { get; } = new();

    public ServersViewModel(
        HostDetectorService hostDetector,
        ServerRegistryService registry,
        ProcessManagerService processes,
        McpClientService client,
        HealthMonitorService health)
    {
        _hostDetector = hostDetector;
        _registry = registry;
        _processes = processes;
        _client = client;
        _health = health;
        _health.StatusChanged += OnHealthChanged;
    }

    public async Task LoadAsync(CancellationToken cancellationToken = default)
    {
        Hosts.Clear();
        foreach (var host in _hostDetector.DetectInstalledHosts())
        {
            Hosts.Add(host);
        }

        var merged = new Dictionary<string, McpServer>(StringComparer.OrdinalIgnoreCase);
        foreach (var host in Hosts)
        {
            var servers = await _registry.ReadAsync(host.ConfigPath, cancellationToken);
            foreach (var server in servers.Values)
            {
                if (merged.TryGetValue(server.Name, out var existing))
                {
                    var apps = existing.RegisteredInApps.ToList();
                    apps.Add(host.Name);
                    existing.RegisteredInApps = apps.Distinct().ToArray();
                }
                else
                {
                    server.RegisteredInApps = new[] { host.Name };
                    merged[server.Name] = server;
                }
            }
        }

        Servers.Clear();
        foreach (var server in merged.Values)
        {
            Servers.Add(server);
        }

        _health.Start(Servers);
    }

    public async Task ToggleAsync(McpServer server, bool enabled, CancellationToken cancellationToken = default)
    {
        server.IsEnabled = enabled;
        await SaveServerAsync(server, cancellationToken);
    }

    public async Task StartAsync(McpServer server, CancellationToken cancellationToken = default)
    {
        server.Status = ServerStatus.Connecting;
        var result = await _client.ConnectAsync(server, cancellationToken);
        server.Status = result.Success ? ServerStatus.Running : ServerStatus.Error;
    }

    public async Task StopAsync(McpServer server, CancellationToken cancellationToken = default)
    {
        await _client.DisconnectAsync(server.Id, cancellationToken);
        server.Status = ServerStatus.Stopped;
    }

    public async Task RestartAsync(McpServer server, CancellationToken cancellationToken = default)
    {
        await StopAsync(server, cancellationToken);
        await StartAsync(server, cancellationToken);
    }

    public async Task ApplyToAllAsync(McpServer server, CancellationToken cancellationToken = default)
    {
        var map = new Dictionary<string, McpServer>(StringComparer.OrdinalIgnoreCase)
        {
            [server.Name] = server,
        };
        await _registry.ApplyToAllAsync(Hosts, map, cancellationToken);
    }

    private async Task SaveServerAsync(McpServer server, CancellationToken cancellationToken)
    {
        foreach (var host in Hosts)
        {
            var servers = await _registry.ReadAsync(host.ConfigPath, cancellationToken);
            servers[server.Name] = server;
            await _registry.WriteAsync(host.ConfigPath, servers, cancellationToken);
        }
    }

    private void OnHealthChanged(object? sender, HealthChangedEventArgs e)
    {
        var server = Servers.FirstOrDefault(s => s.Id == e.ServerId);
        if (server != null)
        {
            server.Status = e.Status;
            OnPropertyChanged(nameof(Servers));
        }
    }
}
