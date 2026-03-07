using System.Linq;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using MCPHub.Views;

namespace MCPHub;

public sealed partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();
        Loaded += OnLoaded;
    }

    private void OnLoaded(object sender, RoutedEventArgs e)
    {
        var first = RootNav.MenuItems.OfType<NavigationViewItem>().FirstOrDefault();
        if (first != null)
        {
            RootNav.SelectedItem = first;
            ContentFrame.Navigate(typeof(ServersPage));
        }
    }

    private void OnNavigationSelectionChanged(NavigationView sender, NavigationViewSelectionChangedEventArgs args)
    {
        if (args.SelectedItem is not NavigationViewItem item) return;

        switch (item.Tag as string)
        {
            case "servers":
                ContentFrame.Navigate(typeof(ServersPage));
                break;
            case "detail":
                ContentFrame.Navigate(typeof(ServerDetailPage));
                break;
            case "discover":
                ContentFrame.Navigate(typeof(DiscoverPage));
                break;
            case "logs":
                ContentFrame.Navigate(typeof(LogsPage));
                break;
            case "settings":
                ContentFrame.Navigate(typeof(SettingsPage));
                break;
        }
    }
}
