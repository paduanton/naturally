import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { appendPage } from '../../../core/append-page';
import { RetryGate } from '../../../core/retry-gate';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, EMPTY, map, of, Subject, switchMap } from 'rxjs';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { RecipeApi } from '../data-access/recipe-api';
import { categoryLabels, mealLabels, Recipe, RecipeQuery } from '../domain/recipe';
import { RecipeCardComponent } from './recipe-card.component';
type ReferenceList = 'categories' | 'meal-types';
@Component({
  selector: 'nat-recipe-directory',
  providers: [RetryGate],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, RecipeCardComponent, ButtonDirective, NoticeComponent],
  template: `<section class="directory">
    <div class="intro">
      <div>
        <p class="eyebrow">À MESA, SEMPRE CABE MAIS UM</p>
        <h1>O que vamos preparar?</h1>
        <p>Encontre uma ideia, experimente um sabor e compartilhe sua receita.</p>
      </div>
      <a natButton routerLink="/recipes/new">Compartilhar receita</a>
    </div>
    <form [formGroup]="form" (ngSubmit)="search()" class="filters">
      <label
        >Buscar receita<input
          formControlName="q"
          type="search"
          maxlength="100"
          placeholder="Uma receita, uma vontade…"
      /></label>
      <button
        type="button"
        class="filter-toggle"
        aria-controls="recipe-options"
        [attr.aria-expanded]="filtersOpen()"
        (click)="filtersOpen.set(!filtersOpen())"
      >
        Filtros e ordenação
      </button>
      <div id="recipe-options" [class.expanded]="filtersOpen()">
        <label
          >Categoria<select formControlName="category">
            <option value="">Todas as categorias</option>
            @for (value of categories(); track value) {
              <option [value]="value">{{ categoryNames[value] }}</option>
            }
          </select></label
        ><label
          >Refeição<select formControlName="meal_type">
            <option value="">Todas as refeições</option>
            @for (value of meals(); track value) {
              <option [value]="value">{{ mealNames[value] }}</option>
            }
          </select></label
        ><label
          >Ordenar<select formControlName="sort">
            <option value="-created_at">Mais recentes</option>
            <option value="created_at">Mais antigas</option>
            <option value="title">Título A–Z</option>
            <option value="-title">Título Z–A</option>
          </select></label
        >
      </div>
      <button natButton type="submit">Buscar</button>
    </form>
    @if (chips().length) {
      <div class="chips" role="group" aria-label="Filtros aplicados">
        @for (chip of chips(); track chip.key) {
          <button
            type="button"
            [attr.aria-label]="'Remover filtro ' + chip.label"
            (click)="removeFilter(chip.key)"
          >
            {{ chip.label }} <span aria-hidden="true">×</span>
          </button>
        }
        <button type="button" class="clear" (click)="clearFilters()">Limpar filtros</button>
      </div>
    }
    @for (kind of references; track kind) {
      @if (optionErrors()[kind]; as issue) {
        <nat-notice [message]="issue.message" [reference]="issue.correlationId">
          <button natButton tone="secondary" (click)="loadOptions(kind)" [disabled]="gate.blocked()">
            {{ kind === 'categories' ? 'Recarregar categorias' : 'Recarregar refeições' }}
          </button>
        </nat-notice>
      }
    }
    @if (invalidFilters() || problem()?.status === 422) {
      <nat-notice
        message="Há filtros inválidos nesta busca. Revise os campos ou retire os filtros."
        [reference]="problem()?.correlationId"
      >
        <button natButton tone="secondary" (click)="clearFilters()">Mostrar todas as receitas</button>
      </nat-notice>
    } @else if (problem(); as error) {
      <nat-notice [message]="error.message" [reference]="error.correlationId">
        <button natButton tone="secondary" (click)="retry()" [disabled]="gate.blocked()">
          Tentar novamente
        </button>
      </nat-notice>
    }
    <div class="grid" [attr.aria-busy]="busy()">
      @for (recipe of recipes(); track recipe.id) {
        <nat-recipe-card [recipe]="recipe" />
      }
    </div>
    @if (busy()) {
      <p role="status">Preparando as receitas…</p>
    } @else if (!recipes().length && !problem() && !invalidFilters()) {
      <div class="empty">
        <h2>Ainda não encontramos essa combinação.</h2>
        <p>Experimente uma busca mais ampla ou outra categoria.</p>
      </div>
    }
    @if (hasMore() && !problem()) {
      <button natButton tone="secondary" (click)="more()" [disabled]="busy()">Carregar mais receitas</button>
    }
  </section>`,
  styles: `
    .directory {
      max-width: 1160px;
      margin: auto;
    }
    .intro {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 2rem;
      margin: 2rem 0 3rem;
    }
    h1 {
      font: clamp(2rem, 4vw, 3.5rem)/1.1 var(--font-editorial);
      margin: 0.5rem 0;
    }
    .intro p {
      color: var(--text-muted);
    }
    .filters {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr auto;
      align-items: end;
      background: var(--surface);
      padding: 1.25rem;
      border: 1px solid var(--border);
      border-radius: 1rem;
      margin-bottom: 2rem;
      gap: 1rem;
    }
    #recipe-options {
      display: contents;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin: -0.75rem 0 1.5rem;
    }
    .chips button {
      border: 0;
      border-radius: 1.5rem;
      padding: 0.45rem 1rem;
      font-weight: 700;
      background: var(--brand-tint);
      color: var(--action);
      cursor: pointer;
      overflow-wrap: anywhere;
      min-height: 44px;
    }
    .chips .clear {
      background: transparent;
      text-decoration: underline;
      text-underline-offset: 0.25em;
    }
    .filter-toggle {
      display: none;
    }
    label {
      display: grid;
      gap: 0.4rem;
      font-size: 0.8rem;
      font-weight: 700;
    }
    select {
      min-height: 48px;
      border: 1px solid #998981;
      border-radius: var(--radius);
      background: var(--surface);
      padding: 0.7rem;
      font: inherit;
      color: var(--text);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    .empty {
      text-align: center;
      padding: 3rem;
    }
    @media (max-width: 950px) {
      .filters {
        grid-template-columns: 1fr 1fr;
      }
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .intro {
        align-items: flex-start;
        flex-direction: column;
      }
    }
    @media (max-width: 550px) {
      .intro {
        gap: 0.75rem;
        margin: 0.5rem 0 1.25rem;
      }
      .filters {
        gap: 0.75rem;
        margin: 0 0 1.25rem;
        padding: 1rem;
      }
      .filter-toggle {
        display: block;
        min-height: 44px;
        background: var(--surface);
        border: 1px solid var(--action);
        color: var(--action);
        border-radius: var(--radius);
        font-weight: 700;
      }
      .filter-toggle::after {
        content: ' ＋';
      }
      .filter-toggle[aria-expanded='true']::after {
        content: ' −';
      }
      #recipe-options:not(.expanded) {
        display: none;
      }
      .filters,
      .grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class RecipeDirectoryPage {
  readonly filtersOpen = signal(false);
  private readonly api = inject(RecipeApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  private readonly requests = new Subject<RecipeQuery | null>();
  readonly gate = inject(RetryGate);
  readonly references = ['categories', 'meal-types'] as const;
  readonly optionErrors = signal<Partial<Record<ReferenceList, ApiProblem>>>({});
  readonly invalidFilters = signal(false);
  private query: RecipeQuery = {};
  readonly chips = signal<{ key: string; label: string }[]>([]);
  private page = 1;
  readonly form = inject(FormBuilder).nonNullable.group({
    q: '',
    category: '',
    meal_type: '',
    sort: '-created_at',
  });
  readonly recipes = signal<Recipe[]>([]);
  readonly categories = signal<string[]>([]);
  readonly meals = signal<string[]>([]);
  readonly busy = signal(false);
  readonly hasMore = signal(false);
  readonly problem = signal<ApiProblem | null>(null);
  readonly categoryNames = categoryLabels;
  readonly mealNames = mealLabels;
  constructor() {
    this.requests
      .pipe(
        switchMap((query) => {
          this.busy.set(!!query);
          this.problem.set(null);
          if (!query) return EMPTY;
          return this.api.list(query).pipe(
            map((result) => ({ result, error: null })),
            catchError((error: unknown) => of({ result: null, error })),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ result, error }) => {
        this.busy.set(false);
        if (result) {
          this.recipes.update((current) => appendPage(current, result.data));
          this.hasMore.set(result.meta.has_more);
          this.page = result.meta.page + 1;
        } else {
          const problem = toApiProblem(error);
          this.gate.accept(problem);
          this.problem.set(problem);
        }
      });
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const author = params.get('author_id');
      const validAuthor =
        author !== null && /^[1-9]\d*$/.test(author) && Number.isSafeInteger(Number(author));
      this.invalidFilters.set(
        (author !== null && !validAuthor) ||
          ['q', 'tag', 'author_id', 'category', 'meal_type', 'sort'].some(
            (key) => params.getAll(key).length > 1,
          ),
      );
      this.query = {
        q: params.get('q') ?? '',
        category: params.get('category') ?? '',
        meal_type: params.get('meal_type') ?? '',
        sort: params.get('sort') ?? '-created_at',
        ...(validAuthor ? { author_id: Number(author) } : {}),
        ...(params.get('tag') ? { tag: params.get('tag') ?? '' } : {}),
      };
      const { q, category, meal_type, sort, tag, author_id } = this.query;
      const labels: Record<string, string> = {
        title: 'Título A–Z',
        '-title': 'Título Z–A',
        created_at: 'Mais antigas',
      };
      const selected = {
        q,
        category: category && categoryLabels[category],
        meal_type: meal_type && mealLabels[meal_type],
        sort: sort && labels[sort],
        tag: tag && '#' + tag,
        author_id: author_id && 'Autor ' + author_id,
      };
      this.chips.set(
        Object.entries(selected).flatMap(([key, label]) =>
          typeof label === 'string' && label ? [{ key, label }] : [],
        ),
      );
      this.form.patchValue(
        {
          q: this.query.q,
          category: this.query.category,
          meal_type: this.query.meal_type,
          sort: this.query.sort,
        },
        { emitEvent: false },
      );
      this.reload();
    });
    this.route.queryParamMap
      .pipe(
        switchMap(() =>
          this.form.valueChanges.pipe(
            debounceTime(300),
            distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(() => void this.search());
    for (const kind of this.references) this.loadOptions(kind);
  }
  loadOptions(kind: ReferenceList) {
    this.optionErrors.update((current) => ({ ...current, [kind]: undefined }));
    this.api
      .options(kind)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (values) => (kind === 'categories' ? this.categories : this.meals).set(values),
        error: (error: unknown) => {
          const problem = toApiProblem(error);
          this.gate.accept(problem);
          this.optionErrors.update((current) => ({ ...current, [kind]: problem }));
        },
      });
  }
  removeFilter(key: string) {
    return this.router.navigate([], { relativeTo: this.route, queryParams: { ...this.query, [key]: null } });
  }
  clearFilters() {
    return this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }
  search() {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...this.query, ...this.form.getRawValue() },
      replaceUrl: true,
    });
  }
  reload(): void {
    this.page = 1;
    this.recipes.set([]);
    this.hasMore.set(false);
    this.requestPage();
  }
  private requestPage() {
    this.requests.next(this.invalidFilters() ? null : { ...this.query, page: this.page, per_page: 12 });
  }
  retry(): void {
    if (this.problem() && !this.gate.blocked()) this.requestPage();
  }
  more(): void {
    if (!this.busy() && this.hasMore() && !this.problem()) this.requestPage();
  }
}
