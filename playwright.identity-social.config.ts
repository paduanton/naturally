import { defineConfig, devices } from '@playwright/test';
import social from './playwright.social.config';

export default defineConfig({
  ...social,
  outputDir: 'test-results/identity-social',
  projects: [{ name: 'chromium-identity-social-simulated', use: { ...devices['Desktop Chrome'] } }],
});
