import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { SessionStore } from '../../identity/application/session-store';
import { CommunityApi } from '../data-access/community-api';
import { DiscussionFeed } from '../application/discussion-feed';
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
      @if (!ratingFeed.loading() && !ratingFeed.error()) {
        <p>Esta receita ainda não recebeu avaliações.</p>
      }
    }
    @if (ratingFeed.loading()) {
      <p role="status" class="loading">Buscando avaliações…</p>
    } @else if (ratingFeed.error()) {
      <nat-notice [message]="ratingFeed.error()">
        <button natButton tone="secondary" (click)="moreRatings()">Tentar carregar avaliações</button>
      </nat-notice>
    } @else if (ratingsMore()) {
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
      @if (!commentFeed.loading() && !commentFeed.error()) {
        <p>Seja a primeira pessoa a conversar sobre esta receita.</p>
      }
    }
    @if (commentFeed.loading()) {
      <p role="status" class="loading">Buscando comentários…</p>
    } @else if (commentFeed.error()) {
      <nat-notice [message]="commentFeed.error()">
        <button natButton tone="secondary" (click)="moreComments()">Tentar carregar comentários</button>
      </nat-notice>
    } @else if (commentFeed.more()) {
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
    .loading {
      border-radius: var(--radius);
      background: var(--brand-tint);
      padding: 0.65rem 1rem;
    }
    nat-notice button {
      margin-top: 0.75rem;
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
    label:has(input[type='checkbox']) {
      display: flex;
      align-items: center;
      min-height: 44px;
    }
    input[type='checkbox'] {
      width: 1.2rem;
      min-height: 1.2rem;
      accent-color: var(--action);
    }
    textarea,
    select {
      width: 100%;
      min-width: 0;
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
  readonly commentFeed = new DiscussionFeed<Comment>((page) =>
    this.api
      .comments(this.recipe(), page)
      .pipe(map(({ data, meta }) => ({ data, page: meta.page, more: meta.has_more }))),
  );
  readonly ratingFeed = new DiscussionFeed<Rating>((page) =>
    this.api.ratings(this.recipe(), page).pipe(
      map((result) => ({
        data: result.data,
        page: result.page,
        more: result.data.length === result.per_page,
      })),
    ),
  );
  readonly comments = this.commentFeed.items;
  readonly ratings = this.ratingFeed.items;
  readonly ratingsMore = this.ratingFeed.more;
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  description = '';
  parent: number | null = null;
  editing: number | undefined;
  score = 5;
  madeIt = false;
  review = '';
  private generation = 0;
  constructor() {
    const accountId = computed(() => this.session.account()?.id);
    effect((cleanup) => {
      this.recipe();
      accountId();
      untracked(() => {
        this.cancelEdit();
        this.review = '';
        this.madeIt = false;
        this.score = 5;
        this.busy.set(false);
        this.error.set('');
        this.message.set('');
        this.commentFeed.restart();
        this.ratingFeed.restart();
      });
      cleanup(() => {
        this.generation++;
        this.commentFeed.cancel();
        this.ratingFeed.cancel();
      });
    });
  }
  moreComments(): void {
    this.commentFeed.load();
  }
  moreRatings(): void {
    this.ratingFeed.load();
  }
  relation(kind: 'likes' | 'favorites', enabled: boolean) {
    return this.run(() => this.api.relation(kind, this.recipe(), enabled));
  }
  rate() {
    return this.run(
      () => this.api.rate(this.recipe(), this.score, this.madeIt, this.review.trim() || null),
      () => this.ratingFeed.restart(),
    );
  }
  removeRating() {
    return this.run(
      () => this.api.removeRating(this.recipe()),
      () => this.ratingFeed.restart(),
    );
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
    return this.run(
      () => this.api.comment(this.recipe(), this.description.trim(), this.parent, this.editing),
      () => {
        this.cancelEdit();
        this.commentFeed.restart();
      },
    );
  }
  removeComment(id: number) {
    return this.run(
      () => this.api.removeComment(this.recipe(), id),
      () => this.commentFeed.restart(),
    );
  }
  private async run(action: () => Promise<unknown>, after?: () => void): Promise<void> {
    if (this.busy()) return;
    const generation = this.generation;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      await action();
      if (generation !== this.generation) return;
      this.message.set('Alteração confirmada.');
      after?.();
    } catch (error) {
      if (generation === this.generation) this.error.set(toApiProblem(error).message);
    } finally {
      if (generation === this.generation) this.busy.set(false);
    }
  }
}
