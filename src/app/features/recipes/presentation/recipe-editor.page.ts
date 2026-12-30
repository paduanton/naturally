import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { SessionStore } from '../../identity/application/session-store';
import { AbstractControl, FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { RecipeApi } from '../data-access/recipe-api';
import {
  categoryLabels,
  mealLabels,
  RecipeInput,
  recipeDraftIssue,
  recipeDuration,
  recipeServings,
  validVideoUrl,
} from '../domain/recipe';
import { RecipePreparationComponent } from './recipe-preparation.component';
import { ApiProblem, toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { RetryGate } from '../../../core/retry-gate';
type SaveStep = 'informações' | 'ingredientes' | 'preparo' | 'tags';
@Component({
  selector: 'nat-recipe-editor',
  providers: [RetryGate],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonDirective, NoticeComponent, RecipePreparationComponent],
  host: { '(window:beforeunload)': 'warnBeforeUnload($event)' },
  template: `@if (sameAuthor() && (loading() || loadFailed())) {
      <section class="editor">
        <a routerLink="/recipes">← Explorar receitas</a>
        <h1>Editar receita</h1>
        @if (loading()) {
          <p role="status">Carregando receita…</p>
        } @else if (problem(); as error) {
          <nat-notice [message]="error.message" [reference]="error.correlationId">
            @if (error.status !== 404 && error.status !== 403) {
              <button natButton tone="secondary" [disabled]="gate.blocked()" (click)="retryLoad()">
                Tentar carregar a receita
              </button>
            }
          </nat-notice>
        }
      </section>
    } @else if (sameAuthor()) {
      <section class="editor">
        <a routerLink="/recipes">← Explorar receitas</a>
        <p class="eyebrow">DA SUA COZINHA PARA A NOSSA MESA</p>
        <h1>{{ id() ? 'Editar receita' : 'Compartilhar receita' }}</h1>
        <p>
          O salvamento acontece por etapas. Após a criação, a receita fica pública mesmo enquanto ingredientes
          e preparo são salvos.
        </p>
        @if (problem(); as error) {
          <nat-notice [message]="error.message" [reference]="error.correlationId">
            @if (creationUncertain()) {
              <a
                routerLink="/recipes"
                [queryParams]="{ author_id: activeId() }"
                target="_blank"
                rel="noopener noreferrer"
              >
                Conferir minhas receitas em outra aba
              </a>
              <button type="button" natButton tone="secondary" (click)="allowNewAttempt()">
                Conferi e quero tentar criar de novo
              </button>
            }
          </nat-notice>
        }
        @if (completed().length) {
          <p role="status">Etapas confirmadas: {{ completed().join(', ') }}.</p>
        }
        @if (id()) {
          <p>
            <a [routerLink]="['/recipes', id()]">Ver receita salva #{{ id() }}</a>
          </p>
        }
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <fieldset [disabled]="blocked()">
            <legend>Sobre a receita</legend>
            <label>Título<input formControlName="title" maxlength="255" required /></label
            ><label
              >Descrição<textarea
                formControlName="description"
                rows="3"
                maxlength="65535"
                required
              ></textarea>
            </label>
            <div class="columns">
              <label
                >Tempo de preparo (minutos)<input
                  type="number"
                  formControlName="minutes"
                  min="0"
                  max="71582788"
                  step="1"
                  required /></label
              ><label
                >Porções<input
                  type="number"
                  formControlName="yields"
                  min="0.01"
                  max="999999.99"
                  step="0.01"
                  required /></label
              ><label
                >Categoria<select formControlName="category">
                  @for (category of categories; track category) {
                    <option [value]="category">{{ categoryNames[category] }}</option>
                  }
                </select></label
              ><label
                >Refeição<select formControlName="meal_type">
                  @for (meal of meals; track meal) {
                    <option [value]="meal">{{ mealNames[meal] }}</option>
                  }
                </select></label
              ><label
                >Custo<select formControlName="cost">
                  @for (value of [1, 2, 3, 4, 5]; track value) {
                    <option [ngValue]="value">{{ value }} / 5</option>
                  }
                </select></label
              ><label
                >Dificuldade<select formControlName="complexity">
                  @for (value of [1, 2, 3, 4, 5]; track value) {
                    <option [ngValue]="value">{{ value }} / 5</option>
                  }
                </select></label
              >
            </div>
            <label
              >Vídeo no YouTube (opcional)<input
                type="url"
                formControlName="youtube_video_url"
                [attr.aria-invalid]="videoError ? 'true' : null"
                [attr.aria-describedby]="videoError ? 'video-error' : null"
                placeholder="https://www.youtube.com/watch?..."
                maxlength="2048"
            /></label>
            @if (videoError) {
              <p role="alert" id="video-error">Use um link HTTPS do YouTube ou youtu.be.</p>
            }
            <label
              >Observações (opcional)<textarea formControlName="notes" rows="3" maxlength="65535"></textarea>
            </label>
          </fieldset>
          <fieldset [disabled]="blocked()">
            <legend>Ingredientes</legend>
            <div formArrayName="ingredients">
              @for (group of ingredients.controls; track group; let i = $index) {
                <div [formGroup]="group" class="ingredient">
                  <label
                    >Medida {{ i + 1
                    }}<input
                      formControlName="measure"
                      maxlength="100"
                      required
                      placeholder="1 xícara" /></label
                  ><label
                    >Ingrediente {{ i + 1 }}<input formControlName="description" required placeholder="arroz"
                  /></label>
                  <div class="actions">
                    <button
                      type="button"
                      [attr.aria-disabled]="$first"
                      [attr.aria-label]="'Subir ingrediente ' + (i + 1)"
                      (click)="move(ingredients, i, -1)"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      [attr.aria-disabled]="$last"
                      [attr.aria-label]="'Descer ingrediente ' + (i + 1)"
                      (click)="move(ingredients, i, 1)"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      (click)="ingredients.removeAt(i); form.markAsDirty()"
                      [attr.aria-label]="'Remover ingrediente ' + (i + 1)"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              }
            </div>
            <button
              natButton
              tone="secondary"
              type="button"
              (click)="addIngredient()"
              [disabled]="ingredients.length >= 100"
            >
              Adicionar ingrediente
            </button>
          </fieldset>
          <fieldset [disabled]="blocked()">
            <legend>Preparo</legend>
            <div formArrayName="instructions">
              @for (group of instructions.controls; track group; let i = $index) {
                <div [formGroup]="group" class="instruction">
                  <label
                    >Passo {{ i + 1 }}<textarea formControlName="description" rows="3" required></textarea>
                  </label>
                  <div class="actions">
                    <button
                      type="button"
                      [attr.aria-disabled]="$first"
                      [attr.aria-label]="'Subir passo ' + (i + 1)"
                      (click)="move(instructions, i, -1)"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      [attr.aria-disabled]="$last"
                      [attr.aria-label]="'Descer passo ' + (i + 1)"
                      (click)="move(instructions, i, 1)"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      (click)="instructions.removeAt(i); form.markAsDirty()"
                      [attr.aria-label]="'Remover passo ' + (i + 1)"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              }
            </div>
            <button
              natButton
              tone="secondary"
              type="button"
              (click)="addInstruction()"
              [disabled]="instructions.length >= 100"
            >
              Adicionar passo</button
            ><label
              >Tags separadas por vírgula<input formControlName="tags" placeholder="caseiro, almoço, família"
            /></label>
          </fieldset>
          @if (submitted() && form.invalid) {
            <p role="alert">Confira os campos obrigatórios e os limites informados antes de salvar.</p>
          }
          <span class="cdk-visually-hidden" role="status">{{ moveNotice() }}</span>
          <button
            natButton
            tone="secondary"
            type="button"
            [disabled]="blocked()"
            aria-haspopup="dialog"
            (click)="showPreview(preview)"
          >
            Prévia da receita
          </button>
          <button natButton type="submit" [disabled]="blocked() || gate.blocked() || creationUncertain()">
            {{ busy() ? 'Salvando por etapas…' : id() ? 'Salvar alterações' : 'Criar e salvar receita' }}
          </button>
        </form>
        <dialog #preview aria-label="Prévia da receita" (close)="previewData.set(null)">
          <button natButton tone="secondary" type="button" (click)="preview.close()">Voltar à edição</button>
          @if (previewData(); as data) {
            <p class="eyebrow">
              PRÉVIA LOCAL · {{ mealNames[data.meal_type] }} · {{ categoryNames[data.category] }}
            </p>
            <h2>{{ data.title || 'Receita sem título' }}</h2>
            <p>{{ data.description }}</p>
            <p>
              {{ data.time }} · {{ data.servings }} · Custo {{ data.cost }}/5 · Dificuldade
              {{ data.complexity }}/5
            </p>
            <nat-recipe-preparation [recipe]="data" />
            @if (data.notes) {
              <p class="notes">{{ data.notes }}</p>
            }
            @if (data.tags) {
              <p>Tags · {{ data.tags }}</p>
            }
          }
        </dialog>
      </section>
    } @else if (activeId()) {
      <section class="editor">
        <h1>A conta mudou</h1>
        <p role="status">
          A edição anterior foi interrompida. Confira as etapas já salvas na conta original.
        </p>
        <a routerLink="/recipes">Voltar às receitas</a>
      </section>
    }`,
  styles: `
    .editor {
      max-width: 850px;
      margin: 1rem auto;
      overflow-wrap: anywhere;
    }
    h1 {
      font: clamp(2rem, 6vw, 2.8rem) var(--font-editorial);
    }
    form,
    fieldset,
    label,
    .columns,
    .ingredient,
    .instruction,
    textarea,
    select {
      min-width: 0;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
    }
    .actions button {
      min-width: 44px;
      background: var(--surface);
      color: var(--action);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      font-weight: 700;
      cursor: pointer;
    }
    .actions button[aria-disabled='true'] {
      color: var(--text-muted);
      background: var(--background);
      cursor: default;
    }
    dialog {
      width: min(94vw, 880px);
      padding: clamp(1rem, 4vw, 2.25rem);
      border: 1px solid var(--border);
      border-radius: 1rem;
      background: var(--surface);
      color: var(--text);
      max-height: 90dvh;
      overscroll-behavior: contain;
    }
    dialog::backdrop {
      background: color-mix(in srgb, var(--text) 56%, transparent);
    }
    dialog h2 {
      font: 2.2rem var(--font-editorial);
    }
    .notes {
      white-space: pre-wrap;
    }
    fieldset {
      border: 1px solid var(--border);
      background: var(--surface);
      border-radius: 1rem;
      padding: 1.5rem;
      display: grid;
      gap: 1.25rem;
    }
    legend {
      font: 1.4rem var(--font-editorial);
      padding: 0 0.5rem;
    }
    label {
      display: grid;
      gap: 0.4rem;
      font-size: 0.9rem;
    }
    .columns {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }
    .ingredient {
      display: grid;
      grid-template-columns: 1fr 2fr auto;
      gap: 0.75rem;
      align-items: end;
      margin-bottom: 1rem;
    }
    .instruction {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.75rem;
      align-items: end;
      margin-bottom: 1rem;
    }
    button {
      min-height: 44px;
    }
    @media (max-width: 700px) {
      fieldset {
        padding: 1rem;
      }
      .columns,
      .instruction,
      .ingredient {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class RecipeEditorPage {
  private readonly session = inject(SessionStore);
  private readonly lifetime = inject(DestroyRef);
  readonly activeId = computed(() => this.session.account()?.id);
  private readonly authorId = this.activeId();
  readonly sameAuthor = computed(() => !!this.authorId && this.activeId() === this.authorId);
  private readonly api = inject(RecipeApi);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly id = signal<number | null>(null);
  readonly busy = signal(false);
  readonly loading = signal(false);
  readonly loadFailed = signal(false);
  readonly gate = inject(RetryGate);
  private readonly confirmed = new Map<SaveStep, string>();
  readonly blocked = computed(() => !this.sameAuthor() || this.busy() || this.loading() || this.loadFailed());
  readonly moveNotice = signal('');
  readonly submitted = signal(false);
  readonly problem = signal<ApiProblem | null>(null);
  readonly creationUncertain = signal(false);
  readonly completed = signal<string[]>([]);
  readonly categoryNames = categoryLabels;
  readonly mealNames = mealLabels;
  readonly categories = Object.keys(categoryLabels);
  readonly meals = Object.keys(mealLabels);
  readonly ingredients = this.fb.array([this.ingredient()]);
  readonly instructions = this.fb.array([this.instruction()]);
  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(255)]],
    description: ['', [Validators.required, Validators.maxLength(65535)]],
    minutes: [30, [Validators.required, Validators.min(0), Validators.max(71582788)]],
    yields: [2, [Validators.required, Validators.min(0.01), Validators.max(999999.99)]],
    category: ['other'],
    meal_type: ['other'],
    cost: [1],
    complexity: [1],
    youtube_video_url: [
      '',
      (control: AbstractControl<string>) => {
        const video = control.value.trim();
        return !video || validVideoUrl(video) ? null : { video: true };
      },
    ],
    notes: [''],
    ingredients: this.ingredients,
    instructions: this.instructions,
    tags: [''],
  });
  get videoError(): boolean {
    const field = this.form.controls.youtube_video_url;
    return field.touched && field.invalid;
  }
  readonly previewData = signal<
    (ReturnType<typeof this.form.getRawValue> & { time: string; servings: string }) | null
  >(null);
  constructor() {
    const id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
    if (id) {
      this.id.set(id);
      void this.load(id);
    }
  }
  private ingredient(measure = '', description = '') {
    return this.fb.group({
      measure: [measure, [Validators.required, Validators.maxLength(100)]],
      description: [description, [Validators.required, Validators.maxLength(65535)]],
    });
  }
  private instruction(description = '') {
    return this.fb.group({ description: [description, [Validators.required, Validators.maxLength(65535)]] });
  }
  addIngredient(): void {
    if (this.ingredients.length < 100) {
      this.ingredients.push(this.ingredient());
      this.form.markAsDirty();
    }
  }
  addInstruction(): void {
    if (this.instructions.length < 100) {
      this.instructions.push(this.instruction());
      this.form.markAsDirty();
    }
  }
  move<T extends AbstractControl>(items: FormArray<T>, index: number, offset: -1 | 1): void {
    const next = index + offset;
    if (next < 0 || next >= items.length) return;
    // Angular's conditional type for at() widens T in a generic FormArray.
    const item = items.at(index) as T;
    items.removeAt(index, { emitEvent: false });
    items.insert(next, item);
    items.markAsDirty();
    this.moveNotice.set(`Item movido para a posição ${next + 1} de ${items.length}.`);
  }
  showPreview(dialog: HTMLDialogElement): void {
    const value = this.form.getRawValue();
    this.previewData.set({
      ...value,
      time: this.form.controls.minutes.valid
        ? recipeDuration(Math.round(value.minutes * 60))
        : 'Tempo a definir',
      servings: this.form.controls.yields.valid ? recipeServings(String(value.yields)) : 'Porções a definir',
    });
    dialog.showModal();
  }
  warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) event.preventDefault();
  }
  retryLoad(): void {
    const id = this.id();
    if (id && this.loadFailed() && !this.gate.blocked()) void this.load(id);
  }
  private async load(id: number): Promise<void> {
    this.loading.set(true);
    this.problem.set(null);
    this.loadFailed.set(false);
    try {
      const recipe = await firstValueFrom(this.api.detail(id));
      this.form.patchValue({
        ...recipe,
        minutes: recipe.cooking_time_seconds / 60,
        yields: Number(recipe.yields),
        youtube_video_url: recipe.youtube_video_url ?? '',
        notes: recipe.notes ?? '',
        tags: recipe.tags.join(', '),
      });
      this.ingredients.clear();
      recipe.ingredients.forEach((item) =>
        this.ingredients.push(this.ingredient(item.measure, item.description)),
      );
      this.instructions.clear();
      recipe.instructions.forEach((item) => this.instructions.push(this.instruction(item.description)));
      this.form.markAsPristine();
    } catch (error) {
      this.loadFailed.set(true);
      this.showProblem(error);
    } finally {
      this.loading.set(false);
    }
  }
  hasUnsavedChanges(): boolean {
    return this.sameAuthor() && (this.busy() || this.form.dirty);
  }
  allowNewAttempt(): void {
    this.creationUncertain.set(false);
    this.problem.set(null);
  }
  async save(): Promise<void> {
    if (this.blocked() || this.gate.blocked() || this.creationUncertain()) return;
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const tags = value.tags
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const input: RecipeInput = {
      title: value.title.trim(),
      description: value.description.trim(),
      cooking_time_seconds: Math.round(value.minutes * 60),
      category: value.category as RecipeInput['category'],
      meal_type: value.meal_type as RecipeInput['meal_type'],
      yields: String(value.yields),
      cost: value.cost,
      complexity: value.complexity,
      youtube_video_url: value.youtube_video_url.trim() || null,
      notes: value.notes.trim() || null,
    };
    const message = recipeDraftIssue(input, value.ingredients, value.instructions, tags);
    if (message) {
      this.problem.set({ status: 422, message, fields: {} });
      return;
    }
    this.busy.set(true);
    this.problem.set(null);
    this.completed.set([]);
    try {
      await this.saveStep('informações', input, async () => {
        const id = this.id();
        const recipe = id ? await this.api.update(id, input) : await this.api.create(input);
        this.id.set(recipe.id);
      });
      const id = this.id();
      if (!id || !this.canContinue()) return;
      await this.saveStep('ingredientes', value.ingredients, () =>
        this.api.ingredients(id, value.ingredients),
      );
      if (!this.canContinue()) return;
      await this.saveStep('preparo', value.instructions, () => this.api.instructions(id, value.instructions));
      if (!this.canContinue()) return;
      await this.saveStep('tags', tags, () => this.api.tags(id, tags));
      if (!this.canContinue()) return;
      this.form.markAsPristine();
      this.busy.set(false);
      await this.router.navigate(['/recipes', id]);
    } catch (error) {
      this.showProblem(error, !this.id());
      this.form.markAsDirty();
    } finally {
      this.busy.set(false);
    }
  }
  private showProblem(error: unknown, creating = false): void {
    const problem = toApiProblem(error);
    if (creating && (problem.status < 400 || problem.status === 408 || problem.status >= 500)) {
      this.creationUncertain.set(true);
      problem.message =
        'Não foi possível confirmar a criação. A receita pode já estar publicada. Confira suas receitas antes de tentar de novo para evitar uma cópia.';
    }
    this.gate.accept(problem);
    this.problem.set(problem);
  }
  // Only this editor instance remembers acknowledged payloads. Invalidate the
  // old confirmation before a changed write whose outcome may be unknown.
  private async saveStep(step: SaveStep, payload: unknown, write: () => Promise<unknown>): Promise<void> {
    const snapshot = JSON.stringify(payload);
    if (this.confirmed.get(step) !== snapshot) {
      this.confirmed.delete(step);
      await write();
      this.confirmed.set(step, snapshot);
    }
    this.completed.update((steps) => [...steps, step]);
  }
  private canContinue(): boolean {
    return !this.lifetime.destroyed && this.sameAuthor();
  }
}
