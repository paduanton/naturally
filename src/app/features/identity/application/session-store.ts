import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IdentityApi } from '../data-access/identity-api';
import { Account, Registration } from '../domain/account';
import { SessionEvents } from './session-events';

export type SessionState =
  { status: 'initializing' | 'guest' | 'unavailable' } | { status: 'authenticated'; account: Account };
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly api = inject(IdentityApi);
  private readonly events = inject(SessionEvents);
  private readonly current = signal<SessionState>({ status: 'initializing' });
  readonly state = this.current.asReadonly();
  readonly account = computed(() => {
    const state = this.state();
    return state.status === 'authenticated' ? state.account : null;
  });
  private generation = 0;
  private pending: Promise<SessionState> | undefined;
  constructor() {
    this.events.changes.pipe(takeUntilDestroyed()).subscribe(() => {
      this.invalidate();
      void this.restore();
    });
  }
  restore(): Promise<SessionState> {
    if (this.pending) return this.pending;
    const generation = this.generation;
    const operation = this.api
      .me()
      .then<SessionState, SessionState>(
        (account) => ({ status: 'authenticated', account }),
        (error: unknown) => ({
          status: error instanceof HttpErrorResponse && error.status === 401 ? 'guest' : 'unavailable',
        }),
      )
      .then((state) => {
        if (generation === this.generation) this.current.set(state);
        return this.current();
      })
      .finally(() => {
        if (this.pending === operation) this.pending = undefined;
      });
    this.pending = operation;
    return operation;
  }
  async login(login: string, password: string): Promise<SessionState> {
    await this.api.csrf();
    await this.api.login(login, password);
    return this.afterAuthentication();
  }
  refresh({ notifyTabs = false } = {}): Promise<SessionState> {
    this.invalidate();
    // Only a confirmed mutation should cause other tabs to re-read their session.
    if (notifyTabs) this.events.publish();
    return this.restore();
  }
  async register(input: Registration): Promise<SessionState> {
    await this.api.csrf();
    await this.api.register(input);
    return this.afterAuthentication();
  }
  async logout(): Promise<void> {
    try {
      await this.api.logout();
    } catch (error) {
      if (!(error instanceof HttpErrorResponse && error.status === 401)) throw error;
    }
    this.invalidate();
    this.current.set({ status: 'guest' });
    this.events.publish();
  }
  private async afterAuthentication(): Promise<SessionState> {
    this.invalidate();
    const state = await this.restore();
    this.events.publish();
    return state;
  }
  private invalidate(): void {
    this.generation++;
    this.pending = undefined;
    this.current.set({ status: 'initializing' });
  }
}
