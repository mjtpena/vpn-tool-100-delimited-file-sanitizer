using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using MCPHub.Models;
using MCPHub.Services;

namespace MCPHub.ViewModels;

public partial class DiscoverViewModel : ObservableObject
{
    private readonly CatalogueService _catalogue;

    [ObservableProperty]
    private string? _installStatus;

    public ObservableCollection<CatalogueEntry> Entries { get; } = new();

    public DiscoverViewModel(CatalogueService catalogue)
    {
        _catalogue = catalogue;
        foreach (var entry in _catalogue.GetBundledCatalogue())
        {
            Entries.Add(entry);
        }
    }

    public async Task InstallAsync(CatalogueEntry entry, CancellationToken cancellationToken = default)
    {
        InstallStatus = "Installing...";
        var success = await _catalogue.InstallAsync(entry, cancellationToken);
        InstallStatus = success ? $"Installed {entry.Name}" : $"Failed to install {entry.Name}";
    }
}
