import { defineConfig, devices } from '@playwright/test';
import isolated from './playwright.bff.config';

// The opt-in email candidate has its own contract and database.
export default defineConfig({
  ...isolated,
  // The disposable PHP stack can take more than 25 s on the first registration.
  expect: { timeout: 90000 },
  use: { ...isolated.use, actionTimeout: 90000 },
  timeout: 240000,
  testDir: './tests/bff-email',
  testMatch: '**/verification.spec.ts',
  grep: /confirmação explícita/,
  outputDir: 'test-results/email-preview',
  reporter: 'list',
  projects: [{ name: 'chromium-email-preview', use: { ...devices['Desktop Chrome'] } }],
});
