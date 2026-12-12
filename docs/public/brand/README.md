# Brand assets

## Voxy and the DCC-MCP family

The homepage and repository README link to [Agent Buddy](https://github.com/dcc-mcp/dcc-buddy) through Voxy. The navigation and footer keep the official Core Admin logos. The family master remains unchanged.

These files come from the DCC-MCP artwork repository, Studio `0.2.0-rc.1` (2026-12-12). All images are byte-for-byte copies of the supplied web assets.

| Site file | Artwork source | Use |
| --- | --- | --- |
| `voxy/keyframe.webp` | `studio/art/hero.webp` | Classic and Fold adjusting a keyframe. This 1672 × 941 illustration (125,278 bytes) replaces the autoplay GIF on the homepage. |
| `voxy/{look,work,happy,warn}.svg` | `studio/pets/classic/` | Search, loading, successful copy and failure feedback. Text conveys each state independently. |
| `workflows/<host>.svg` | `studio/ui/workflows/<host>-light.svg` | Original workflow symbols for eight hosts. CSS masks use the active theme color alongside the application name. Other hosts use initials. |

[Studio tokens](../../.vitepress/theme/studio.css) mirror `studio/ui/tokens.css` from `studio/system.json`, with `:root.dark` added to the dark selector for VitePress. The [theme stylesheet](../../.vitepress/theme/styles.css) maps these values to VitePress and the site components.

## Existing artwork

- `agent-crew/` contains the five original AI-assisted role characters adapted from the Monica Agent Team sharing project. The [source record](agent-crew/README.md) includes geometry definitions, unmodified PNG/GIF derivatives and MIT notices. These illustrate creative workflow roles; they do not display live Agent status or replace the official DCC-MCP logo.

- `dcc-mcp-logo.png` is an exact copy of the authoritative lockup used by the DCC-MCP-Core README. The social card and repository README reuse it without redrawing the mark.
- `dcc-mcp-hero-atmosphere-source.png` is the original supporting background generated with OpenAI ImageGen on 2026-07-29. It intentionally contains no logo, text, third-party marks, or product UI.
- `dcc-mcp-hero-atmosphere.webp` is the optimized web derivative of the original atmosphere.
- `dcc-mcp-logo-dark-source.png` is the original ImageGen dark-mode lockup created from the official logo on 2026-07-29 after explicit approval to optimize the website palette. The source logo remains unchanged.
- `dcc-mcp-logo-dark-transparent.webp` removes only the generated near-black canvas so the optimized lockup can sit cleanly in the site header and homepage hero.
- `dcc-mcp-logo-admin-light.png` and `dcc-mcp-logo-admin-dark.png` are exact copies of the official light/dark lockups used by the DCC-MCP Core Admin UI. The website navigation reuses them so both products share one theme-aware brand treatment.
- `social-card.png` is a deterministic composition of the authoritative logo and generated atmosphere for link previews.
- `dcc-mcp-wwise.svg` and `dcc-mcp-wwise-dark.svg` are deterministic light and dark Wwise lockups generated with the `dcc-brand-lockup` contract. Product identity is carried by the audio waveform motif and the `WWISE` footer label without placing a product badge over the shared mark.

The generated atmosphere uses the DCC-MCP navy, blue, cyan, and teal palette to suggest one shared gateway connecting creative tools. It is decorative only; product identity and written information remain in HTML and the authoritative logo asset.

- `dcc-mcp-workflow-20260914-v3/` preserves the five unchanged ImageGen interface-reconstruction sources used by the bilingual 30-second and 50-second workflow films. Its [source record](dcc-mcp-workflow-20260914-v3/README.md) documents the film/poster derivatives, exact prompts, Blender Documentation Team attribution and CC BY-SA 4.0 terms. These are operation illustrations, not live captures.

## Portal homepage, 2026-10-24

`portal-20261024-source.png` is the unchanged original from the built-in ImageGen tool, generated for this isolated redesign. `portal-20261024-1660.webp` (221,464 bytes) and `portal-20261024-960.webp` (93,894 bytes) are responsive WebP derivatives (quality 83). Source dimensions are 1660 × 948. No untracked artwork from the old working tree was copied. This is decorative AI-generated brand artwork, not a DCC simulation or execution record.

Final generation prompt: Create one original cinematic hero artwork, 1792 by 1024 landscape, for the DCC-MCP creative software website. A monumental physically credible mechanical interstellar gateway in a shadowy industrial hangar. Single armored ring occupying the RIGHT half, at x=74% and y=48%, with layered cold steel-blue machined metal and concentrated warm amber plasma energy spiraling inward. Reflective floor, rich depth, controlled cinematic contrast. LEFT 48% quiet dark navy negative space safe for a large white headline. Enough top and bottom space for mobile cropping. Extremely polished 3D concept art, monumental silhouette, precision detail, restrained particles. No people, no text, no logos, no watermark, no interface. Decorative AI-generated brand artwork, not evidence of real software execution.

The initial request with a local reference failed with an `AbsolutePathBuf` serialization error and created no output. The successful new-art request used the text above with no attached image.

## Minimal homepage production concepts, 2026-11-17

The light/dark homepage uses three original built-in ImageGen concepts. Both languages label these as generated production concepts, not software captures or verified adapter outputs. Canonical production cases still come from the unchanged, immutable Showcase collection.

| Preserved generated source | Full-composition web derivative | Owning workflow |
| --- | --- | --- |
| `game-world-v3-source.png` | `../showcase-media/game-world-v3.webp` | [Blender](https://github.com/dcc-mcp/dcc-mcp-blender) |
| `film-vfx-v3-source.png` | `../showcase-media/film-vfx-v3.webp` | [Houdini](https://github.com/dcc-mcp/dcc-mcp-houdini) |
| `character-lookdev-v3-source.png` | `../showcase-media/character-lookdev-v3.webp` | [Maya](https://github.com/dcc-mcp/dcc-mcp-maya) |

All original PNGs and derivatives are 1672 × 941 pixels. WebP quality is 82 for the game environment and 88 for the effects and character images (447,034 / 353,384 / 199,956 bytes). Exact generation prompts and repository links are retained in `game-film-v3-prompts.json`. Repository ownership identifies the relevant workflow, rather than claiming that an adapter produced the illustration. Earlier tracked sources and artwork remain preserved.
