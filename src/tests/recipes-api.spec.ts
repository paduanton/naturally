import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { Router, provideRouter } from '@angular/router';
import { routes } from '../app/app.routes';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';
import { RecipeApi } from '../app/features/recipes/data-access/recipe-api';
import {
  list,
  parseRecipe,
  parseRecipeDetail,
  parseRecipePage,
  positiveId,
  recipeDuration,
  recipeServings,
  record,
  text,
} from '../app/features/recipes/domain/recipe';
const recipe = {
  id: 1,
  author: { id: 2, name: 'Ana', username: 'anacozinha' },
  title: 'Arroz',
  description: 'Arroz caseiro',
  cooking_time_seconds: 1800,
  category: 'other',
  meal_type: 'lunch',
  yields: '2.00',
  cost: 1,
  complexity: 1,
  youtube_video_url: null,
  notes: null,
  created_at: '2026-12-01T12:00:00Z',
  updated_at: '2026-12-01T12:00:00Z',
};
const detail = {
  ...recipe,
  ingredients: [{ position: 1, measure: '1 xícara', description: 'arroz' }],
  instructions: [{ position: 1, description: 'Cozinhe.' }],
  tags: ['caseiro'],
};
describe('recipe deep links', () => {
  it('blocks unsupported deep links before loading a page in the recipes-only profile', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: RUNTIME_CONFIG, useValue: { recipesOnly: true } }],
    });
    const router = TestBed.inject(Router);
    for (const path of ['/favorites', '/reports', '/rankings/likes']) {
      await router.navigateByUrl(path);
      expect(router.routerState.snapshot.root.firstChild?.routeConfig?.path).toBe('**');
    }
    await router.navigateByUrl('/recipes/1');
    expect(router.routerState.snapshot.root.firstChild?.routeConfig?.path).toBe('recipes/:id');
  });
  it('rejects invalid ids before loading a recipe or opening the creation form', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const router = TestBed.inject(Router);
    for (const id of ['0', '01', 'abc', '-1', '1.5', '2e3', '9007199254740993']) {
      for (const suffix of ['', '/edit']) {
        await router.navigateByUrl('/recipes/' + id + suffix);
        expect(router.routerState.snapshot.root.firstChild?.routeConfig?.path).toBe('**');
      }
    }
    await router.navigateByUrl('/recipes/123');
    expect(router.routerState.snapshot.root.firstChild?.routeConfig?.path).toBe('recipes/:id');
  });
});
describe('recipe contract parsers', () => {
  it('projects metadata, detail and pagination without unknown fields', () => {
    expect(parseRecipe({ ...recipe, secret: 'discarded' })).toEqual(recipe);
    expect(parseRecipe({ ...recipe, notes: 'Note', youtube_video_url: 'https://youtu.be/test' }).notes).toBe(
      'Note',
    );
    expect(parseRecipeDetail(detail)).toEqual(detail);
    expect(
      parseRecipePage({ data: [recipe], meta: { page: 1, per_page: 12, has_more: false } }).data,
    ).toHaveLength(1);
    expect(() => parseRecipePage({ data: [], meta: { page: 1, per_page: 12, has_more: 'false' } })).toThrow();
  });
  it.each([null, [], 1])('rejects invalid objects %j', (value) => expect(() => record(value)).toThrow());
  it.each([0, -1, 1.5, '1'])('rejects invalid IDs %j', (value) => expect(() => positiveId(value)).toThrow());
  it('rejects non-lists and non-text data', () => {
    expect(() => list({}, text)).toThrow();
    expect(() => text(1)).toThrow();
  });
  it.each([
    { cooking_time_seconds: '1' },
    { cooking_time_seconds: -1 },
    { cost: '1' },
    { cost: 0 },
    { cost: 6 },
    { complexity: '1' },
    { complexity: 0 },
    { complexity: 6 },
    { yields: 2 },
    ...[
      'not a url',
      'https://[',
      'http://youtube.com/watch',
      'https://youtube.com.example.test/',
      'https://youtube.com:444/watch',
      'https://name@youtu.be/demo',
      'https://@youtu.be/demo',
      'https:///youtu.be/demo',
      'https://%79outube.com/watch',
      'https://youtu.be/a\u0001b',
      'https://youtu.be/a\u007fb',
      'https://youtu.be/a b',
      'https://youtu.be/' + 'x'.repeat(2048),
    ].map((youtube_video_url) => ({ youtube_video_url })),
    { category: 'unknown' },
    { category: '__proto__' },
    { meal_type: 'unknown' },
    { meal_type: 'toString' },
  ])('rejects malformed metadata %j', (change) =>
    expect(() => parseRecipe({ ...recipe, ...change })).toThrow(),
  );
  it.each([
    ['1.00', '1 porção'],
    ['4.00', '4 porções'],
    ['2.50', '2,5 porções'],
    ['0.25', '0,25 porções'],
  ])('formats %s servings for readers in Brazil', (quantity, result) =>
    expect(recipeServings(quantity)).toBe(result),
  );
  it.each([
    [15, '15 s'],
    [60, '1 min'],
    [3600, '1 h'],
    [3660, '1 h 1 min'],
  ])('formats %i seconds without changing the transport unit', (seconds, result) =>
    expect(recipeDuration(Number(seconds))).toBe(result),
  );
});
describe('RecipeApi', () => {
  let api: RecipeApi, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RUNTIME_CONFIG, useValue: { apiBasePath: '/api/v1' } },
      ],
    });
    api = TestBed.inject(RecipeApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('serializes only supplied filters and preserves backend pagination', async () => {
    const result = firstValueFrom(api.list({ q: '', page: 2, per_page: 12, author_id: 2, tag: undefined }));
    const request = http.expectOne((request) => request.url === '/api/v1/recipes');
    expect(request.request.params.has('q')).toBe(false);
    expect(request.request.params.get('page')).toBe('2');
    request.flush({ data: [recipe], meta: { page: 2, per_page: 12, has_more: true } });
    expect((await result).meta.has_more).toBe(true);
    const defaults = firstValueFrom(api.list());
    http.expectOne('/api/v1/recipes').flush({ data: [], meta: { page: 1, per_page: 20, has_more: false } });
    await defaults;
  });
  it('rejects incomplete recipe details', async () => {
    const request = firstValueFrom(api.detail(1));
    http.expectOne('/api/v1/recipes/1').flush({ data: recipe });
    await expect(request).rejects.toThrow();
  });
  it('loads details and reference data from exact relative endpoints', async () => {
    const result = firstValueFrom(api.detail(1));
    http.expectOne('/api/v1/recipes/1').flush({ data: detail });
    expect(await result).toEqual(detail);
    const options = firstValueFrom(api.options('categories'));
    http.expectOne('/api/v1/recipes/categories').flush({ data: ['other'] });
    expect(await options).toEqual(['other']);
  });
  it('rejects a detail for a different recipe', async () => {
    const result = firstValueFrom(api.detail(2));
    http.expectOne('/api/v1/recipes/2').flush({ data: detail });
    await expect(result).rejects.toThrow('Receita divergente');
  });
  it('performs metadata and collection writes as separate operations', async () => {
    const input = {
      title: 'Arroz',
      description: 'Caseiro',
      cooking_time_seconds: 30,
      category: 'other' as const,
      meal_type: 'lunch' as const,
      yields: '2',
      cost: 1,
      complexity: 1,
    };
    const created = api.create(input);
    const create = http.expectOne('/api/v1/recipes');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(input);
    create.flush({ data: recipe }, { status: 201, statusText: 'Created' });
    expect((await created).id).toBe(1);
    const updated = api.update(1, input);
    http.expectOne('/api/v1/recipes/1').flush({ data: recipe });
    await updated;
    const wrongRecipe = api.update(2, input);
    http.expectOne('/api/v1/recipes/2').flush({ data: recipe });
    await expect(wrongRecipe).rejects.toThrow('Receita divergente');
    for (const [operation, suffix, body] of [
      [
        () => api.ingredients(1, [{ measure: '1', description: 'arroz' }]),
        'ingredients',
        { ingredients: [{ measure: '1', description: 'arroz' }] },
      ],
      [
        () => api.instructions(1, [{ description: 'Cozinhe.' }]),
        'instructions',
        { instructions: [{ description: 'Cozinhe.' }] },
      ],
      [() => api.tags(1, ['caseiro']), 'tags', { tags: ['caseiro'] }],
    ] as const) {
      const pending = operation();
      const request = http.expectOne(`/api/v1/recipes/1/${suffix}`);
      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual(body);
      const data = suffix === 'ingredients' ? [{ ...detail.ingredients[0], measure: '1' }] : detail[suffix];
      request.flush({ data });
      await pending;
    }
    const removed = api.remove(1);
    const request = http.expectOne('/api/v1/recipes/1');
    expect(request.request.method).toBe('DELETE');
    expect(request.request.body).toEqual({});
    request.flush(null, { status: 204, statusText: 'No Content' });
    await removed;
  });
  it('requires a receipt for every ordered item and observes the HTTP status', async () => {
    for (const data of [
      [],
      [{ ...detail.ingredients[0], position: 2 }],
      [{ ...detail.ingredients[0], measure: '2 xícaras' }],
      [{ ...detail.ingredients[0], description: 'feijão' }],
      [{ position: 1, description: 'arroz' }],
    ]) {
      const write = api.ingredients(1, [{ measure: '1 xícara', description: 'arroz' }]);
      http.expectOne('/api/v1/recipes/1/ingredients').flush({ data });
      await expect(write).rejects.toThrow();
    }
    const removed = api.remove(1);
    http.expectOne('/api/v1/recipes/1').flush({ data: [] });
    await expect(removed).rejects.toThrow();
  });
  it('accepts normalized replies, detects changed instructions and does not accept unrelated tags', async () => {
    const steps = api.instructions(1, [{ description: ' Cozinhe. ' }]);
    http.expectOne('/api/v1/recipes/1/instructions').flush({ data: detail.instructions });
    await steps;
    const wrong = api.instructions(1, [{ description: 'Reserve.' }]);
    http.expectOne('/api/v1/recipes/1/instructions').flush({ data: detail.instructions });
    await expect(wrong).rejects.toThrow();
    for (const data of [['A', 'B'], ['B', 'B'], ['A'], ['A', 'C'], [1]]) {
      const save = api.tags(1, [' B ', 'A', 'B']);
      http.expectOne('/api/v1/recipes/1/tags').flush({ data });
      if (data.join() === 'A,B') await save;
      else await expect(save).rejects.toThrow();
    }
    const clear = api.tags(1, []);
    http.expectOne('/api/v1/recipes/1/tags').flush({ data: [] });
    await clear;
  });
  it.each([true, false])('renews csrf without replay on 419; renewal=%s', async (success) => {
    const result = api.tags(1, []);
    const rejected = expect(result).rejects.toMatchObject({ status: 419 });
    http.expectOne('/api/v1/recipes/1/tags').flush({}, { status: 419, statusText: 'Expired' });
    await Promise.resolve();
    http
      .expectOne('/api/v1/auth/csrf-cookie')
      .flush(null, { status: success ? 204 : 503, statusText: 'Result' });
    await rejected;
  });
  it('propagates other write errors', async () => {
    const result = api.remove(1);
    const rejected = expect(result).rejects.toMatchObject({ status: 404 });
    http.expectOne('/api/v1/recipes/1').flush({}, { status: 404, statusText: 'Not Found' });
    await rejected;
  });
});
