import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { expect, test, type Page } from './operations';

// BrowserAuthServiceProvider shares five registrations/minute/IP across both
// endpoints. The suites run serially in separate processes on each local stack.
const windowMs = 61_000;
function recentRegistrations(file: string): number[] {
  const now = Date.now();
  const entries: number[] = JSON.parse(readFileSync(file, 'utf8'));
  return entries.filter((time) => Number.isSafeInteger(time) && time <= now && time > now - windowMs);
}

export async function submitRegistration(page: Page, method: 'local' | 'social' = 'local') {
  const social = method === 'social';
  const button = page.getByRole('button', {
    name: social ? 'Criar minha conta' : 'Criar conta',
    exact: true,
  });
  const project = test.info().project.name;
  if (project.endsWith('-mock')) return button.click();
  const stack = project.startsWith('chromium-identity-') ? 'identity' : 'bff';
  const file = '.cache/registrations-' + stack + '.json';
  mkdirSync('.cache', { recursive: true });
  const completed = existsSync(file) ? recentRegistrations(file) : [];
  if (completed.length >= 5) {
    await delay(completed[completed.length - 5] + windowMs - Date.now());
  }
  const endpoint = social ? '/api/v1/auth/social/registration' : '/api/v1/auth/register';
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === endpoint),
    button.click(),
  ]);
  writeFileSync(file, JSON.stringify([...completed.slice(-4), Date.now()]));
  expect(response.status(), 'Cadastro no BFF isolado').toBe(201);
}
