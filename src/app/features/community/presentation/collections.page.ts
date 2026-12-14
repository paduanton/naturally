import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, firstValueFrom, from, map, mergeMap, of, throwError, toArray } from 'rxjs';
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
        ><button natButton tone="secondary" (click)="reload()">Tentar novamente</button></nat-notice
      >
    }
    <div class="grid">
      @for (recipe of recipes(); track recipe.id) {
        <nat-recipe-card [recipe]="recipe" />
      }
    </div>
    @if (busy()) {
      <p role="status">Buscando receitas…</p>
    } @else if (!recipes().length && !error()) {
      <p>Ainda não há receitas nesta seleção. <a routerLink="/recipes">Explore a comunidade.</a></p>
    }
    @if (hasMore()) {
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
  private generation = 0;
  constructor() {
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
    this.page = 1;
    this.recipes.set([]);
    this.hasMore.set(false);
    if (this.mode === 'favorites' && !this.session.account()) {
      this.generation++;
      this.error.set('');
      this.busy.set(false);
      return;
    }
    void this.load();
  }
  more(): void {
    if (!this.busy() && this.hasMore()) {
      this.page++;
      void this.load();
    }
  }
  private async load(): Promise<void> {
    const generation = ++this.generation;
    this.busy.set(true);
    this.error.set('');
    try {
      const result =
        this.mode === 'favorites'
          ? await firstValueFrom(this.api.favorites(this.page))
          : await firstValueFrom(
              this.api
                .rankings(this.mode, this.page)
                .pipe(map((page) => ({ ...page, data: page.data.map((entry) => entry.recipe_id) }))),
            );
      if (generation !== this.generation) return;
      const recipes = await firstValueFrom(
        from(result.data.map((id, index) => ({ id, index }))).pipe(
          mergeMap(
            ({ id, index }) =>
              this.recipeApi.detail(id).pipe(
                map((recipe) => ({ recipe, index })),
                catchError((error: unknown) =>
                  error instanceof HttpErrorResponse && error.status === 404
                    ? of({ recipe: null, index })
                    : throwError(() => error),
                ),
              ),
            3,
          ),
          toArray(),
          map((items) =>
            items.sort((a, b) => a.index - b.index).flatMap((item) => (item.recipe ? [item.recipe] : [])),
          ),
        ),
      );
      if (generation !== this.generation) return;
      this.recipes.update((items) => (this.page === 1 ? recipes : [...items, ...recipes]));
      this.hasMore.set(result.data.length === result.per_page);
    } catch (error) {
      if (generation === this.generation) this.error.set(toApiProblem(error).message);
    } finally {
      if (generation === this.generation) this.busy.set(false);
    }
  }
}
