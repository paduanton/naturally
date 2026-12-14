import { DestroyRef, inject, Injectable } from '@angular/core';
import { Subject } from 'rxjs';
@Injectable({ providedIn: 'root' })
export class SessionEvents {
  readonly changes = new Subject<void>();
  private readonly channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('naturally-session');
  constructor() {
    if (this.channel)
      this.channel.onmessage = (event: MessageEvent<unknown>) => {
        if (event.data === 'changed') this.changes.next();
      };
    inject(DestroyRef).onDestroy(() => {
      this.channel?.close();
      this.changes.complete();
    });
  }
  publish(): void {
    this.channel?.postMessage('changed');
  }
}
