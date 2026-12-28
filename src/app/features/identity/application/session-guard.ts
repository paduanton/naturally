import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from './session-store';
export const sessionGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const store = inject(SessionStore);
  // The initializer already awaited /me for the initial URL, including failures.
  const session =
    router.navigated || store.state().status === 'initializing' ? await store.restore() : store.state();
  return (
    session.status === 'authenticated' ||
    router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } })
  );
};
