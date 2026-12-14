import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MediaApi } from '../data-access/media-api';
import { imageContent, ImageTarget, MediaImage } from '../domain/media';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { toApiProblem } from '../../../core/api-problem';
@Component({
  selector: 'nat-image-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ButtonDirective, NoticeComponent],
  template: `<section aria-label="Imagens">
    <div class="images">
      @for (image of images(); track image.id) {
        <figure>
          <img
            [src]="api.asset(image.asset_id)"
            [alt]="image.alt || image.title || 'Imagem compartilhada'"
            [width]="image.width"
            [height]="image.height"
            [attr.loading]="$first ? 'eager' : 'lazy'"
            (error)="unavailable(image.id)"
          />
          @if (editable()) {
            <figcaption>
              {{ image.thumbnail ? 'Capa' : 'Imagem'
              }}<button type="button" (click)="cover(image)" [disabled]="busy() || image.thumbnail">
                Usar como capa</button
              ><button type="button" (click)="remove(image.id)" [disabled]="busy()">Remover imagem</button>
            </figcaption>
          }
        </figure>
      }
    </div>
    @if (!images().length && !busy()) {
      <p class="empty">Ainda não há imagens nesta publicação.</p>
    }
    @if (editable()) {
      <form (ngSubmit)="upload()">
        <label
          >Adicionar imagem<input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            (change)="select($event)"
            [disabled]="busy()" /></label
        ><label
          >Descrição da imagem<input
            [(ngModel)]="alt"
            name="alt"
            maxlength="255"
            placeholder="Descreva o que aparece para quem não vê a imagem" /></label
        ><small>JPEG, PNG ou WebP · até 4 MiB e 4096 pixels por lado.</small
        ><button natButton type="submit" [disabled]="busy() || !file">
          {{ busy() ? 'Salvando…' : 'Enviar imagem' }}
        </button>
      </form>
    }
    @if (message()) {
      <nat-notice [message]="message()" />
    }
  </section>`,
  styles: `
    .images {
      display: flex;
      gap: 1rem;
      overflow: auto;
      scroll-snap-type: x mandatory;
    }
    .images figure {
      margin: 0;
      min-width: min(80%, 400px);
      scroll-snap-align: start;
    }
    .images img {
      display: block;
      max-width: 100%;
      height: 260px;
      object-fit: cover;
      border-radius: 1rem;
    }
    figcaption {
      display: flex;
      gap: 0.75rem;
      align-items: center;
      flex-wrap: wrap;
      font-size: 0.8rem;
    }
    figcaption button {
      min-height: 44px;
    }
    form {
      max-width: 500px;
      padding: 1rem;
      background: var(--brand-tint);
      border-radius: 1rem;
    }
    label {
      display: grid;
      gap: 0.4rem;
    }
    .empty {
      color: var(--text-muted);
      padding: 1rem 0;
    }
  `,
})
export class ImageGalleryComponent {
  readonly api = inject(MediaApi);
  readonly kind = input<ImageTarget>('recipes');
  readonly target = input.required<number>();
  readonly editable = input(false);
  readonly images = signal<MediaImage[]>([]);
  readonly busy = signal(false);
  readonly message = signal('');
  file: File | null = null;
  alt = '';
  private generation = 0;
  private destroyed = false;
  constructor() {
    effect(() => {
      const kind = this.kind(),
        target = this.target();
      void this.load(kind, target);
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.generation++;
    });
  }
  private async load(kind = this.kind(), target = this.target()) {
    const generation = ++this.generation;
    try {
      const images = await firstValueFrom(this.api.images(kind, target));
      if (!this.destroyed && generation === this.generation) this.images.set(images);
    } catch (error) {
      if (!this.destroyed && generation === this.generation) this.message.set(toApiProblem(error).message);
    }
  }
  select(event: Event): void {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.message.set('');
  }
  unavailable(id: number): void {
    this.images.update((images) => images.filter((image) => image.id !== id));
    this.message.set('Uma imagem não está disponível.');
  }
  async upload(): Promise<void> {
    if (!this.file || this.busy()) return;
    const file = this.file;
    await this.run(async () => {
      const content = await imageContent(file);
      await this.api.upload(this.kind(), this.target(), content, {
        thumbnail: this.images().length === 0,
        title: null,
        alt: this.alt.trim() || null,
      });
      this.file = null;
      this.alt = '';
    });
  }
  cover(image: MediaImage) {
    return this.run(() =>
      this.api.update(this.kind(), this.target(), image.id, {
        thumbnail: true,
        title: image.title,
        alt: image.alt,
      }),
    );
  }
  remove(id: number) {
    return this.run(() => this.api.remove(this.kind(), this.target(), id));
  }
  private async run(action: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.message.set('');
    try {
      await action();
      await this.load();
    } catch (error) {
      this.message.set(
        error instanceof Error && !(error as { status?: number }).status
          ? error.message
          : toApiProblem(error).message,
      );
    } finally {
      this.busy.set(false);
    }
  }
}
