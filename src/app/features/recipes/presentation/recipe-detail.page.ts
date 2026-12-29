import { RECIPES_ONLY } from '../../../core/runtime-config';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { RecipeApi } from '../data-access/recipe-api';
import { categoryLabels, mealLabels, RecipeDetail, recipeDuration, recipeServings } from '../domain/recipe';
import { SessionStore } from '../../identity/application/session-store';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { ImageGalleryComponent } from '../../media/presentation/image-gallery.component';
import { PdfExportComponent } from '../../media/presentation/pdf-export.component';
import { RecipeCommunityComponent } from '../../community/presentation/recipe-community.component';
import { RecipePreparationComponent } from './recipe-preparation.component';
@Component({
  selector: 'nat-recipe-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    NoticeComponent,
    ButtonDirective,
    ImageGalleryComponent,
    PdfExportComponent,
    RecipeCommunityComponent,
    RecipePreparationComponent,
  ],
  template: `<article class="detail">
    <a routerLink="/recipes">← Explorar receitas</a>
    @if (problem(); as error) {
      <nat-notice [message]="error.message" [reference]="error.correlationId" />
    }
    @if (busy()) {
      <p role="status">Abrindo a receita…</p>
    }
    @if (recipe(); as recipe) {
      <header>
        <p class="eyebrow">{{ meals[recipe.meal_type] }} · {{ categories[recipe.category] }}</p>
        <h1>{{ recipe.title }}</h1>
        <p>{{ recipe.description }}</p>
        <a [routerLink]="['/people', recipe.author.username]">Por {{ recipe.author.name }}</a>
        <div class="facts">
          <span>{{ duration(recipe.cooking_time_seconds) }}</span><span>{{ servings(recipe.yields) }}</span
          ><span>Custo {{ recipe.cost }}/5</span><span>Dificuldade {{ recipe.complexity }}/5</span>
        </div>
      </header>
      @if (!recipesOnly) {
        <nat-image-gallery [target]="recipe.id" [editable]="session.account()?.id === recipe.author.id" />
      }
      <nat-recipe-preparation [recipe]="recipe" />
      @if (recipe.notes) {
        <section>
          <h2>Da cozinha de quem fez</h2>
          <p class="notes">{{ recipe.notes }}</p>
        </section>
      }
      @if (recipe.youtube_video_url) {
        <p>
          <a [href]="recipe.youtube_video_url" target="_blank" rel="noopener noreferrer"
            >Assistir ao vídeo no YouTube ↗</a
          >
        </p>
      }
      <div class="tags">
        @for (tag of recipe.tags; track tag) {
          <a routerLink="/recipes" [queryParams]="{ tag: tag }">#{{ tag }}</a>
        }
      </div>
      @if (!recipesOnly) {
        <nat-pdf-export [recipe]="recipe.id" />
      }
      @if (session.account()?.id === recipe.author.id) {
        <div class="owner">
          <a natButton tone="secondary" [routerLink]="['/recipes', recipe.id, 'edit']">Editar receita</a
          ><button natButton tone="secondary" (click)="confirmDelete.set(true)">Excluir receita</button>
          @if (confirmDelete()) {
            <div role="alert">
              <p>Excluir esta receita e suas publicações relacionadas?</p>
              <button natButton (click)="remove()" [disabled]="removing()">Confirmar exclusão</button
              ><button natButton tone="secondary" (click)="confirmDelete.set(false)" [disabled]="removing()">
                Manter receita
              </button>
            </div>
          }
        </div>
      }
      @if (!recipesOnly) {
        <nat-recipe-community [recipe]="recipe.id" [author]="recipe.author.id" />
      }
    }
  </article>`,
  styles: `
    .detail {
      max-width: 960px;
      margin: 1rem auto;
      overflow-wrap: anywhere;
    }
    .detail:has(> p[role='status']) {
      min-height: 100svh;
    }
    header {
      margin: 2rem 0;
    }
    h1 {
      font: clamp(2.5rem, 5vw, 4rem)/1.1 var(--font-editorial);
      margin: 0.7rem 0;
    }
    h2 {
      font: 1.7rem var(--font-editorial);
    }
    header > p {
      max-width: 70ch;
    }
    .facts,
    .tags,
    .owner {
      display: flex;
      gap: 1.5rem;
      flex-wrap: wrap;
      margin: 1.5rem 0;
    }
    .facts {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      text-align: center;
      gap: 0.75rem;
      font-weight: 700;
      background: var(--brand-tint);
      border-radius: var(--radius);
      padding: 1rem;
      font-size: 0.9rem;
    }
    @media (max-width: 640px) {
      .facts {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        font-size: 0.85rem;
        padding: 0.85rem 0.5rem;
      }
      header {
        margin: 1rem 0;
      }
      h1 {
        font-size: clamp(2rem, 9vw, 2.5rem);
      }
    }
    .notes {
      white-space: pre-wrap;
    }
    .tags a {
      font-size: 0.85rem;
    }
    .owner {
      border-top: 1px solid var(--border);
      padding-top: 1.5rem;
    }
  `,
})
export class RecipeDetailPage {
  readonly recipesOnly = inject(RECIPES_ONLY);
  readonly session = inject(SessionStore);
  private readonly api = inject(RecipeApi);
  private readonly router = inject(Router);
  readonly recipe = signal<RecipeDetail | null>(null);
  readonly busy = signal(true);
  readonly problem = signal<ApiProblem | null>(null);
  readonly confirmDelete = signal(false);
  readonly removing = signal(false);
  readonly duration = recipeDuration;
  readonly servings = recipeServings;
  readonly categories = categoryLabels;
  readonly meals = mealLabels;
  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        switchMap((params) => {
          this.recipe.set(null);
          this.busy.set(true);
          this.problem.set(null);
          this.confirmDelete.set(false);
          return this.api.detail(Number(params.get('id'))).pipe(
            catchError((error: unknown) => {
              this.problem.set(toApiProblem(error));
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((recipe) => {
        this.recipe.set(recipe);
        this.busy.set(false);
      });
  }
  async remove(): Promise<void> {
    const recipe = this.recipe();
    if (!recipe || this.removing() || !this.confirmDelete()) return;
    this.removing.set(true);
    try {
      await this.api.remove(recipe.id);
      await this.router.navigateByUrl('/recipes');
    } catch (error) {
      this.problem.set(toApiProblem(error));
    } finally {
      this.removing.set(false);
    }
  }
}
