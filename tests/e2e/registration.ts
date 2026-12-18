import { setTimeout as delay } from 'node:timers/promises';
import { expect, test, type Page } from './operations';

// BrowserAuthServiceProvider: identity-registration allows five registrations
// per minute per IP. Both local BFF projects run serially on a dedicated stack.
const completed: number[] = [];
export async function submitRegistration(page: Page) {
  const button = page.getByRole('button', { name: 'Criar conta', exact: true });
  if (!['chromium-bff-local', 'chromium-identity-local'].includes(test.info().project.name)) {
    return button.click();
  }
  if (completed.length === 5) {
    const remaining = completed[0] + 61_000 - performance.now();
    if (remaining > 0) await delay(remaining);
    completed.shift();
  }
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/auth/register',
    ),
    button.click(),
  ]);
  completed.push(performance.now());
  expect(response.status(), 'Cadastro no BFF isolado').toBe(201);
}
