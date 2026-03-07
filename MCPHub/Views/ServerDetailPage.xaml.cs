using MCPHub.Models;
using MCPHub.ViewModels;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace MCPHub.Views;

public sealed partial class ServerDetailPage : Page
{
    public ServerDetailViewModel ViewModel { get; }

    public IEnumerable<McpServer> AvailableServers => AppServices.Current.Servers.Servers;

    public ServerDetailPage()
    {
        InitializeComponent();
        ViewModel = AppServices.Current.ServerDetail;
        DataContext = ViewModel;
        Loaded += OnLoaded;
    }

    private async void OnLoaded(object sender, RoutedEventArgs e)
    {
        if (!AppServices.Current.Servers.Servers.Any())
        {
            await AppServices.Current.Servers.LoadAsync();
        }

        if (ServerPicker.SelectedItem is McpServer server)
        {
            await ViewModel.LoadAsync(server);
        }
        else if (AvailableServers.FirstOrDefault() is McpServer first)
        {
            ServerPicker.SelectedItem = first;
            await ViewModel.LoadAsync(first);
        }
    }

    private async void OnServerSelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (ServerPicker.SelectedItem is McpServer server)
        {
            await ViewModel.LoadAsync(server);
        }
    }

    private async void OnTestToolClicked(object sender, RoutedEventArgs e)
    {
        if (sender is not FrameworkElement fe || fe.Tag is not string toolName)
        {
            return;
        }

        var tool = ViewModel.Tools.FirstOrDefault(t => t.Name == toolName);
        if (tool is null)
        {
            return;
        }

        await ViewModel.InvokeToolAsync(tool);
    }
}
