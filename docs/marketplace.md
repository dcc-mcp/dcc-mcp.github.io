---
title: DCC-MCP Marketplace
description: Search the official DCC-MCP catalog and copy a setup prompt or dcc-mcp-cli installation command.
pageClass: marketplace-page
outline: false
aside: false
---

# Search the package catalog

The [DCC-MCP Marketplace](https://github.com/dcc-mcp/marketplace) lists Skills, asset providers, studio integrations, and shared infrastructure. Select a target DCC, then copy either a setup prompt or the exact CLI command.

This website does not install software. After you approve the change,
`dccmcp marketplace install ... --reload` installs the selected package ID and
requests a reload. Inspect unfamiliar packages first and check the reload result;
installation alone does not prove that a running DCC loaded the package.

<MarketplaceSearch />
