import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, tap } from 'rxjs';
import { MediaApi } from '../../media/data-access/media-api';
import { MediaImage } from '../../media/domain/media';

@Component({
  selector: 'nat-recipe-thumbnail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (image(); as image) {
      <img
        [src]="api.asset(image.asset_id)"
        [alt]="image.alt || image.title || ''"
        [width]="image.width"
        [height]="image.height"
        (error)="unavailable()"
      />
    } @else {
      <div class="placeholder"><span aria-hidden="true">◡</span><small>Receita da comunidade</small></div>
    }`,
  styles: `
    :host {
      display: block;
      width: 100%;
      aspect-ratio: 16/10;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .placeholder {
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: var(--brand-tint);
    }
    span {
      font: 5rem/1 Georgia;
      color: var(--action);
    }
    small {
      color: var(--text-muted);
    }
  `,
})
export class RecipeThumbnailComponent {
  readonly recipe = input.required<number>();
  readonly api = inject(MediaApi);
  readonly image = signal<MediaImage | null>(null);
  constructor() {
    toObservable(this.recipe)
      .pipe(
        tap(() => this.image.set(null)),
        switchMap((id) => this.api.images('recipes', id).pipe(catchError(() => of([])))),
        takeUntilDestroyed(),
      )
      .subscribe((images) => this.image.set(images.find((image) => image.thumbnail) ?? images[0] ?? null));
  }
  unavailable(): void {
    this.image.set(null);
  }
}
