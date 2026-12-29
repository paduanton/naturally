import { defineConfig, devices } from '@playwright/test';
import isolated from './playwright.bff.config';
import versioned from './playwright.identity.config';

// Opt in only on the isolated versioned Identity runtime.
export default defineConfig({
  ...isolated,
  webServer: versioned.webServer,
  // The disposable PHP stack can take more than 25 s on the first registration.
  expect: { timeout: 90000 },
  use: { ...isolated.use, actionTimeout: 90000 },
  timeout: 240000,
  testDir: './tests/bff-email',
  testMatch: '**/verification.spec.ts',
  grep: /confirmação explícita/,
  outputDir: 'test-results/identity-email',
  reporter: 'list',
  projects: [{ name: 'chromium-identity-email', use: { ...devices['Desktop Chrome'] } }],
});
