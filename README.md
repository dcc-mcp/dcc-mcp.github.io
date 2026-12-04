<p align="center">
  <img src="docs/public/brand/dcc-mcp-logo.png" alt="DCC-MCP — Digital Content Creation Model Context Protocol" width="760">
</p>

# DCC-MCP website

Official website and unified documentation portal for the [DCC-MCP ecosystem](https://github.com/dcc-mcp).

The portal owns shared onboarding, English and Simplified Chinese agent workflows, development routes, the ecosystem directory, and an Admin-aligned live Marketplace with source-pinned showcase media. Detailed host installation and API reference remain with their owning repositories.

## Get started with the official CLI

`dccmcp` is the official standalone CLI for discovering DCC installations, installing adapter Skills, and connecting agents to MCP endpoints. `dcc-mcp-cli` remains a compatibility alias for existing automation; new installations use the [official CLI installer](https://github.com/dcc-mcp/dcc-mcp-cli#install).

On Linux and macOS:

```bash
curl -fL https://raw.githubusercontent.com/dcc-mcp/dcc-mcp-cli/main/scripts/install-cli.sh -o install-cli.sh
cat install-cli.sh
sh ./install-cli.sh
```

On Windows with PowerShell:

```powershell
Invoke-WebRequest https://raw.githubusercontent.com/dcc-mcp/dcc-mcp-cli/main/scripts/install-cli.ps1 -OutFile .\install-cli.ps1
Get-Content -Raw .\install-cli.ps1
& .\install-cli.ps1
```

Review the installer before running it. It places `dccmcp` on `PATH` and creates the `dcc-mcp-cli` compatibility alias. Verify the installation and discover available tools:

```bash
dccmcp --version
dccmcp health
dccmcp list
```

See [Use DCC-MCP from an agent](https://dcc-mcp.github.io/agents/) for the official Skill setup, Gateway configuration, and troubleshooting. Host-specific installation and API details remain in the owning adapter repositories.

## Local development

```bash
npm install
npm run docs:dev
```

Production builds use `npm run docs:build` and deploy to [dcc-mcp.github.io](https://dcc-mcp.github.io/).

## Showcase collection

The [official Showcase](https://dcc-mcp.github.io/showcase/) is published by [dcc-mcp/showcase](https://github.com/dcc-mcp/showcase). This portal links to the collection; adapter overviews remain at [/examples](https://dcc-mcp.github.io/examples), with media under `/showcase-media/` to avoid the project Pages mount.
