import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, from, map, mergeMap, of, Subscription, switchMap, toArray, defer } from 'rxjs';
import { CommunityApi } from '../data-access/community-api';
import { SessionStore } from '../../identity/application/session-store';
import { RecipeApi } from '../../recipes/data-access/recipe-api';
import { Recipe } from '../../recipes/domain/recipe';
import { RecipeCardComponent } from '../../recipes/presentation/recipe-card.component';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { toApiProblem } from '../../../core/api-problem';
@Component({
  selector: 'nat-collections-page',
  imports: [RouterLink, RecipeCardComponent, ButtonDirective, NoticeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="collection">
    <p class="eyebrow">PARA VOLTAR À MESA</p>
    <h1>{{ mode === 'favorites' ? 'Suas receitas salvas' : titles[mode] }}</h1>
    <nav aria-label="Coleções">
      <a routerLink="/favorites">Meus favoritos</a><a routerLink="/rankings/likes">Mais curtidas</a
      ><a routerLink="/rankings/ratings">Melhor avaliadas</a
      ><a routerLink="/rankings/downloads">Mais baixadas</a>
    </nav>
    @if (error()) {
      <nat-notice [message]="error()"
        ><button natButton tone="secondary" (click)="retry()">Tentar novamente</button></nat-notice
      >
    }
    <div class="grid">
      @for (recipe of recipes(); track recipe.id) {
        <div class="entry">
          @if (mode !== 'favorites') {
            <span class="rank">{{ positions.get(recipe.id) }}º lugar</span>
          }
          <nat-recipe-card [recipe]="recipe" />
        </div>
      }
    </div>
    @if (busy()) {
      <p role="status">Buscando receitas…</p>
    } @else if (!recipes().length && !error()) {
      <p>Ainda não há receitas nesta seleção. <a routerLink="/recipes">Explore a comunidade.</a></p>
    }
    @if (hasMore() && !error()) {
      <button natButton tone="secondary" (click)="more()" [disabled]="busy()">Ver mais receitas</button>
    }
  </section>`,
  styles: `
    .collection {
      max-width: 1100px;
      margin: auto;
    }
    h1 {
      font: 2.7rem var(--font-editorial);
    }
    nav {
      display: flex;
      gap: 1.5rem;
      flex-wrap: wrap;
      margin: 1.5rem 0 2rem;
    }
    .entry {
      position: relative;
      min-width: 0;
    }
    .rank {
      position: absolute;
      top: 0.8rem;
      left: 0.8rem;
      padding: 0.25rem 0.8rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 2rem;
      color: var(--action);
      font-weight: 800;
      font-size: 0.85rem;
      z-index: 1;
      pointer-events: none;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    @media (max-width: 800px) {
      .grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (max-width: 500px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class CollectionsPage {
  private readonly api = inject(CommunityApi);
  private readonly recipeApi = inject(RecipeApi);
  private readonly session = inject(SessionStore);
  readonly recipes = signal<Recipe[]>([]);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly hasMore = signal(false);
  mode: 'favorites' | 'likes' | 'ratings' | 'downloads' = 'favorites';
  readonly titles = {
    likes: 'Receitas mais curtidas',
    ratings: 'Receitas melhor avaliadas',
    downloads: 'Receitas mais baixadas',
  };
  private page = 1;
  private pending?: Subscription;
  private failed: number[] = [];
  readonly positions = new Map<number, number>();
  constructor() {
    inject(DestroyRef).onDestroy(() => this.pending?.unsubscribe());
    let owner = this.session.account()?.id;
    effect(() => {
      const current = this.session.account()?.id;
      if (owner === current) return;
      owner = current;
      if (this.mode === 'favorites') this.reload();
    });
    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const ranking = params.get('ranking');
        this.mode =
          ranking === 'likes' || ranking === 'ratings' || ranking === 'downloads' ? ranking : 'favorites';
        this.reload();
      });
  }
  reload(): void {
    this.pending?.unsubscribe();
    this.page = 1;
    this.failed = [];
    this.positions.clear();
    this.recipes.set([]);
    this.hasMore.set(false);
    this.error.set('');
    this.busy.set(false);
    if (this.mode === 'favorites' && !this.session.account()) return;
    this.load();
  }
  more(): void {
    if (!this.busy() && this.hasMore() && !this.error()) this.load();
  }
  retry(): void {
    this.load();
  }
  private load(): void {
    this.busy.set(true);
    this.error.set('');
    const page$ = defer(() =>
      this.mode === 'favorites'
        ? this.api.favorites(this.page)
        : this.api
            .rankings(this.mode, this.page)
            .pipe(map((result) => ({ ...result, data: result.data.map((item) => item.recipe_id) }))),
    );
    const ids$ = this.failed.length
      ? of(this.failed)
      : page$.pipe(
          map(({ data, page, per_page }) => {
            this.hasMore.set(data.length === per_page);
            this.page = page + 1;
            const ids: number[] = [];
            data.forEach((id, index) => {
              if (this.positions.has(id)) return;
              this.positions.set(id, (page - 1) * per_page + index + 1);
              ids.push(id);
            });
            return ids;
          }),
        );
    this.pending = ids$
      .pipe(
        switchMap((ids) => from(ids)),
        mergeMap(
          (id) =>
            this.recipeApi.detail(id).pipe(
              map((recipe) => ({ id, recipe, failed: false })),
              catchError((error: unknown) =>
                of({
                  id,
                  recipe: null,
                  failed: !(error instanceof HttpErrorResponse && error.status === 404),
                }),
              ),
            ),
          3,
        ),
        toArray(),
      )
      .subscribe({
        next: (items) => {
          this.failed = items.filter((item) => item.failed).map((item) => item.id);
          const loaded = items.flatMap((item) => (item.recipe ? [item.recipe] : []));
          this.recipes.update((current) =>
            [...current, ...loaded].sort((a, b) => this.positions.get(a.id)! - this.positions.get(b.id)!),
          );
          if (this.failed.length)
            this.error.set('Algumas receitas não carregaram. Tente buscar apenas as que faltam.');
          this.busy.set(false);
        },
        error: (error: unknown) => {
          this.error.set(toApiProblem(error).message);
          this.busy.set(false);
        },
      });
  }
}
