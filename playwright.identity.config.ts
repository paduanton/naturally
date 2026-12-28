import { defineConfig, devices } from '@playwright/test';
import isolated from './playwright.bff.config';

// The versioned BFF currently exposes Identity only. Keep its evidence separate.
export default defineConfig({
  ...isolated,
  testMatch: ['**/session.spec.ts', '**/session-recovery.spec.ts', '**/bff.spec.ts'],
  grep: /cadastro, recarga|sessão interrompida|BFF isolado · Identity ·/,
  outputDir: 'test-results/identity',
  reporter: 'list',
  projects: [{ name: 'chromium-identity-local', use: { ...devices['Desktop Chrome'] } }],
});
