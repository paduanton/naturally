import { defineConfig, devices } from '@playwright/test';
import isolated from './playwright.bff.config';

export default defineConfig({
  ...isolated,
  testDir: './tests/bff-social',
  testMatch: '**/social.spec.ts',
  grep: /./,
  outputDir: 'test-results/bff-social',
  reporter: 'list',
  projects: [{ name: 'chromium-bff-social-simulated', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm start -- --no-hmr --no-live-reload --proxy-config tests/bff-social/proxy.cjs',
    url: 'http://localhost:4200',
    reuseExistingServer: false,
    timeout: 120000,
  },
});
