import { test, expect } from '@playwright/test';
import { createPrng } from './lib/desktop-chaos-explorer.mjs';

const gallery = '.showcase-gallery';
const card = (page, name) => page.locator(`${gallery} #${name}`);
const target = 'blender-designer-crate';
const thumb = '**/showcase-media/crate-render.png';
const seed = Number(process.env.GALLERY_CHAOS_SEED ?? 42);
const viewports = [
  { width: 375, height: 812 },
  { width: 768, height: 900 },
  { width: 1440, height: 900 },
];

async function buttonOwnsCenter(button) {
  await button.scrollIntoViewIfNeeded();
  return button.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return width > 0 && height > 0
      && element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });
}

test('Gallery remains usable under seeded viewport changes and a broken thumbnail', async ({ page }, info) => {
  info.annotations.push({ type: 'replay seed', description: String(seed) });
  const rng = createPrng(seed);
  const exceptions = [];
  page.on('pageerror', (error) => exceptions.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (text) => { window.__galleryCopied = text; },
    } });
  });
  await page.route(thumb, (route) => route.abort());
  // Cover every size, with the Desktop explorer's PRNG choosing the order.
  const remaining = [...viewports];
  while (remaining.length) {
    const [size] = remaining.splice(Math.floor(rng() * remaining.length), 1);
    await page.setViewportSize(size);
    const failed = page.waitForEvent('requestfailed', {
      predicate: (request) => new URL(request.url()).pathname.endsWith('/crate-render.png'),
    });
    await page.goto('/examples.html', { waitUntil: 'domcontentloaded' });
    const brokenCard = card(page, target);
    await brokenCard.scrollIntoViewIfNeeded();
    await failed;
    await expect(brokenCard.getByRole('heading')).toBeVisible();
    const nextCard = card(page, 'blender-lookdev');
    const button = nextCard.locator('button');
    expect(await buttonOwnsCenter(button), JSON.stringify(size)).toBe(true);
    const expectedText = await nextCard.locator('.showcase-prompt-copy p').innerText();
    await button.click();
    await expect.poll(() => page.evaluate(() => window.__galleryCopied)).toBe(expectedText);
    await expect(button).toHaveText('Copied');
  }
  expect(exceptions).toEqual([]);
});

test('center hit-test catches a component covering a Gallery control', async ({ page }) => {
  await page.setViewportSize(viewports[0]);
  await page.goto('/examples.html', { waitUntil: 'domcontentloaded' });
  const button = card(page, target).getByRole('button', { name: 'Copy prompt' });
  expect(await buttonOwnsCenter(button)).toBe(true);
  await button.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const overlay = document.createElement('div');
    overlay.id = 'test-overlap';
    Object.assign(overlay.style, {
      position: 'fixed', left: left + 'px', top: top + 'px',
      width: width + 'px', height: height + 'px', zIndex: '2147483647',
    });
    document.body.append(overlay);
  });
  expect(await buttonOwnsCenter(button)).toBe(false);
  await page.locator('#test-overlap').evaluate((overlay) => overlay.remove());
  expect(await buttonOwnsCenter(button)).toBe(true);
});
