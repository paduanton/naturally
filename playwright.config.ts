import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  outputDir: 'test-results/mock',
  testIgnore: ['**/bff.spec.ts'],
  fullyParallel: false,
  workers: 2,
  timeout: 60000,
  expect: { timeout: 12000 },
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:4200', trace: 'off' },
  projects: [{ name: 'chromium-mock', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev:mock -- --e2e',
    url: 'http://localhost:4200',
    reuseExistingServer: false,
    timeout: 120000,
  },
});
