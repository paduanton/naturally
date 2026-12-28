import { DestroyRef, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { OAuthPurpose, PendingRegistration, Provider } from '../domain/identity-contracts';
import { SessionStore } from './session-store';
import { SessionEvents } from './session-events';
import { OAuthFailure } from '../domain/oauth-failure';

export const SOCIAL_WINDOW = new InjectionToken<Window>('SocialWindow', {
  providedIn: 'root',
  factory: () => window,
});
const destinations: Record<Provider, readonly string[]> = {
  google: ['accounts.google.com'],
  facebook: ['www.facebook.com', 'facebook.com'],
  x: ['x.com', 'twitter.com'],
};
export function validateAuthorizationUrl(value: string, provider: Provider): URL {
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    !destinations[provider].includes(url.hostname)
  )
    throw new Error('O destino de autenticação não é permitido.');
  return url;
}
export type SocialResult =
  { status: 'authenticated' | 'confirmed' } | { status: 'registration'; pending: PendingRegistration };
@Injectable({ providedIn: 'root' })
export class SocialAuthService {
  private readonly api = inject(IdentityAccountApi);
  private readonly session = inject(SessionStore);
  private readonly events = inject(SessionEvents);
  private readonly browser = inject(SOCIAL_WINDOW);
  readonly busy = signal(false);
  private readonly fallback = signal<{ provider: Provider; purpose: OAuthPurpose; ownerId?: number } | null>(
    null,
  );
  fallbackAvailable(purpose: OAuthPurpose = 'login'): boolean {
    const attempt = this.fallback();
    return attempt?.purpose === purpose && attempt.ownerId === this.session.account()?.id;
  }
  private cancelPending: (() => void) | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancelPending?.());
  }

  /** Must be invoked directly from a user gesture, before any await. */
  start(provider: Provider, purpose: OAuthPurpose = 'login'): Promise<SocialResult> {
    if (this.busy()) return Promise.reject(new Error('Uma autenticação já está em andamento.'));
    const forAccount = purpose === 'confirm' || purpose === 'link';
    const ownerId = forAccount ? this.session.account()?.id : undefined;
    const attempt = { provider, purpose, ownerId: this.session.account()?.id };
    this.fallback.set(null);
    const popup = this.browser.open(
      'about:blank',
      `naturally-social-${crypto.randomUUID()}`,
      'popup,width=520,height=720',
    );
    if (!popup) {
      this.fallback.set(attempt);
      return Promise.reject(new Error('O navegador bloqueou a janela. Você pode continuar nesta aba.'));
    }
    this.busy.set(true);
    return new Promise<SocialResult>((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        this.browser.removeEventListener('message', onMessage);
        clearInterval(poll);
        clearTimeout(timeout);
        this.cancelPending = null;
      };
      const fail = (error: unknown) => {
        if (settled) return;
        settled = true;
        cleanup();
        this.busy.set(false);
        popup.close();
        if (!(error instanceof OAuthFailure)) this.fallback.set(attempt);
        reject(error);
      };
      const complete = async () => {
        if (settled) return;
        settled = true;
        cleanup();
        try {
          const state = forAccount ? await this.session.restore() : await this.session.refresh();
          if (state.status === 'unavailable') throw new Error('Não foi possível consultar a sessão.');
          if (forAccount && (state.status !== 'authenticated' || ownerId !== state.account.id))
            throw new Error('A conta mudou durante a autorização.');
          let result: SocialResult;
          if (state.status === 'authenticated')
            result = { status: forAccount ? 'confirmed' : 'authenticated' };
          else result = { status: 'registration', pending: await this.api.pending() };
          popup.postMessage({ type: 'naturally:oauth:ack' }, this.browser.location.origin);
          popup.close();
          this.events.publish();
          resolve(result);
        } catch (error) {
          popup.close();
          reject(error);
        } finally {
          this.busy.set(false);
        }
      };
      const onMessage = (event: MessageEvent<unknown>) => {
        if (
          event.origin !== this.browser.location.origin ||
          event.source !== popup ||
          !event.data ||
          typeof event.data !== 'object' ||
          !('type' in event.data) ||
          event.data.type !== 'naturally:oauth:complete'
        )
          return;
        if ('failure' in event.data) {
          fail(new OAuthFailure(event.data.failure));
          return;
        }
        void complete();
      };
      this.browser.addEventListener('message', onMessage);
      const poll = setInterval(() => {
        if (popup.closed) fail(new Error('A janela foi fechada. Confira sua conta ou tente novamente.'));
      }, 500);
      const timeout = setTimeout(
        () => fail(new Error('A autenticação não foi concluída. Tente novamente.')),
        120000,
      );
      this.cancelPending = () => fail(new Error('Autenticação cancelada.'));
      void this.api
        .authorization(provider, purpose)
        .then((url) => {
          if (!settled) popup.location.replace(validateAuthorizationUrl(url, provider).toString());
        })
        .catch(fail);
    });
  }

  async continueInThisTab(purpose: OAuthPurpose = 'login'): Promise<void> {
    const attempt = this.fallback();
    if (!attempt || !this.fallbackAvailable(purpose) || this.busy()) return;
    this.busy.set(true);
    try {
      const url = await this.api.authorization(attempt.provider, purpose);
      if (!this.fallbackAvailable(purpose)) throw new Error('A conta mudou durante a autorização.');
      this.browser.location.assign(validateAuthorizationUrl(url, attempt.provider).toString());
      this.fallback.set(null);
    } finally {
      this.busy.set(false);
    }
  }
}

/** Completion is a notification only. The opener always queries the BFF again. */
export function notifyOpener(browser: Window, failure: OAuthFailure | null = null): () => void {
  if (!browser.opener) return () => undefined;
  const onAck = (event: MessageEvent<unknown>) => {
    if (
      event.origin === browser.location.origin &&
      event.source === browser.opener &&
      event.data &&
      typeof event.data === 'object' &&
      'type' in event.data &&
      event.data.type === 'naturally:oauth:ack'
    )
      browser.close();
  };
  browser.addEventListener('message', onAck);
  browser.opener.postMessage(
    { type: 'naturally:oauth:complete', ...(failure ? { failure: failure.code } : {}) },
    browser.location.origin,
  );
  return () => browser.removeEventListener('message', onAck);
}
