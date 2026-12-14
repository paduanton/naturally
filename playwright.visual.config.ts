import { defineConfig } from '@playwright/test';
import mock from './playwright.config';

export default defineConfig(mock, {
  testDir: './tests/visual',
  workers: 1,
  reporter: 'list',
  outputDir: 'test-results/visual',
  snapshotPathTemplate: '{testDir}/baselines/{platform}/{arg}{ext}',
  expect: {
    toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.001 },
  },
});
