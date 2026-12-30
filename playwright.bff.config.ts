import { defineConfig, devices } from '@playwright/test';

// Only the isolated local candidate. Never run mutation journeys against a published API.
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: [
    '**/session.spec.ts',
    '**/session-recovery.spec.ts',
    '**/content.spec.ts',
    '**/bff.spec.ts',
    '**/account-return.spec.ts',
  ],
  grep: /cadastro, recarga|sessão interrompida|descoberta pública|publicação recupera|receita própria|BFF isolado|criação com resposta perdida|retoma um destino privado após cadastro/,
  workers: 1,
  retries: 0,
  timeout: 120000,
  // Fail fast on missing controls without shortening the wait for queued work.
  use: { baseURL: 'http://localhost:4200', trace: 'off', actionTimeout: 25000 },
  expect: { timeout: 25000 },
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/bff', open: 'never' }]],
  outputDir: 'test-results/bff',
  projects: [{ name: 'chromium-bff-local', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm start -- --no-hmr --no-live-reload',
    url: 'http://localhost:4200',
    reuseExistingServer: false,
    timeout: 120000,
  },
});
