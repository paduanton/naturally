import { defineConfig, devices } from '@playwright/test';
import isolated from './playwright.bff.config';

// This revision exposes Identity and thirteen Recipes routes. Never mix in candidate results.
export default defineConfig({
  ...isolated,
  webServer: {
    command: 'npm run dev:versioned -- --no-hmr --no-live-reload',
    url: 'http://localhost:4200',
    reuseExistingServer: false,
    timeout: 120000,
  },
  testMatch: [
    '**/session.spec.ts',
    '**/session-recovery.spec.ts',
    '**/bff.spec.ts',
    '**/content.spec.ts',
    '**/account-return.spec.ts',
  ],
  grep: /cadastro, recarga|sessão interrompida|BFF isolado · Identity ·|BFF versionado · Receitas ·|criação com resposta perdida|publicação recupera falha parcial|retoma um destino privado após cadastro/,
  outputDir: 'test-results/identity',
  reporter: 'list',
  projects: [{ name: 'chromium-identity-local', use: { ...devices['Desktop Chrome'] } }],
});
