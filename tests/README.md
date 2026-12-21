# Gallery chaos pilot

Run npm ci, then npx playwright install chromium, npm run docs:build, and
npm run showcase:chaos. Set GALLERY_CHAOS_SEED to replay the viewport order
(default: 42). CHROME_BIN can point to an existing Chromium-compatible browser;
GALLERY_CHAOS_DEV=1 can run against the local VitePress development server.

The Desktop chaos explorer supplies the seeded generator. Playwright runs the
browser assertions against a dedicated loopback preview and aborts the selected
local thumbnail request; it never changes production or writes to the system
clipboard. The overlap negative control inserts a fixture-only covering element,
checks that hit testing detects it, removes it, and verifies recovery. CI
supports the optional Gallery chaos input on the manual Pages workflow and
keeps failed traces for three days.
