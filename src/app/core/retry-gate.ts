import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { ApiProblem } from './api-problem';

/** A server rate limit gates user resubmission; it never schedules an HTTP replay. */
@Injectable()
export class RetryGate {
  readonly blocked = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }
  accept(problem: ApiProblem): void {
    if (problem.status !== 429) return;
    clearTimeout(this.timer);
    this.blocked.set(true);
    // Recheck on a later explicit submission; do not auto-retry writes.
    this.timer = setTimeout(() => this.blocked.set(false), (problem.retryAfterSeconds ?? 60) * 1000);
  }
}
