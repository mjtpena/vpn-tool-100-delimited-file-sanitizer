using MCPHub.Services;
using MCPHub.ViewModels;

namespace MCPHub;

public sealed class AppServices : IDisposable
{
    public static AppServices Current { get; } = new();

    public HostDetectorService HostDetector { get; }
    public ServerRegistryService Registry { get; }
    public ProcessManagerService Processes { get; }
    public McpClientService Client { get; }
    public HealthMonitorService Health { get; }
    public CatalogueService Catalogue { get; }
    public LogStreamService Logs { get; }

    public ServersViewModel Servers { get; }
    public ServerDetailViewModel ServerDetail { get; }
    public DiscoverViewModel Discover { get; }
    public LogsViewModel LogsView { get; }

    private AppServices()
    {
        HostDetector = new HostDetectorService();
        Registry = new ServerRegistryService();
        Processes = new ProcessManagerService();
        Health = new HealthMonitorService(Processes);
        Logs = new LogStreamService();
        Client = new McpClientService(Processes, Logs);
        Catalogue = new CatalogueService();

        Servers = new ServersViewModel(HostDetector, Registry, Processes, Client, Health);
        ServerDetail = new ServerDetailViewModel(Client);
        Discover = new DiscoverViewModel(Catalogue);
        LogsView = new LogsViewModel(Logs);
    }

    public void Dispose()
    {
        Processes.Dispose();
        Health.Dispose();
    }
}
