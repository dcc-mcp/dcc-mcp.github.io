---
title: Use DCC-MCP from an agent
description: Install the DCC-MCP Skill, discover typed tools with the CLI, and diagnose failed calls.
pageClass: route-page
---

# Install once, then describe the task

The public [`dcc-mcp` Skill](https://github.com/dcc-mcp/dcc-mcp-agent-plugins/tree/main/plugins/dcc-mcp/skills/dcc-mcp) contains the operating procedure. The standalone [`dccmcp` CLI](https://github.com/dcc-mcp/dcc-mcp-cli#install) handles Gateway status, tool discovery, typed calls, diagnostics, updates, and Marketplace installation. `dcc-mcp-cli` remains a compatibility entry point.

First-time setup also requires the CLI, Gateway, and target application's adapter.
Follow the [quick start](https://dcc-mcp.github.io/dcc-mcp-core/guide/getting-started), checking existing installations before adding missing components.

Run this from the workspace used by Codex, Claude Code, Gemini CLI, GitHub
Copilot, Cursor, Windsurf, OpenCode, Cline, Roo Code, Kiro CLI, Amp, or another
Agent Skills-compatible host:

```bash
npx --yes skills@1.5.23 add dcc-mcp/dcc-mcp-agent-plugins --skill dcc-mcp
```

Use `--global` for a user-level installation. Start a new agent session if the
host discovers Skills only at startup.

The homepage install section has the same command selector for Codex, Claude
Code, Cursor, Gemini CLI, GitHub Copilot, Windsurf, OpenCode, Cline, Roo Code,
Kiro, Amp, CodeBuddy, OpenHands, Continue, Replit, OpenClaw, and WorkBuddy.

The npm package is optional. Use it when a host or team workflow vendors Skills
through `node_modules`, for example in a package-managed or offline setup:

```bash
npm install @dcc-mcp/skills
```

## Native plugin marketplaces

Use a host-native marketplace when Codex or Claude Code provides one. These
commands install the same canonical `dcc-mcp` Skill from the
[`dcc-mcp-agent-plugins` repository](https://github.com/dcc-mcp/dcc-mcp-agent-plugins#install).

### Codex

```bash
codex plugin marketplace add dcc-mcp/dcc-mcp-agent-plugins
codex plugin add dcc-mcp@dcc-mcp
```

### Claude Code

```text
/plugin marketplace add dcc-mcp/dcc-mcp-agent-plugins
/plugin install dcc-mcp@dcc-mcp
```

Other native plugin and registry installation options remain documented in the
canonical repository.

## Cloud agents and DCC-MCP

See [Cloud agents and DCC-MCP](/cloud-agents) for documented platform interfaces,
a cloud software inventory, and versioned workflow evidence. A shell agent can
use the CLI and HTTP Gateway; each application, adapter, and workflow still
needs validation in the target environment. Keep DCC services on loopback, and
put TLS and authentication in front of the Gateway for cross-network access.
The plugin does not include the target DCC software or its licenses.

## Keep the Skill and CLI current

Use the updater that owns each installation. Agent Skills installed from GitHub
use the `skills` lock file:

```bash
# Update managed copies in this workspace.
npx --yes skills@1.5.23 update -p -y

# Update managed user-level copies.
npx --yes skills@1.5.23 update -g -y
```

Check the standalone CLI separately, then check, download and stage an update:

On Linux, standalone CLI 0.23.0 and 0.23.1 installations should first rerun
the official installer with their existing `--install-dir`; their updater can
remove executable permission.

```bash
dccmcp update check
dccmcp update
```

An ordinary command such as `dccmcp list` applies the staged update unless
`--no-update-maintenance` is set. Help, version, `update inspect`, and
`update discover` leave it pending. It does not replace or restart a running
`dcc-mcp-server` or DCC host.

OpenClaw and direct ClawHub installations use their own recorded source and
update commands. See [Keep installed Skills current](https://github.com/dcc-mcp/dcc-mcp-agent-plugins#keep-installed-skills-current).
Do not add `--force` to unattended updates; pinned or locally modified Skills
should stop for review.

## Use a short prompt

The Skill carries the procedure, so the prompt only needs the task and its
safety boundary:

```text
Use the dcc-mcp Skill to <describe the DCC task>. Ask before installing or changing system state, and finish with verification evidence.
```

## Install only the Skill you need

| Intent | Skill |
| --- | --- |
| Operate a live DCC, discover tools, or search extensions | `dcc-mcp` |
| Create or modernize a complete adapter/runtime | `dcc-mcp-creator` |
| Create or improve a DCC-specific Skill package | `dcc-mcp-skills-creator` |

Replace the `--skill` value in the universal command only when the task matches
one of the two developer routes.

## Search, describe, and call

```bash
# Confirm the gateway and connected hosts.
dccmcp health
dccmcp list

# Search narrowly, then follow the returned next_step.
dccmcp search --query "create sphere" --dcc-type maya

# Execute the returned tool slug with validated arguments.
dccmcp call <tool-slug> --json '{"radius": 2.0}'
```

Do not guess tool names or load every backend schema. Search first, then perform the `load` or `describe` step named in `next_step`.

## Use the request ID before retrying

Keep the `request_id` from a failed call. Use the CLI's built-in evidence path:

```bash
dccmcp doctor
dccmcp stats --status failure
```

Then discover `dcc_feedback__report` through the same search workflow. Review and redact the report before sharing it. Creating an external issue still requires user authorization.

## Reference

- [Getting started](https://dcc-mcp.github.io/dcc-mcp-core/guide/getting-started)
- [CLI reference](https://dcc-mcp.github.io/dcc-mcp-core/guide/cli-reference)
- [Agent reference](https://dcc-mcp.github.io/dcc-mcp-core/guide/agents-reference)
- [Gateway diagnostics](https://dcc-mcp.github.io/dcc-mcp-core/guide/gateway-diagnostics)
- [Marketplace](/marketplace)
- [Showcase prompts](/examples)
- [Common AI + DCC tasks](/use-cases)
- [Browse the ecosystem](/ecosystem)
