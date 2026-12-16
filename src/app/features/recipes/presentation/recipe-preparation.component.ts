import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, signal } from '@angular/core';
import { IngredientInput, InstructionInput } from '../domain/recipe';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';

interface Preparation {
  ingredients: readonly IngredientInput[];
  instructions: readonly InstructionInput[];
}

@Component({
  selector: 'nat-recipe-preparation',
  imports: [ButtonDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total()) {
      <div class="toolbar">
        <div>
          <div role="status">
            @if (done().size === total()) {
              <strong>Tudo pronto! </strong>
            }
            {{ done().size }} de {{ total() }} itens marcados
          </div>
          <progress aria-label="Progresso do preparo" [value]="done().size" [max]="total()"></progress>
        </div>
        <button
          natButton
          tone="secondary"
          type="button"
          [attr.aria-pressed]="large()"
          (click)="large.set(!large())"
        >
          Leitura ampliada
        </button>
        <button class="reset" type="button" [disabled]="!done().size" (click)="reset()">
          Limpar marcações
        </button>
      </div>
    }
    <div class="preparation" [class.large]="large()">
      <section>
        <h2>Ingredientes</h2>
        <ul>
          @for (ingredient of recipe().ingredients; track $index) {
            <li>
              <label
                ><input type="checkbox" [checked]="done().has($index)" (change)="toggle($index)" />
                <span
                  ><strong>{{ ingredient.measure }}</strong> {{ ingredient.description }}</span
                >
              </label>
            </li>
          } @empty {
            <li>Os ingredientes ainda não foram adicionados.</li>
          }
        </ul>
      </section>
      <section>
        <h2>Modo de preparo</h2>
        <ol>
          @for (instruction of recipe().instructions; track $index) {
            @let key = recipe().ingredients.length + $index;
            <li>
              <label
                ><input type="checkbox" [checked]="done().has(key)" (change)="toggle(key)" />
                <span
                  ><small>Passo {{ $index + 1 }}</small
                  ><span>{{ instruction.description }}</span></span
                >
              </label>
            </li>
          } @empty {
            <li>O preparo ainda não foi adicionado.</li>
          }
        </ol>
      </section>
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin: 2rem 0;
      overflow-wrap: anywhere;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 1.25rem;
      background: var(--brand-tint);
      border-radius: var(--radius);
      padding: 1rem;
    }
    .toolbar div:first-child {
      margin-right: auto;
    }
    progress {
      display: block;
      width: 100%;
      height: 0.65rem;
      margin-top: 0.5rem;
      accent-color: var(--action);
    }
    [aria-pressed='true'] {
      background: var(--action);
      color: var(--surface);
    }
    .reset {
      background: none;
      border: none;
      color: var(--action);
      font-weight: 700;
      min-height: 44px;
      cursor: pointer;
      text-decoration: underline;
      text-underline-offset: 0.25em;
    }
    .reset:disabled {
      color: var(--text-muted);
      cursor: default;
      text-decoration: none;
    }
    .preparation {
      display: grid;
      grid-template-columns: 1fr 1.5fr;
      gap: 2rem;
    }
    .large {
      font-size: 1.35rem;
      line-height: 1.75;
      grid-template-columns: 1fr;
      gap: 0;
    }
    h2 {
      font: 1.7rem var(--font-editorial);
      margin: 1.5rem 0 0.4rem;
    }
    ul,
    ol {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    li + li {
      border-top: 1px solid var(--border);
    }
    label {
      display: flex;
      align-items: baseline;
      gap: 0.8em;
      min-height: 48px;
      padding: 0.7em 0;
      cursor: pointer;
    }
    input {
      width: 1.2em;
      height: 1.2em;
      min-height: 0;
      flex: none;
      margin: 0;
      align-self: flex-start;
      position: relative;
      top: 0.25em;
      accent-color: var(--action);
      cursor: pointer;
    }
    span {
      white-space: pre-wrap;
    }
    small {
      display: block;
      color: var(--action);
      font-weight: 800;
      font-size: 0.85em;
    }
    :checked + span {
      color: var(--text-muted);
      text-decoration: line-through;
    }
    @media (max-width: 650px) {
      .preparation {
        grid-template-columns: 1fr;
        gap: 0;
      }
    }
  `,
})
export class RecipePreparationComponent {
  readonly recipe = input.required<Preparation>();
  readonly large = signal(false);
  readonly total = computed(() => this.recipe().ingredients.length + this.recipe().instructions.length);
  readonly done = linkedSignal({ source: this.recipe, computation: () => new Set<number>() });
  toggle(index: number): void {
    const selected = new Set(this.done());
    if (selected.has(index)) selected.delete(index);
    else selected.add(index);
    this.done.set(selected);
  }
  reset(): void {
    this.done.set(new Set<number>());
  }
}
