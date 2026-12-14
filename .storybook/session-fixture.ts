import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import type { SessionState } from '../src/app/features/identity/application/session-store';
export const account = {
  id: 1,
  name: 'Ana da cozinha',
  username: 'anacozinha',
  email: 'ana@example.test',
  email_verified: false,
  birthday: null,
};
export function sessionFixture(initial: SessionState = { status: 'guest' }) {
  const state = signal(initial);
  return {
    state,
    account: () => (state().status === 'authenticated' ? account : null),
    restore: async () => state(),
    login: async () => {
      throw new HttpErrorResponse({ status: 422 });
    },
    register: async () => {
      throw new HttpErrorResponse({ status: 422 });
    },
    logout: async () => {
      state.set({ status: 'guest' });
    },
  };
}
