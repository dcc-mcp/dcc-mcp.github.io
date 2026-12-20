<p align="center">
  <a href="https://dcc-mcp.github.io/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/public/brand/dcc-mcp-logo-admin-dark.png">
      <img src="docs/public/brand/dcc-mcp-logo.png" alt="DCC-MCP" width="192" align="middle">
    </picture>
  </a>
  <a href="https://github.com/dcc-mcp/agent-buddy"><img src="docs/public/brand/studio.webp" alt="Xiao L, Xiao X and Xiao C in the paper crane studio" width="408" align="middle"></a>
</p>

<p align="center">
  <a href="https://github.com/dcc-mcp/dcc-mcp-desktop">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/public/brand/dcc-buddy-dark.svg">
      <img src="docs/public/brand/dcc-buddy-light.svg" width="252" alt="DCC Buddy">
    </picture>
  </a>
</p>

# DCC-MCP website

Official website and unified documentation portal for the [DCC-MCP ecosystem](https://github.com/dcc-mcp).

The portal owns shared onboarding, agent workflows in nine languages, development routes, the ecosystem directory, and an Admin-aligned live Marketplace with source-pinned showcase media. Detailed host installation and API reference remain with their owning repositories.

The [brand asset guide](docs/public/brand/README.md) records the DCC Buddy artwork and [theme tokens](docs/.vitepress/theme/studio.css) used by the VitePress site.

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

See [Use DCC-MCP from an agent](https://dcc-mcp.github.io/agents) and [`llms.txt`](https://dcc-mcp.github.io/llms.txt) for the official Skill setup, Gateway configuration, and troubleshooting. Host-specific installation and API details remain in the owning adapter repositories.

## Local development

```bash
npm install
npm run docs:dev
```

Production builds use `npm run docs:build` and deploy to [dcc-mcp.github.io](https://dcc-mcp.github.io/).

## Showcase collection

The [official Showcase](https://dcc-mcp.github.io/showcase/) is published by [dcc-mcp/showcase](https://github.com/dcc-mcp/showcase). This portal links to the collection; adapter overviews remain at [/examples](https://dcc-mcp.github.io/examples), with media under `/showcase-media/` to avoid the project Pages mount.
