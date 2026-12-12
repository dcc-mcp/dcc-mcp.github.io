<p align="center">
  <a href="https://dcc-mcp.github.io/"><img src="docs/public/brand/dcc-mcp-logo.png" alt="DCC-MCP" width="252" align="middle"></a>
  <a href="https://github.com/dcc-mcp/dcc-buddy"><img src="docs/public/brand/voxy/keyframe.webp" alt="Agent Buddy — Voxy Classic and Fold balance a keyframe on an animation curve" width="408" align="middle"></a>
</p>

# DCC-MCP website

Official website and unified documentation portal for the [DCC-MCP ecosystem](https://github.com/dcc-mcp).

The portal owns shared onboarding, agent workflows in nine languages, development routes, the ecosystem directory, and an Admin-aligned live Marketplace with source-pinned showcase media. Detailed host installation and API reference remain with their owning repositories.

The [brand asset guide](docs/public/brand/README.md) records the Voxy artwork and [theme tokens](docs/.vitepress/theme/studio.css) used by the VitePress site.

## Local development

```bash
npm install
npm run docs:dev
```

Production builds use `npm run docs:build` and deploy to [dcc-mcp.github.io](https://dcc-mcp.github.io/).

## Showcase collection

The [official Showcase](https://dcc-mcp.github.io/showcase/) is published by [dcc-mcp/showcase](https://github.com/dcc-mcp/showcase). This portal links to the collection; adapter overviews remain at [/examples](https://dcc-mcp.github.io/examples), with media under `/showcase-media/` to avoid the project Pages mount.
