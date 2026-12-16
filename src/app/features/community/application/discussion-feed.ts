import { signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { toApiProblem } from '../../../core/api-problem';

interface DiscussionPage<T> {
  data: T[];
  page: number;
  more: boolean;
}

/** Each section owns its cursor. Only a successful read advances pagination. */
export class DiscussionFeed<T extends { id: number }> {
  readonly items = signal<T[]>([]);
  readonly more = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  private request?: Subscription;
  private nextPage = 1;

  constructor(private readonly read: (page: number) => Observable<DiscussionPage<T>>) {}

  restart(): void {
    this.cancel();
    this.nextPage = 1;
    this.items.set([]);
    this.more.set(false);
    this.load();
  }
  cancel(): void {
    this.request?.unsubscribe();
  }
  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.request = this.read(this.nextPage).subscribe({
      next: ({ data, page, more }) => {
        this.items.update((previous) =>
          Array.from(new Map([...previous, ...data].map((item) => [item.id, item])).values()),
        );
        this.nextPage = page + 1;
        this.more.set(more);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(toApiProblem(error).message);
      },
    });
  }
}
