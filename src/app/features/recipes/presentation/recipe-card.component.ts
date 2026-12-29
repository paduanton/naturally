import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RECIPES_ONLY } from '../../../core/runtime-config';
import { RouterLink } from '@angular/router';
import { Recipe, recipeDuration, recipeServings, mealLabels } from '../domain/recipe';
import { RecipeThumbnailComponent } from './recipe-thumbnail.component';
@Component({
  selector: 'nat-recipe-card',
  imports: [RouterLink, RecipeThumbnailComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<article>
    @if (!recipesOnly) {
      <div class="image">
        @defer (on viewport) {
          <nat-recipe-thumbnail [recipe]="recipe().id" />
        } @placeholder {
          <div class="placeholder"><span aria-hidden="true">◡</span><small>Receita da comunidade</small></div>
        }
      </div>
    }
    <div class="body">
      <p class="eyebrow">{{ meals[recipe().meal_type] }}</p>
      <h2>
        <a [routerLink]="['/recipes', recipe().id]">{{ recipe().title }}</a>
      </h2>
      <p class="description">{{ recipe().description }}</p>
      <div class="meta">
        <span>{{ duration(recipe().cooking_time_seconds) }}</span><span>{{ servings(recipe().yields) }}</span>
      </div>
      <a class="author" [routerLink]="['/people', recipe().author.username]"
        >Por {{ recipe().author.name }}</a
      >
    </div>
  </article>`,
  styles: `
    :host {
      display: block;
    }
    article {
      position: relative;
      display: flex;
      flex-direction: column;
      overflow-wrap: anywhere;
      border: 1px solid var(--border);
      border-radius: var(--card-radius);
      overflow: hidden;
      background: var(--surface);
      height: 100%;
    }
    .image {
      display: flex;
      min-height: 150px;
      background: var(--brand-tint);
      align-items: center;
      justify-content: center;
      flex-direction: column;
      text-decoration: none;
    }
    h2 a::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    h2 a:hover {
      text-decoration: underline;
    }
    .image span {
      font: 5rem/1 Georgia;
      color: var(--action);
    }
    .image small {
      color: var(--text-muted);
    }
    .placeholder {
      width: 100%;
      aspect-ratio: 16/10;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .body {
      padding: 1.25rem;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .eyebrow {
      margin: 0;
    }
    h2 {
      font: 1.4rem/1.3 var(--font-editorial);
      margin: 0.6rem 0;
    }
    h2 a {
      color: var(--text);
      text-decoration: none;
    }
    .description {
      margin: 0 0 1.25rem;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      color: var(--text-muted);
      font-size: 0.9rem;
    }
    .meta {
      flex-wrap: wrap;
      margin-top: auto;
      padding-top: 0.875rem;
      border-top: 1px solid var(--border);
      display: flex;
      gap: 1rem;
      font-size: 0.85rem;
    }
    .author {
      position: relative;
      align-self: flex-start;
      display: block;
      margin-top: 0.5rem;
      font-size: 0.85rem;
    }
    @media (prefers-reduced-motion: no-preference) {
      article {
        transition:
          border-color 140ms ease,
          box-shadow 140ms ease;
      }
      article:hover,
      article:focus-within {
        border-color: var(--brand);
        box-shadow: 0 8px 24px color-mix(in srgb, var(--text) 7%, transparent);
      }
    }
  `,
})
export class RecipeCardComponent {
  readonly recipesOnly = inject(RECIPES_ONLY);
  readonly recipe = input.required<Recipe>();
  readonly duration = recipeDuration;
  readonly servings = recipeServings;
  readonly meals = mealLabels;
}
