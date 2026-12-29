import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  viewChild,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MediaApi } from '../data-access/media-api';
import { imageContent, ImageTarget, MediaImage, supportedImage } from '../domain/media';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { toApiProblem } from '../../../core/api-problem';
@Component({
  selector: 'nat-image-gallery',
  host: { '(keydown.arrowleft)': 'step(-1)', '(keydown.arrowright)': 'step(1)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ButtonDirective, NoticeComponent],
  template: `<section aria-label="Imagens">
    <div class="images">
      @for (image of images(); track image.id) {
        <figure>
          <button
            type="button"
            class="open"
            (click)="zoom(image, viewer)"
            [attr.aria-label]="'Ampliar imagem ' + image.position"
          >
            <img
              [src]="api.asset(image.asset_id)"
              [alt]="image.alt || image.title || 'Imagem compartilhada'"
              [width]="image.width"
              [height]="image.height"
              [attr.loading]="$first ? 'eager' : 'lazy'"
              (error)="unavailable(image.id)"
            />
          </button>
          @if (image.title) {
            <p class="caption">{{ image.title }}</p>
          }
          @if (editable()) {
            <figcaption>
              @if (deleting() === image.id) {
                <span role="status">Remover esta imagem definitivamente?</span>
                <button type="button" (click)="remove(image.id)" [disabled]="busy()">
                  Confirmar remoção
                </button>
                <button type="button" (click)="deleting.set(null)" [disabled]="busy()">Cancelar</button>
              } @else {
                @if (image.thumbnail) {
                  <strong>Capa</strong>
                } @else {
                  <button type="button" (click)="cover(image)" [disabled]="busy() || !!editing()">
                    Usar como capa
                  </button>
                }
                <button type="button" (click)="edit(image)" [disabled]="busy() || !!editing()">
                  Editar imagem
                </button>
                <button type="button" (click)="deleting.set(image.id)" [disabled]="busy() || !!editing()">
                  Remover imagem
                </button>
              }
            </figcaption>
          }
        </figure>
      }
    </div>
    <dialog #viewer aria-label="Imagem ampliada" (close)="expanded.set(null)">
      @if (expanded(); as image) {
        <img [src]="api.asset(image.asset_id)" [alt]="image.alt || image.title || 'Imagem compartilhada'" />
        @if (image.title) {
          <p>{{ image.title }}</p>
        }
        <div class="controls">
          @if (images().length > 1) {
            <button natButton tone="secondary" (click)="step(-1)" type="button">Anterior</button>
            <button natButton tone="secondary" (click)="step(1)" type="button">Próxima</button>
          }
          <button natButton (click)="viewer.close()" type="button">Fechar</button>
        </div>
      }
    </dialog>
    @if (loading()) {
      <p role="status" [class.cover-loading]="kind() === 'recipes' && !images().length">
        Carregando imagens…
      </p>
    } @else if (!images().length && !message()) {
      <p class="empty">Ainda não há imagens nesta publicação.</p>
    }
    @if (editable()) {
      <form (ngSubmit)="save()">
        @if (editing()) {
          <strong>Editar imagem</strong>
        } @else {
          <label
            >Adicionar imagem<input
              #fileInput
              type="file"
              accept="image/jpeg,image/png,image/webp"
              (change)="select($event)"
              [disabled]="busy() || loading()"
          /></label>
          <small>JPEG, PNG ou WebP · até 4 MiB, 4096 pixels por lado e 8 milhões de pixels.</small>
          @if (preview()) {
            <img class="preview" [src]="preview()" alt="Prévia da imagem selecionada" />
          }
        }
        <label
          >Título da imagem<input
            #titleInput
            [(ngModel)]="title"
            name="title"
            maxlength="255"
            [disabled]="busy()"
        /></label>
        <label
          >Descrição da imagem<input
            [(ngModel)]="alt"
            name="alt"
            maxlength="255"
            [disabled]="busy()"
            placeholder="Descreva o que aparece para quem não vê a imagem"
        /></label>
        <div class="controls">
          <button natButton type="submit" [disabled]="busy() || loading() || (!editing() && !file)">
            {{ busy() ? 'Salvando…' : editing() ? 'Salvar alterações da imagem' : 'Enviar imagem' }}
          </button>
          @if (editing() || file) {
            <button natButton tone="secondary" type="button" (click)="clear()" [disabled]="busy()">
              Cancelar
            </button>
          }
        </div>
      </form>
    }
    @if (message()) {
      <nat-notice [message]="message()">
        @if (readFailed()) {
          <button natButton tone="secondary" (click)="load()">Tentar carregar imagens</button>
        }
      </nat-notice>
    }
  </section>`,
  styles: `
    :host {
      --photo-height: 260px;
    }
    .cover-loading {
      display: grid;
      place-items: center;
      margin: 0;
      min-height: var(--photo-height);
      border-radius: 1rem;
      background: var(--brand-tint);
      color: var(--text-muted);
    }
    .open {
      display: block;
      background: none;
      border: none;
      cursor: zoom-in;
      max-width: 100%;
      border-radius: 1rem;
      padding: 0;
    }
    .open:focus-visible {
      outline-offset: -4px;
    }
    .caption,
    dialog p {
      margin: 0.5rem 0;
      overflow-wrap: anywhere;
    }
    dialog {
      border: none;
      border-radius: 1rem;
      max-width: 95vw;
      background: var(--surface);
      color: var(--text);
    }
    dialog::backdrop {
      background: rgb(36 22 16/0.8);
    }
    dialog img,
    .preview {
      display: block;
      width: auto;
      height: auto;
      max-width: 100%;
      max-height: 70vh;
      object-fit: contain;
      margin: auto;
      border-radius: var(--radius);
    }
    .preview {
      max-height: 200px;
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-top: 0.75rem;
    }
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
    .images figure:only-child,
    .images figure:only-child .open,
    .images figure:only-child img {
      width: 100%;
    }
    .images img {
      display: block;
      max-width: 100%;
      height: var(--photo-height);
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
      background: none;
      border: none;
      color: var(--action);
      font-weight: 700;
      cursor: pointer;
    }
    label,
    input {
      min-width: 0;
    }
    figcaption strong {
      background: var(--brand-tint);
      padding: 0.25rem 0.75rem;
      border-radius: 1rem;
    }
    figcaption button:disabled {
      opacity: 0.6;
      cursor: default;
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
  readonly loading = signal(false);
  readonly readFailed = signal(false);
  readonly editing = signal<MediaImage | null>(null);
  readonly deleting = signal<number | null>(null);
  readonly expanded = signal<MediaImage | null>(null);
  readonly preview = signal('');
  private readonly titleInput = viewChild<ElementRef<HTMLInputElement>>('titleInput');
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  file: File | null = null;
  title = '';
  alt = '';
  private generation = 0;

  constructor() {
    effect(() => {
      const kind = this.kind(),
        target = this.target();
      this.editable();
      untracked(() => this.clear());
      this.expanded.set(null);
      this.busy.set(false);
      this.images.set([]);
      void this.load(kind, target);
    });
    inject(DestroyRef).onDestroy(() => {
      this.generation++;
      this.releasePreview();
    });
  }
  async load(kind = this.kind(), target = this.target()) {
    const generation = ++this.generation;
    this.loading.set(true);
    this.readFailed.set(false);
    this.message.set('');
    try {
      const images = await firstValueFrom(this.api.images(kind, target));
      if (generation === this.generation) this.images.set(images);
    } catch (error) {
      if (generation === this.generation) {
        this.readFailed.set(true);
        this.message.set(toApiProblem(error).message);
      }
    } finally {
      if (generation === this.generation) this.loading.set(false);
    }
  }
  zoom(image: MediaImage, viewer: HTMLDialogElement) {
    this.expanded.set(image);
    viewer.showModal();
  }
  step(delta: number) {
    const items = this.images();
    const index = items.findIndex((item) => item.id === this.expanded()?.id);
    if (index >= 0) this.expanded.set(items[(index + delta + items.length) % items.length]!);
  }
  edit(image: MediaImage) {
    this.deleting.set(null);
    this.editing.set(image);
    this.title = image.title ?? '';
    this.alt = image.alt ?? '';
    this.titleInput()?.nativeElement.focus();
  }
  private releasePreview() {
    const url = this.preview();
    if (url) URL.revokeObjectURL(url);
    this.preview.set('');
  }
  clear() {
    this.releasePreview();
    this.editing.set(null);
    this.deleting.set(null);
    this.file = null;
    const input = this.fileInput();
    if (input) input.nativeElement.value = '';
    this.alt = '';
    this.title = '';
  }
  select(event: Event): void {
    this.releasePreview();
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.message.set('');
    if (this.file instanceof File && supportedImage(this.file)) {
      this.preview.set(URL.createObjectURL(this.file));
    }
  }
  unavailable(id: number): void {
    this.images.update((images) => images.filter((image) => image.id !== id));
    this.readFailed.set(true);
    this.message.set('Uma imagem não está disponível.');
  }
  private metadata(thumbnail: boolean) {
    return { thumbnail, title: this.title.trim() || null, alt: this.alt.trim() || null };
  }
  save() {
    const image = this.editing();
    return image
      ? this.run(() => this.api.update(this.kind(), this.target(), image.id, this.metadata(image.thumbnail)))
      : this.upload();
  }
  async upload(): Promise<void> {
    if (!this.file || this.busy()) return;
    const file = this.file,
      generation = this.generation;
    await this.run(async () => {
      const content = await imageContent(file);
      if (generation === this.generation)
        await this.api.upload(this.kind(), this.target(), content, this.metadata(this.images().length === 0));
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
  private async run(action: () => Promise<unknown>) {
    if (this.busy()) return;
    const generation = this.generation;
    this.busy.set(true);
    this.message.set('');
    try {
      await action();
      if (generation !== this.generation) return;
      this.clear();
      this.busy.set(false);
      await this.load();
    } catch (error) {
      if (generation !== this.generation) return;
      this.busy.set(false);
      this.message.set(
        error instanceof Error && !(error as { status?: number }).status
          ? error.message
          : toApiProblem(error).message,
      );
    }
  }
}
