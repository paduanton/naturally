import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { RecipeApi } from '../app/features/recipes/data-access/recipe-api';
import { RecipeDirectoryPage } from '../app/features/recipes/presentation/recipe-directory.page';
import { RecipeEditorPage } from '../app/features/recipes/presentation/recipe-editor.page';
import { recipeEditorGuard } from '../app/features/recipes/application/recipe-editor.guard';
import { RecipeDetailPage } from '../app/features/recipes/presentation/recipe-detail.page';
import { RecipeCardComponent } from '../app/features/recipes/presentation/recipe-card.component';
import { SessionStore } from '../app/features/identity/application/session-store';
import { MediaApi } from '../app/features/media/data-access/media-api';
import { CommunityApi } from '../app/features/community/data-access/community-api';
import { RecipeDetail } from '../app/features/recipes/domain/recipe';

export const example: RecipeDetail = {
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
  youtube_video_url: null,
  notes: null,
  created_at: '2026-12-01T12:00:00Z',
  updated_at: '2026-12-01T12:00:00Z',
  ingredients: [{ position: 1, measure: '1 xícara', description: 'arroz' }],
  instructions: [{ position: 1, description: 'Cozinhe.' }],
  tags: ['caseiro'],
};
describe('recipe presentation journeys', () => {
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>,
    query: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({}));
    query = new BehaviorSubject(convertToParamMap({}));
    api = {
      list: vi
        .fn()
        .mockReturnValue(of({ data: [example], meta: { page: 1, per_page: 12, has_more: false } })),
      options: vi.fn().mockReturnValue(of(['other'])),
      detail: vi.fn().mockReturnValue(of(example)),
      create: vi.fn().mockResolvedValue(example),
      update: vi.fn().mockResolvedValue(example),
      ingredients: vi.fn().mockResolvedValue(undefined),
      instructions: vi.fn().mockResolvedValue(undefined),
      tags: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: RecipeApi, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: params, queryParamMap: query, snapshot: { paramMap: params.value } },
        },
        { provide: SessionStore, useValue: { account: signal({ id: 2 }) } },
        { provide: MediaApi, useValue: { images: () => of([]) } },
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
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  it('associates the mobile filter disclosure with its controls and preserves choices', () => {
    const fixture = TestBed.createComponent(RecipeDirectoryPage);
    fixture.detectChanges();
    const toggle = fixture.nativeElement.querySelector('button[aria-controls]');
    const panel = fixture.nativeElement.querySelector('#' + toggle.getAttribute('aria-controls'));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const select = panel.querySelector('select');
    select.value = 'other';
    select.dispatchEvent(new Event('change'));
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.form.controls.category.value).toBe('other');
  });
  it('renders real cards with detail and author links', () => {
    const fixture = TestBed.createComponent(RecipeCardComponent);
    fixture.componentRef.setInput('recipe', example);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('30 min');
    expect(fixture.nativeElement.querySelector('h2 a').getAttribute('href')).toBe('/recipes/1');
    expect(fixture.nativeElement.querySelector('.author').getAttribute('href')).toBe('/people/anacozinha');
  });
  it('reads filters from the URL, appends pages and prevents duplicate loading', () => {
    query.next(
      convertToParamMap({
        q: 'arroz',
        category: 'other',
        meal_type: 'lunch',
        sort: 'title',
        author_id: '2',
        tag: 'caseiro',
      }),
    );
    api['list']!.mockReturnValueOnce(
      of({ data: [example], meta: { page: 1, per_page: 12, has_more: true } }),
    ).mockReturnValueOnce(
      of({ data: [{ ...example, id: 3 }], meta: { page: 2, per_page: 12, has_more: false } }),
    );
    const fixture = TestBed.createComponent(RecipeDirectoryPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    expect(page.form.controls.q.value).toBe('arroz');
    expect(api['list']).toHaveBeenCalledWith(expect.objectContaining({ author_id: 2, tag: 'caseiro' }));
    page.busy.set(true);
    page.more();
    expect(api['list']).toHaveBeenCalledTimes(1);
    page.busy.set(false);
    page.more();
    expect(page.recipes().map((r) => r.id)).toEqual([1, 3]);
    page.more();
    expect(api['list']).toHaveBeenCalledTimes(2);
    void page.search();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { ...page.form.getRawValue(), author_id: 2, tag: 'caseiro' },
        replaceUrl: true,
      }),
    );
  });
  it('debounces search and cancels stale requests without presenting an error', async () => {
    vi.useFakeTimers();
    const stale = new Subject<never>();
    api['list']!.mockReturnValueOnce(stale);
    const page = TestBed.createComponent(RecipeDirectoryPage).componentInstance;
    expect(page.busy()).toBe(true);
    query.next(convertToParamMap({ q: 'novo' }));
    expect(stale.observed).toBe(false);
    expect(page.busy()).toBe(false);
    page.form.controls.q.setValue('feijão');
    await vi.advanceTimersByTimeAsync(299);
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledOnce();
    page.form.controls.q.setValue('feijão');
    await vi.advanceTimersByTimeAsync(300);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledOnce();
  });
  it('presents empty, failed query and failed reference data distinctly', () => {
    api['list']!.mockReturnValueOnce(of({ data: [], meta: { page: 1, per_page: 12, has_more: false } }));
    const fixture = TestBed.createComponent(RecipeDirectoryPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ainda não encontramos');
    api['list']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    fixture.componentInstance.reload();
    expect(fixture.componentInstance.problem()?.status).toBe(503);
    api['options']!.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 503 })));
    const second = TestBed.createComponent(RecipeDirectoryPage);
    expect(second.componentInstance.problem()?.status).toBe(503);
  });
  function validEditor() {
    const fixture = TestBed.createComponent(RecipeEditorPage);
    const page = fixture.componentInstance;
    page.form.patchValue({ title: 'Arroz', description: 'Arroz caseiro', tags: ' caseiro, almoço, ' });
    page.ingredients.at(0).setValue({ measure: '1 xícara', description: 'arroz' });
    page.instructions.at(0).setValue({ description: 'Cozinhe' });
    return { fixture, page };
  }
  it('validates before saving and preserves partial saves for retry without duplicate creation', async () => {
    const { page } = validEditor();
    page.form.controls.title.setValue('');
    await page.save();
    expect(page.submitted()).toBe(true);
    expect(api['create']).not.toHaveBeenCalled();
    page.form.controls.title.setValue('Arroz');
    api['instructions']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await page.save();
    expect(page.id()).toBe(1);
    expect(page.completed()).toEqual(['informações', 'ingredientes']);
    expect(page.hasUnsavedChanges()).toBe(true);
    expect(page.problem()?.status).toBe(503);
    await page.save();
    expect(api['create']).toHaveBeenCalledOnce();
    expect(api['update']).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ cooking_time_seconds: 1800, notes: null }),
    );
    expect(api['tags']).toHaveBeenCalledWith(1, ['caseiro', 'almoço']);
    expect(page.completed()).toEqual(['informações', 'ingredientes', 'preparo', 'tags']);
    expect(page.hasUnsavedChanges()).toBe(false);
  });
  it('limits collections and tags and guards unsaved navigation', async () => {
    const { page } = validEditor();
    for (let i = 0; i < 101; i++) {
      page.addIngredient();
      page.addInstruction();
    }
    expect(page.ingredients.length).toBe(100);
    expect(page.instructions.length).toBe(100);
    page.ingredients.clear();
    page.instructions.clear();
    page.form.controls.tags.setValue('a'.repeat(101));
    await page.save();
    expect(page.problem()?.status).toBe(422);
    page.form.controls.tags.setValue(Array.from({ length: 101 }, (_, i) => String(i)).join(','));
    await page.save();
    expect(api['create']).not.toHaveBeenCalled();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const invokeGuard = () => recipeEditorGuard(page, {} as never, {} as never, {} as never);
    expect(invokeGuard()).toBe(false);
    confirm.mockReturnValue(true);
    expect(invokeGuard()).toBe(true);
    page.form.markAsPristine();
    expect(invokeGuard()).toBe(true);
    page.busy.set(true);
    await page.save();
    expect(page.hasUnsavedChanges()).toBe(true);
    page.busy.set(false);
    page.loading.set(true);
    await page.save();
    expect(api['create']).not.toHaveBeenCalled();
  });
  it.each([false, true])('loads existing recipe without corrupting nullable values (%s)', async (nonNull) => {
    Object.defineProperty(TestBed.inject(ActivatedRoute).snapshot, 'paramMap', {
      value: convertToParamMap({ id: '1' }),
      configurable: true,
    });
    api['detail']!.mockReturnValue(
      of({
        ...example,
        notes: nonNull ? 'Nota' : null,
        youtube_video_url: nonNull ? 'https://youtu.be/test' : null,
      }),
    );
    const fixture = TestBed.createComponent(RecipeEditorPage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    fixture.detectChanges();
    expect(page.form.controls.minutes.value).toBe(30);
    expect(page.ingredients.at(0).value.measure).toBe('1 xícara');
    expect(page.form.controls.notes.value).toBe(nonNull ? 'Nota' : '');
    expect(page.form.pristine).toBe(true);
    await page.save();
    expect(api['update']).toHaveBeenCalledOnce();
  });
  it('shows a failed edit load without trying to save while loading', async () => {
    Object.defineProperty(TestBed.inject(ActivatedRoute).snapshot, 'paramMap', {
      value: convertToParamMap({ id: '1' }),
      configurable: true,
    });
    api['detail']!.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    const fixture = TestBed.createComponent(RecipeEditorPage);
    await fixture.whenStable();
    expect(fixture.componentInstance.problem()?.status).toBe(404);
    expect(fixture.componentInstance.loading()).toBe(false);
  });
  it('loads recipe details and requires explicit delete confirmation', async () => {
    params.next(convertToParamMap({ id: '1' }));
    const fixture = TestBed.createComponent(RecipeDetailPage);
    fixture.detectChanges();
    await fixture.whenStable();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Ingredientes');
    await page.remove();
    expect(api['remove']).not.toHaveBeenCalled();
    page.confirmDelete.set(true);
    page.removing.set(true);
    await page.remove();
    page.removing.set(false);
    api['remove']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 403 }));
    await page.remove();
    expect(page.problem()?.status).toBe(403);
    await page.remove();
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/recipes');
    page.recipe.set(null);
    await page.remove();
    expect(api['remove']).toHaveBeenCalledTimes(2);
  });
  it('clears the old detail and confirmation on navigation or missing recipe', () => {
    const fixture = TestBed.createComponent(RecipeDetailPage);
    fixture.componentInstance.confirmDelete.set(true);
    api['detail']!.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    params.next(convertToParamMap({ id: '999' }));
    expect(fixture.componentInstance.recipe()).toBeNull();
    expect(fixture.componentInstance.confirmDelete()).toBe(false);
    expect(fixture.componentInstance.problem()?.status).toBe(404);
  });
});
