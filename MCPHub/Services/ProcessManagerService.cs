using System.Diagnostics;
using MCPHub.Models;

namespace MCPHub.Services;

public class ProcessManagerService : IDisposable
{
    private readonly Dictionary<Guid, Process> _processes = new();
    private bool _disposed;

    public Task<Process?> StartAsync(McpServer server, CancellationToken cancellationToken = default)
    {
        if (!string.Equals(server.TransportType, "stdio", StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult<Process?>(null);
        }

        var psi = new ProcessStartInfo
        {
            FileName = server.Command,
            UseShellExecute = false,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true,
        };

        if (!string.IsNullOrWhiteSpace(server.WorkingDirectory))
        {
            psi.WorkingDirectory = server.WorkingDirectory;
        }

        foreach (var arg in server.Args)
        {
            psi.ArgumentList.Add(arg);
        }

        foreach (var env in server.Env)
        {
            psi.Environment[env.Key] = env.Value;
        }

        var process = new Process { StartInfo = psi, EnableRaisingEvents = true };
        process.Exited += (_, _) => _processes.Remove(server.Id);

        if (!process.Start())
        {
            return Task.FromResult<Process?>(null);
        }

        _processes[server.Id] = process;
        return Task.FromResult<Process?>(process);
    }

    public async Task StopAsync(Guid serverId, CancellationToken cancellationToken = default)
    {
        if (!_processes.TryGetValue(serverId, out var process) || process.HasExited)
        {
            return;
        }

        try
        {
            process.Kill(entireProcessTree: true);
            await process.WaitForExitAsync(cancellationToken);
        }
        catch (InvalidOperationException)
        {
            // Process already exited.
        }
        finally
        {
            _processes.Remove(serverId);
        }
    }

    public async Task<Process?> RestartAsync(McpServer server, CancellationToken cancellationToken = default)
    {
        await StopAsync(server.Id, cancellationToken);
        return await StartAsync(server, cancellationToken);
    }

    public bool IsRunning(Guid serverId)
    {
        return _processes.TryGetValue(serverId, out var process) && !process.HasExited;
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;

        foreach (var process in _processes.Values.ToArray())
        {
            try
            {
                if (!process.HasExited)
                {
                    process.Kill(entireProcessTree: true);
                }
            }
            catch (InvalidOperationException)
            {
                // already gone
            }
        }

        _processes.Clear();
    }
}
