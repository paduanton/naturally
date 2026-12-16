import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Recipe, recipeDuration, recipeServings, mealLabels } from '../domain/recipe';
import { RecipeThumbnailComponent } from './recipe-thumbnail.component';
@Component({
  selector: 'nat-recipe-card',
  imports: [RouterLink, RecipeThumbnailComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<article>
    <a [routerLink]="['/recipes', recipe().id]" class="image" [attr.aria-label]="recipe().title">
      @defer (on viewport) {
        <nat-recipe-thumbnail [recipe]="recipe().id" />
      } @placeholder {
        <div class="placeholder"><span aria-hidden="true">◡</span><small>Receita da comunidade</small></div>
      }
    </a>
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
      overflow-wrap: anywhere;
      border: 1px solid var(--border);
      border-radius: 1.2rem;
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
    .image:focus-visible {
      outline-offset: -5px;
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
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      color: var(--text-muted);
      font-size: 0.9rem;
    }
    .meta {
      display: flex;
      gap: 1rem;
      font-size: 0.85rem;
    }
    .author {
      display: block;
      margin-top: 1rem;
      font-size: 0.85rem;
    }
  `,
})
export class RecipeCardComponent {
  readonly recipe = input.required<Recipe>();
  readonly duration = recipeDuration;
  readonly servings = recipeServings;
  readonly meals = mealLabels;
}
