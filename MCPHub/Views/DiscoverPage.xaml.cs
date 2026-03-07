using MCPHub.Models;
using MCPHub.ViewModels;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace MCPHub.Views;

public sealed partial class DiscoverPage : Page
{
    public DiscoverViewModel ViewModel { get; }

    public DiscoverPage()
    {
        InitializeComponent();
        ViewModel = AppServices.Current.Discover;
        DataContext = ViewModel;
    }

    private async void OnInstallClicked(object sender, RoutedEventArgs e)
    {
        if (sender is not FrameworkElement fe || fe.Tag is not string name)
        {
            return;
        }

        var entry = ViewModel.Entries.FirstOrDefault(i => i.Name == name);
        if (entry is null)
        {
            return;
        }

        await ViewModel.InstallAsync(entry);
    }
}
