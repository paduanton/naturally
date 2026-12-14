import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '../../identity/application/session-store';
import { CommunityApi } from '../data-access/community-api';
import { Comment, Rating } from '../domain/community';
import { toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { ImageGalleryComponent } from '../../media/presentation/image-gallery.component';
@Component({
  selector: 'nat-recipe-community',
  imports: [FormsModule, RouterLink, ButtonDirective, NoticeComponent, ImageGalleryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section>
    <h2>À mesa com a comunidade</h2>
    @if (session.account()) {
      <div class="actions">
        <button natButton tone="secondary" (click)="relation('likes', true)" [disabled]="busy()">
          Curtir receita</button
        ><button natButton tone="secondary" (click)="relation('favorites', true)" [disabled]="busy()">
          Salvar nos favoritos
        </button>
        <details>
          <summary>Mais ações</summary>
          <button (click)="relation('likes', false)" [disabled]="busy()">Remover minha curtida</button
          ><button (click)="relation('favorites', false)" [disabled]="busy()">Remover dos favoritos</button>
        </details>
      </div>
    } @else {
      <p>
        <a routerLink="/auth/login" [queryParams]="{ returnUrl: '/recipes/' + recipe() }"
          >Entre na sua conta</a
        >
        para comentar, avaliar e salvar.
      </p>
    }
    @if (message()) {
      <p role="status">{{ message() }}</p>
    }
    @if (error()) {
      <nat-notice [message]="error()" />
    }
    <h3>Avaliações</h3>
    @for (rating of ratings(); track rating.id) {
      <article>
        <p>
          <strong>{{ rating.value }} de 5</strong> · Pessoa #{{ rating.author_id }}
          @if (rating.made_it) {
            · Preparou esta receita
          }
        </p>
        @if (rating.description) {
          <p>{{ rating.description }}</p>
        }
        <nat-image-gallery
          kind="ratings"
          [target]="rating.id"
          [editable]="session.account()?.id === rating.author_id"
        />
      </article>
    } @empty {
      <p>Esta receita ainda não recebeu avaliações.</p>
    }
    @if (ratingsMore()) {
      <button natButton tone="secondary" (click)="moreRatings()" [disabled]="busy()">
        Ver mais avaliações
      </button>
    }
    @if (session.account() && session.account()?.id !== author()) {
      <form (ngSubmit)="rate()">
        <h3>Como ficou a receita?</h3>
        <label
          >Sua nota<select [(ngModel)]="score" name="score">
            @for (value of [1, 2, 3, 4, 5]; track value) {
              <option [ngValue]="value">{{ value }} de 5</option>
            }
          </select></label
        ><label><input type="checkbox" [(ngModel)]="madeIt" name="madeIt" /> Preparei esta receita</label
        ><label
          >Conte sua experiência<textarea
            [(ngModel)]="review"
            name="review"
            maxlength="65535"
            rows="3"
          ></textarea>
        </label>
        <div class="actions">
          <button natButton [disabled]="busy()">Salvar minha avaliação</button
          ><button natButton tone="secondary" type="button" (click)="removeRating()" [disabled]="busy()">
            Remover minha avaliação
          </button>
        </div>
      </form>
    }
    <h3>Conversa na cozinha</h3>
    @for (comment of comments(); track comment.id) {
      <article>
        <p class="byline">
          Pessoa #{{ comment.author_id }}
          @if (comment.parent_id) {
            · Resposta ao comentário #{{ comment.parent_id }}
          }
        </p>
        <p>{{ comment.description }}</p>
        @if (session.account()) {
          <button (click)="replyTo(comment)" [disabled]="busy()">Responder</button>
        }
        @if (session.account()?.id === comment.author_id) {
          <button (click)="edit(comment)" [disabled]="busy()">Editar</button
          ><button (click)="removeComment(comment.id)" [disabled]="busy()">Excluir</button>
        }
      </article>
    } @empty {
      <p>Seja a primeira pessoa a conversar sobre esta receita.</p>
    }
    @if (commentsMore()) {
      <button natButton tone="secondary" (click)="moreComments()" [disabled]="busy()">
        Carregar mais comentários
      </button>
    }
    @if (session.account()) {
      <form (ngSubmit)="comment()">
        <label
          >{{ editing ? 'Editar comentário' : parent ? 'Responder comentário #' + parent : 'Seu comentário'
          }}<textarea
            [(ngModel)]="description"
            name="description"
            rows="3"
            required
            maxlength="65535"
          ></textarea>
        </label>
        <div class="actions">
          <button natButton [disabled]="busy() || !description.trim()">
            {{ editing ? 'Salvar comentário' : 'Comentar' }}
          </button>
          @if (parent || editing) {
            <button natButton tone="secondary" type="button" (click)="cancelEdit()">Cancelar</button>
          }
        </div>
      </form>
    }
  </section>`,
  styles: `
    section {
      margin: 3rem 0;
      border-top: 1px solid var(--border);
      padding-top: 2rem;
    }
    h2 {
      font: 1.8rem var(--font-editorial);
    }
    article {
      border-bottom: 1px solid var(--border);
      padding: 1rem 0;
    }
    article p {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .byline {
      font-size: 0.8rem;
      color: var(--text-muted);
    }
    .actions {
      display: flex;
      gap: 0.75rem;
      align-items: center;
      flex-wrap: wrap;
    }
    label {
      display: grid;
      gap: 0.5rem;
    }
    textarea,
    select {
      font: inherit;
      padding: 0.7rem;
      border: 1px solid #998981;
      border-radius: var(--radius);
      background: var(--surface);
    }
    article button,
    details button {
      background: none;
      border: 0;
      color: var(--action);
      min-height: 44px;
      margin-right: 1rem;
      cursor: pointer;
    }
    form {
      background: var(--surface);
      padding: 1.5rem;
      border: 1px solid var(--border);
      border-radius: 1rem;
      margin-bottom: 2rem;
    }
  `,
})
export class RecipeCommunityComponent {
  readonly recipe = input.required<number>();
  readonly author = input.required<number>();
  readonly session = inject(SessionStore);
  private readonly api = inject(CommunityApi);
  readonly comments = signal<Comment[]>([]);
  readonly ratings = signal<Rating[]>([]);
  readonly commentsMore = signal(false);
  readonly ratingsMore = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  description = '';
  parent: number | null = null;
  editing: number | undefined;
  score = 5;
  madeIt = false;
  review = '';
  private commentPage = 1;
  private ratingPage = 1;
  private generation = 0;
  constructor() {
    effect(() => {
      const recipe = this.recipe();
      this.comments.set([]);
      this.ratings.set([]);
      this.commentPage = 1;
      this.ratingPage = 1;
      this.generation++;
      void this.load(recipe, this.generation);
    });
  }
  private async load(recipe = this.recipe(), generation = this.generation): Promise<void> {
    try {
      const [comments, ratings] = await Promise.all([
        firstValueFrom(this.api.comments(recipe)),
        firstValueFrom(this.api.ratings(recipe)),
      ]);
      if (generation !== this.generation) return;
      this.comments.set(comments.data);
      this.commentsMore.set(comments.meta.has_more);
      this.ratings.set(ratings.data);
      this.ratingsMore.set(ratings.data.length === ratings.per_page);
    } catch (error) {
      if (generation === this.generation) this.error.set(toApiProblem(error).message);
    }
  }
  async moreComments(): Promise<void> {
    await this.run(async () => {
      const result = await firstValueFrom(this.api.comments(this.recipe(), this.commentPage + 1));
      this.comments.update((items) => [...items, ...result.data]);
      this.commentPage = result.meta.page;
      this.commentsMore.set(result.meta.has_more);
    }, false);
  }
  async moreRatings(): Promise<void> {
    await this.run(async () => {
      const result = await firstValueFrom(this.api.ratings(this.recipe(), this.ratingPage + 1));
      this.ratings.update((items) => [...items, ...result.data]);
      this.ratingPage = result.page;
      this.ratingsMore.set(result.data.length === result.per_page);
    }, false);
  }
  relation(kind: 'likes' | 'favorites', enabled: boolean) {
    return this.run(() => this.api.relation(kind, this.recipe(), enabled), false);
  }
  rate() {
    return this.run(() => this.api.rate(this.recipe(), this.score, this.madeIt, this.review.trim() || null));
  }
  removeRating() {
    return this.run(() => this.api.removeRating(this.recipe()));
  }
  replyTo(comment: Comment): void {
    this.parent = comment.id;
    this.editing = undefined;
    this.description = '';
  }
  edit(comment: Comment): void {
    this.editing = comment.id;
    this.parent = null;
    this.description = comment.description;
  }
  cancelEdit(): void {
    this.editing = undefined;
    this.parent = null;
    this.description = '';
  }
  comment() {
    if (!this.description.trim()) return Promise.resolve();
    return this.run(async () => {
      await this.api.comment(this.recipe(), this.description.trim(), this.parent, this.editing);
      this.cancelEdit();
    });
  }
  removeComment(id: number) {
    return this.run(() => this.api.removeComment(this.recipe(), id));
  }
  private async run(action: () => Promise<unknown>, reload = true): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      await action();
      this.message.set('Alteração confirmada.');
      if (reload) {
        this.commentPage = 1;
        this.ratingPage = 1;
        await this.load();
      }
    } catch (error) {
      this.error.set(toApiProblem(error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
