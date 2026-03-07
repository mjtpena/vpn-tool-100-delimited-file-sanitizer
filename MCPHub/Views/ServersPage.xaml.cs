using MCPHub.Models;
using MCPHub.ViewModels;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace MCPHub.Views;

public sealed partial class ServersPage : Page
{
    public ServersViewModel ViewModel { get; }

    public ServersPage()
    {
        InitializeComponent();
        ViewModel = AppServices.Current.Servers;
        DataContext = ViewModel;
        Loaded += OnLoaded;
    }

    private async void OnLoaded(object sender, RoutedEventArgs e)
    {
        await ViewModel.LoadAsync();
    }

    private McpServer? FindServer(object sender)
    {
        if (sender is FrameworkElement fe && fe.Tag is Guid id)
        {
            return ViewModel.Servers.FirstOrDefault(s => s.Id == id);
        }

        return null;
    }

    private async void OnToggleServer(object sender, RoutedEventArgs e)
    {
        if (FindServer(sender) is not McpServer server || sender is not ToggleSwitch toggle) return;
        await ViewModel.ToggleAsync(server, toggle.IsOn);
    }

    private async void OnStartClicked(object sender, RoutedEventArgs e)
    {
        if (FindServer(sender) is not McpServer server) return;
        await ViewModel.StartAsync(server);
    }

    private async void OnStopClicked(object sender, RoutedEventArgs e)
    {
        if (FindServer(sender) is not McpServer server) return;
        await ViewModel.StopAsync(server);
    }

    private async void OnRestartClicked(object sender, RoutedEventArgs e)
    {
        if (FindServer(sender) is not McpServer server) return;
        await ViewModel.RestartAsync(server);
    }

    private async void OnRefreshClicked(object sender, RoutedEventArgs e)
    {
        await ViewModel.LoadAsync();
    }
}
