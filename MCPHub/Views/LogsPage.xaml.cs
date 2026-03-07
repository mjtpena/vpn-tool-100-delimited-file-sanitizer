using MCPHub.Models;
using MCPHub.ViewModels;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace MCPHub.Views;

public sealed partial class LogsPage : Page
{
    public LogsViewModel ViewModel { get; }

    public IEnumerable<McpServer> AvailableServers => AppServices.Current.Servers.Servers;

    public IReadOnlyList<string> Directions { get; } = new[] { "request", "response", "notification" };

    public LogsPage()
    {
        InitializeComponent();
        ViewModel = AppServices.Current.LogsView;
        DataContext = ViewModel;
        Loaded += OnLoaded;
    }

    private async void OnLoaded(object sender, RoutedEventArgs e)
    {
        if (!AppServices.Current.Servers.Servers.Any())
        {
            await AppServices.Current.Servers.LoadAsync();
        }
        ViewModel.Refresh();
    }

    private void OnServerChanged(object sender, SelectionChangedEventArgs e)
    {
        if (sender is not ComboBox cb) return;
        ViewModel.SelectedServerId = cb.SelectedItem is McpServer server ? server.Id : null;
        ViewModel.Refresh();
    }

    private void OnDirectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (sender is ComboBox cb)
        {
            ViewModel.FilterDirection = cb.SelectedItem as string;
            ViewModel.Refresh();
        }
    }

    private void OnRefresh(object sender, RoutedEventArgs e) => ViewModel.Refresh();
}
