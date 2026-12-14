import { computed, effect, inject, untracked } from '@angular/core';
import { SessionStore } from './session-store';

/** A new scope invalidates requests started by the previous account, even if it signs in again. */
export function privateAccountScope(reset: () => void, load: () => Promise<void>) {
  const session = inject(SessionStore);
  const accountId = computed(() => session.account()?.id);
  const scope = computed(() => ({ id: accountId() }));
  effect(() => {
    const owner = scope();
    untracked(() => {
      reset();
      if (owner.id !== undefined) void load();
    });
  });
  return scope;
}
