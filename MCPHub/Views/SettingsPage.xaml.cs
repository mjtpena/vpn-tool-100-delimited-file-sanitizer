using System.Collections.ObjectModel;
using MCPHub.Models;
using Microsoft.UI.Xaml.Controls;

namespace MCPHub.Views;

public sealed partial class SettingsPage : Page
{
    public ObservableCollection<HostApp> HostApps { get; } = new();

    public SettingsPage()
    {
        InitializeComponent();
        foreach (var host in AppServices.Current.HostDetector.DetectInstalledHosts())
        {
            HostApps.Add(host);
        }
    }
}
