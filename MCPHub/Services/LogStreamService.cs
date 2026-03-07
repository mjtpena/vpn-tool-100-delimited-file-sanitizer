using System.Collections.ObjectModel;
using MCPHub.Models;

namespace MCPHub.Services;

public class LogStreamService
{
    private readonly ObservableCollection<LogEntry> _entries = new();

    public ReadOnlyObservableCollection<LogEntry> Entries { get; }

    public LogStreamService()
    {
        Entries = new ReadOnlyObservableCollection<LogEntry>(_entries);
    }

    public void Add(LogEntry entry)
    {
        _entries.Add(entry);
        if (_entries.Count > 1000)
        {
            _entries.RemoveAt(0);
        }
    }

    public IEnumerable<LogEntry> Filter(Guid? serverId = null, string? direction = null)
    {
        return _entries.Where(e =>
            (serverId is null || e.ServerId == serverId.Value) &&
            (string.IsNullOrWhiteSpace(direction) || e.Direction.Equals(direction, StringComparison.OrdinalIgnoreCase)));
    }
}
