using MCPHub.Models;

namespace MCPHub.Services;

public class HealthMonitorService : IDisposable
{
    private readonly ProcessManagerService _processManager;
    private readonly TimeSpan _interval = TimeSpan.FromSeconds(30);
    private Timer? _timer;
    private readonly Dictionary<Guid, ServerStatus> _statuses = new();
    private bool _disposed;

    public event EventHandler<HealthChangedEventArgs>? StatusChanged;

    public HealthMonitorService(ProcessManagerService processManager)
    {
        _processManager = processManager;
    }

    public void Start(IEnumerable<McpServer> servers)
    {
        foreach (var server in servers)
        {
            _statuses[server.Id] = server.Status;
        }

        _timer ??= new Timer(OnTick, null, TimeSpan.Zero, _interval);
    }

    public void UpdateTrackedServers(IEnumerable<McpServer> servers)
    {
        foreach (var server in servers)
        {
            if (!_statuses.ContainsKey(server.Id))
            {
                _statuses[server.Id] = ServerStatus.Unknown;
            }
        }
    }

    private void OnTick(object? state)
    {
        foreach (var (serverId, status) in _statuses.ToArray())
        {
            var newStatus = _processManager.IsRunning(serverId) ? ServerStatus.Running : ServerStatus.Stopped;
            if (status != newStatus)
            {
                _statuses[serverId] = newStatus;
                StatusChanged?.Invoke(this, new HealthChangedEventArgs(serverId, newStatus));
            }
        }
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;
        _timer?.Dispose();
    }
}

public record HealthChangedEventArgs(Guid ServerId, ServerStatus Status);
