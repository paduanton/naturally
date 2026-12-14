import { inject, provideAppInitializer } from '@angular/core';
import { provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { loadRuntimeConfig, RUNTIME_CONFIG } from './core/runtime-config';
import { routes } from './app.routes';
import { ShellComponent } from './shell.component';
import { SessionStore } from './features/identity/application/session-store';
import { sessionExpiryInterceptor } from './features/identity/application/session-expiry.interceptor';

export async function startApplication(
  bootstrap: typeof bootstrapApplication = bootstrapApplication,
): Promise<void> {
  try {
    const config = await loadRuntimeConfig();
    await bootstrap(ShellComponent, {
      providers: [
        { provide: RUNTIME_CONFIG, useValue: config },
        provideHttpClient(
          withInterceptors([sessionExpiryInterceptor]),
          withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
        ),
        provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
        provideAppInitializer(() =>
          inject(SessionStore)
            .restore()
            .then(() => undefined),
        ),
      ],
    });
  } catch {
    const root = document.querySelector('nat-root');
    if (root) {
      const title = document.createElement('h1');
      title.textContent = 'Não foi possível iniciar o Naturally.';
      const text = document.createElement('p');
      text.textContent = 'Confira sua conexão e recarregue a página para tentar novamente.';
      root.replaceChildren(title, text);
      root.setAttribute('role', 'alert');
    }
  }
}
