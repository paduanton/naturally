import { RECIPES_ONLY } from '../app/core/runtime-config';
import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { RecipeApi } from '../app/features/recipes/data-access/recipe-api';
import { RecipeDirectoryPage } from '../app/features/recipes/presentation/recipe-directory.page';
import { RecipeEditorPage } from '../app/features/recipes/presentation/recipe-editor.page';
import { RecipeDetailPage } from '../app/features/recipes/presentation/recipe-detail.page';
import { RecipeCardComponent } from '../app/features/recipes/presentation/recipe-card.component';
import { RecipeGridComponent } from '../app/features/recipes/presentation/recipe-grid.component';
import { RecipeThumbnailComponent } from '../app/features/recipes/presentation/recipe-thumbnail.component';
import { RecipeDetail } from '../app/features/recipes/domain/recipe';
import { SessionStore } from '../app/features/identity/application/session-store';
import { MediaApi } from '../app/features/media/data-access/media-api';
import { CommunityApi } from '../app/features/community/data-access/community-api';
const recipe: RecipeDetail = {
  id: 1,
  author: { id: 2, name: 'Ana', username: 'anacozinha' },
  title: 'Arroz caseiro',
  description: 'Uma receita para compartilhar.',
  cooking_time_seconds: 1800,
  category: 'other',
  meal_type: 'lunch',
  yields: '2.00',
  cost: 1,
  complexity: 2,
  youtube_video_url: 'https://www.youtube.com/watch?v=demo',
  notes: 'Sirva quente.',
  created_at: '2026-12-01T12:00:00Z',
  updated_at: '2026-12-01T12:00:00Z',
  ingredients: [],
  instructions: [],
  tags: ['caseiro'],
};
const image = {
  id: 1,
  asset_id: 2,
  position: 1,
  thumbnail: false,
  title: null,
  alt: 'Arroz servido',
  width: 100,
  height: 100,
};
async function settle<T>(fixture: ComponentFixture<T>) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}
function button<T>(fixture: ComponentFixture<T>, name: string): HTMLButtonElement {
  const result = Array.from(
    fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
  ).find((item) => item.textContent?.trim() === name);
  if (!result) throw new Error(`Missing button ${name}`);
  return result;
}
describe('recipe DOM journeys', () => {
  it('announces displayed recipes and preserves cards while fetching the next page', () => {
    const fixture = TestBed.createComponent(RecipeGridComponent);
    const grid: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('recipes', []);
    fixture.componentRef.setInput('busy', true);
    fixture.detectChanges();
    expect(grid.querySelector('[aria-busy=true]')).not.toBeNull();
    expect(grid.querySelectorAll('.skeleton[aria-hidden=true]')).toHaveLength(3);
    expect(grid.querySelector('[role=status]')?.textContent).toContain('Carregando');
    fixture.componentRef.setInput('recipes', [recipe]);
    fixture.componentRef.setInput('positions', new Map([[recipe.id, 2]]));
    fixture.componentRef.setInput('busy', false);
    fixture.detectChanges();
    const first = grid.querySelector('nat-recipe-card');
    expect(first).not.toBeNull();
    expect(grid.textContent).toContain('2º lugar');
    expect(grid.querySelector('[role=status]')?.textContent).toContain('1 receita exibida');
    fixture.componentRef.setInput('busy', true);
    fixture.detectChanges();
    expect(grid.querySelector('.skeleton')).toBeNull();
    expect(grid.querySelector('nat-recipe-card')).toBe(first);
    fixture.componentRef.setInput('busy', false);
    fixture.componentRef.setInput('recipes', [recipe, { ...recipe, id: 2 }]);
    fixture.detectChanges();
    expect(grid.querySelector('[role=status]')?.textContent).toContain('2 receitas exibidas');
  });
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let recipesOnly: boolean;
  let media: { images: ReturnType<typeof vi.fn>; asset: ReturnType<typeof vi.fn> };
  let account: ReturnType<typeof signal<{ id: number } | null>>;
  beforeEach(() => {
    recipesOnly = false;
    api = {
      list: vi.fn().mockReturnValue(of({ data: [recipe], meta: { page: 1, per_page: 12, has_more: true } })),
      options: vi.fn().mockReturnValue(of(['other'])),
      detail: vi.fn().mockReturnValue(of(recipe)),
      create: vi.fn().mockResolvedValue(recipe),
      update: vi.fn().mockResolvedValue(recipe),
      ingredients: vi.fn().mockResolvedValue(undefined),
      instructions: vi.fn().mockResolvedValue(undefined),
      tags: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn().mockResolvedValue(undefined),
    };
    media = {
      images: vi.fn().mockReturnValue(of([])),
      asset: vi.fn((id: number) => `/api/v1/media-assets/${id}`),
    };
    account = signal<{ id: number } | null>({ id: 2 });
    TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideRouter([]),
        { provide: RECIPES_ONLY, useFactory: () => recipesOnly },
        { provide: RecipeApi, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: '1' })),
            queryParamMap: new BehaviorSubject(convertToParamMap({})),
            snapshot: { paramMap: convertToParamMap({}) },
          },
        },
        { provide: SessionStore, useValue: { account } },
        { provide: MediaApi, useValue: media },
        {
          provide: CommunityApi,
          useValue: {
            comments: () => of({ data: [], meta: { has_more: false } }),
            ratings: () => of({ data: [], per_page: 20 }),
          },
        },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });
  afterEach(() => vi.restoreAllMocks());
  it('keeps preparation and editing without unsupported media or social calls', async () => {
    recipesOnly = true;
    const editor = TestBed.createComponent(RecipeEditorPage);
    await settle(editor);
    const form = editor.componentInstance.form;
    form.patchValue({
      title: 'Arroz',
      description: 'No forno',
      youtube_video_url: 'https://example.test/video',
      ingredients: [{ description: 'arroz', measure: '1 xícara' }],
      instructions: [{ description: 'Cozinhe.' }],
      tags: 'caseiro',
    });
    await editor.componentInstance.save();
    editor.detectChanges();
    expect(editor.nativeElement.querySelector('#video-error').textContent).toContain('HTTPS');
    expect(api['create']).not.toHaveBeenCalled();
    form.controls.youtube_video_url.setValue('https://music.youtube.com:443/watch?v=demo');
    await editor.componentInstance.save();
    for (const key of ['create', 'ingredients', 'tags', 'instructions'])
      expect(api[key]).toHaveBeenCalledOnce();
    const detail = TestBed.createComponent(RecipeDetailPage);
    await settle(detail);
    expect(detail.nativeElement.querySelector('nat-recipe-preparation')).not.toBeNull();
    expect(
      detail.nativeElement.querySelector('nat-image-gallery,nat-pdf-export,nat-recipe-community'),
    ).toBeNull();
    expect(media.images).not.toHaveBeenCalled();
    expect(detail.nativeElement.textContent).toContain('Editar receita');
  });
  it('submits discovery filters and retries failed pagination through buttons', async () => {
    const fixture = TestBed.createComponent(RecipeDirectoryPage);
    await settle(fixture);
    const input = fixture.nativeElement.querySelector('input[type=search]');
    input.value = 'arroz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true }));
    await settle(fixture);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalled();
    api['list']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    button(fixture, 'Carregar mais receitas').click();
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('indisponível');
    button(fixture, 'Tentar novamente').click();
    await settle(fixture);
    expect(fixture.componentInstance.recipes()).toHaveLength(1);
  });
  it('hides a draft without a session and only resumes for the same author', async () => {
    const fixture = TestBed.createComponent(RecipeEditorPage);
    const page = fixture.componentInstance;
    await settle(fixture);
    page.form.controls.title.setValue('Receita em edição');
    page.form.markAsDirty();
    account.set(null);
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    account.set({ id: 2 });
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('input[formControlName=title]').value).toBe(
      'Receita em edição',
    );
    account.set({ id: 3 });
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('A conta mudou');
    expect(page.hasUnsavedChanges()).toBe(false);
    await page.save();
    expect(api['create']).not.toHaveBeenCalled();
  });
  it.each(['create', 'ingredients', 'instructions', 'tags'])(
    'stops saving if the session changes during %s',
    async (stage) => {
      const fixture = TestBed.createComponent(RecipeEditorPage);
      await settle(fixture);
      const page = fixture.componentInstance;
      page.form.patchValue({
        title: 'Arroz',
        description: 'Almoço',
        ingredients: [{ measure: '1 kg', description: 'Arroz' }],
        instructions: [{ description: 'Cozinhe.' }],
      });
      const order = ['create', 'ingredients', 'instructions', 'tags'];
      api[stage].mockImplementationOnce(async () => {
        account.set({ id: 3 });
        return recipe;
      });
      await page.save();
      expect(api[stage]).toHaveBeenCalledOnce();
      for (const next of order.slice(order.indexOf(stage) + 1)) expect(api[next]).not.toHaveBeenCalled();
      expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
      expect(page.busy()).toBe(false);
    },
  );
  it('adds and removes editor fields and saves the filled form from the submit event', async () => {
    const fixture = TestBed.createComponent(RecipeEditorPage);
    await settle(fixture);
    button(fixture, 'Adicionar ingrediente').click();
    button(fixture, 'Adicionar passo').click();
    await settle(fixture);
    fixture.nativeElement.querySelector('[aria-label="Remover ingrediente 2"]').click();
    fixture.nativeElement.querySelector('[aria-label="Remover passo 2"]').click();
    await settle(fixture);
    expect(fixture.componentInstance.ingredients.length).toBe(1);
    expect(fixture.componentInstance.instructions.length).toBe(1);
    for (const [selector, value] of [
      ['input[formControlName=title]', 'Arroz'],
      ['textarea[formControlName=description]', 'Arroz da família'],
      ['input[formControlName=measure]', '1 xícara'],
      ['input[formControlName=description]', 'arroz'],
      ['.instruction textarea', 'Cozinhe até ficar macio.'],
    ]) {
      const input = fixture.nativeElement.querySelector(selector!);
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true }));
    await vi.waitFor(() => expect(api['tags']).toHaveBeenCalledOnce());
    await settle(fixture);
    expect(api['create']).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Arroz', cooking_time_seconds: 1800 }),
    );
    expect(fixture.nativeElement.textContent).toContain(
      'Etapas confirmadas: informações, ingredientes, preparo, tags.',
    );
  });
  it('renders optional detail content and requires native confirmation before removal', async () => {
    const fixture = TestBed.createComponent(RecipeDetailPage);
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('ainda não foram adicionados');
    expect(fixture.nativeElement.textContent).toContain('Sirva quente.');
    expect(fixture.nativeElement.querySelector('a[target=_blank]').rel).toContain('noopener');
    button(fixture, 'Excluir receita').click();
    await settle(fixture);
    button(fixture, 'Manter receita').click();
    await settle(fixture);
    expect(api['remove']).not.toHaveBeenCalled();
    button(fixture, 'Excluir receita').click();
    await settle(fixture);
    button(fixture, 'Confirmar exclusão').click();
    await settle(fixture);
    expect(api['remove']).toHaveBeenCalledWith(1);
    account.set(null);
    await settle(fixture);
    expect(fixture.nativeElement.textContent).not.toContain('Excluir receita');
  });
  it('distinguishes a pending recipe from a missing one without exposing edit controls', async () => {
    const pending = new Subject<RecipeDetail>();
    api['detail']!.mockReturnValueOnce(pending);
    const fixture = TestBed.createComponent(RecipeDetailPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain('Abrindo a receita');
    pending.error(new HttpErrorResponse({ status: 404 }));
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('não foi encontrado');
    expect(fixture.nativeElement.textContent).not.toContain('Editar receita');
  });
  it('defers image requests until the card enters its rendered viewport block', async () => {
    const fixture = TestBed.createComponent(RecipeCardComponent);
    fixture.componentRef.setInput('recipe', recipe);
    await settle(fixture);
    expect(media.images).not.toHaveBeenCalled();
    const [block] = await fixture.getDeferBlocks();
    await block!.render(DeferBlockState.Complete);
    await settle(fixture);
    expect(media.images).toHaveBeenCalledWith('recipes', 1);
  });
  it('selects the cover asset, falls back to the first image and handles broken images accessibly', async () => {
    media.images.mockReturnValueOnce(
      of([image, { ...image, id: 2, asset_id: 3, thumbnail: true, alt: null, title: 'Capa da receita' }]),
    );
    const fixture = TestBed.createComponent(RecipeThumbnailComponent);
    fixture.componentRef.setInput('recipe', 1);
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('/api/v1/media-assets/3');
    expect(fixture.nativeElement.querySelector('img').alt).toBe('Capa da receita');
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    media.images.mockReturnValueOnce(of([image]));
    fixture.componentRef.setInput('recipe', 2);
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('img').alt).toBe('Arroz servido');
    media.images.mockReturnValueOnce(of([{ ...image, alt: null }]));
    fixture.componentRef.setInput('recipe', 3);
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('img').alt).toBe('');
  });
  it('cancels old thumbnail reads and keeps a neutral placeholder for missing or unavailable media', async () => {
    const pending = new Subject<(typeof image)[]>();
    media.images.mockReturnValueOnce(pending);
    const fixture = TestBed.createComponent(RecipeThumbnailComponent);
    fixture.componentRef.setInput('recipe', 1);
    await settle(fixture);
    media.images.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    fixture.componentRef.setInput('recipe', 2);
    await settle(fixture);
    expect(pending.observed).toBe(false);
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Receita da comunidade');
    fixture.destroy();
    expect(pending.observed).toBe(false);
  });
});
