import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:' + (process.env.GALLERY_CHAOS_PORT ?? '4178');
export default defineConfig({
  testDir: '.',
  testMatch: 'gallery-chaos.spec.mjs',
  workers: 1,
  use: {
    baseURL: origin,
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {},
  },
  webServer: {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    command: process.env.GALLERY_CHAOS_DEV === '1'
      ? 'node node_modules/vitepress/bin/vitepress.js dev docs --host 127.0.0.1 --port ' + new URL(origin).port + ' --strictPort'
      : 'node node_modules/vitepress/bin/vitepress.js preview docs --host 127.0.0.1 --port ' + new URL(origin).port + ' --strictPort',
    url: origin,
    reuseExistingServer: false,
  },
});
