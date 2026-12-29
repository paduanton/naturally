import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Recipe } from '../domain/recipe';
import { RecipeCardComponent } from './recipe-card.component';

@Component({
  selector: 'nat-recipe-grid',
  imports: [RecipeCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid" [attr.aria-busy]="busy()">
      @for (recipe of recipes(); track recipe.id) {
        <div class="entry">
          @if (positions()?.get(recipe.id); as rank) {
            <span class="rank">{{ rank }}º lugar</span>
          }
          <nat-recipe-card [recipe]="recipe" />
        </div>
      } @empty {
        @if (busy()) {
          @for (index of [1, 2, 3]; track index) {
            <div class="skeleton" aria-hidden="true"></div>
          }
        }
      }
    </div>
    <p role="status" [class.cdk-visually-hidden]="!busy()">
      @if (busy()) {
        Carregando receitas…
      } @else if (recipes().length) {
        {{ recipes().length }} {{ recipes().length === 1 ? 'receita exibida' : 'receitas exibidas' }}
      }
    </p>
  `,
  styles: `
    :host {
      display: block;
    }
    p {
      color: var(--text-muted);
      text-align: center;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.5rem;
    }
    .grid:not(:empty) {
      margin-bottom: 2rem;
    }
    .entry {
      position: relative;
      min-width: 0;
      display: grid;
    }
    .rank {
      position: absolute;
      inset: 0.85rem auto auto 0.85rem;
      padding: 0.25rem 0.8rem;
      background: var(--surface);
      color: var(--action);
      border-radius: 2rem;
      font-weight: 800;
      font-size: 0.85rem;
      z-index: 1;
      pointer-events: none;
    }
    .skeleton {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--card-radius);
      overflow: hidden;
      padding-bottom: 5rem;
    }
    .skeleton::before,
    .skeleton::after {
      content: '';
      display: block;
      background: var(--brand-tint);
    }
    .skeleton::before {
      aspect-ratio: 16/10;
    }
    .skeleton::after {
      margin: 1.5rem 1.25rem;
      height: 1rem;
      width: 60%;
      border-radius: var(--radius);
      box-shadow:
        0 2rem var(--background),
        0 3.5rem var(--background);
    }
    @media (max-width: 950px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 550px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class RecipeGridComponent {
  readonly recipes = input.required<readonly Recipe[]>();
  readonly busy = input(false);
  readonly positions = input<ReadonlyMap<number, number>>();
}
