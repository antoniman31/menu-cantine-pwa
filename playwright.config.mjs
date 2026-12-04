import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  retries: process.env.CI ? 1 : 0,   // une relance au plus, puis on cherche la cause
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    browserName: 'chromium',
    viewport: { width: 384, height: 832 },
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    serviceWorkers: 'block',          // sinon le service worker contourne la fausse API
    trace: 'off',
    // En local, le Chromium déjà installé peut être utilisé via PW_CHROMIUM.
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:4173/', reuseExistingServer: !process.env.CI },
});
