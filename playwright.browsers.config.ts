import { defineConfig, devices } from '@playwright/test';
import mock from './playwright.config';

// Keep synthetic writes on the mock. Native Chromium has its own complete suite.
export default defineConfig({
  ...mock,
  workers: 2,
  timeout: 60000,
  expect: { timeout: 12000 },
  reporter: 'list',
  testMatch: [
    '**/verification.spec.ts',
    '**/content.spec.ts',
    '**/accessibility.spec.ts',
    '**/identity-social.spec.ts',
    '**/account-return.spec.ts',
    '**/account-community.spec.ts',
    '**/session-recovery.spec.ts',
  ],
  projects: [
    { name: 'firefox-mock', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit-mock', use: { ...devices['Desktop Safari'] } },
  ],
  outputDir: 'test-results/browsers',
});
