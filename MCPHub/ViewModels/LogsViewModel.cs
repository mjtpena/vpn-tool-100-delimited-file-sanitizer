using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using MCPHub.Models;
using MCPHub.Services;

namespace MCPHub.ViewModels;

public partial class LogsViewModel : ObservableObject
{
    private readonly LogStreamService _logs;

    [ObservableProperty]
    private Guid? _selectedServerId;

    [ObservableProperty]
    private string? _filterDirection;

    public ObservableCollection<LogEntry> Entries { get; } = new();

    public LogsViewModel(LogStreamService logs)
    {
        _logs = logs;
        Refresh();
    }

    public void Refresh()
    {
        Entries.Clear();
        foreach (var entry in _logs.Filter(SelectedServerId, FilterDirection))
        {
            Entries.Add(entry);
        }
    }
}
