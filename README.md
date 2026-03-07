# Delimited File Sanitizer

Standalone static utility website for VPN-restricted environments.

## Run locally

```bash
python3 -m http.server 8080
```

## MCPHub (WinUI 3 MVP)

A Windows-focused MCP server registry and orchestration dashboard lives under `MCPHub/` as a WinUI 3 app scaffold.

### Build (Windows 11)

1. Install the Windows App SDK 1.6+ and the WinUI 3 workload in Visual Studio 2022.
2. Open `MCPHub.sln` and restore packages.
3. Run the `MCPHub` project (net10.0-windows) to launch the dashboard.
