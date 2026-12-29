import { RECIPES_ONLY } from '../app/core/runtime-config';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { CommunityApi } from '../app/features/community/data-access/community-api';
import { PeoplePage } from '../app/features/community/presentation/people.page';
import { CollectionsPage } from '../app/features/community/presentation/collections.page';
import { ReportPage } from '../app/features/community/presentation/report.page';
import { RecipeCommunityComponent } from '../app/features/community/presentation/recipe-community.component';
import { RecipeApi } from '../app/features/recipes/data-access/recipe-api';
import { SessionStore } from '../app/features/identity/application/session-store';
import { MediaApi } from '../app/features/media/data-access/media-api';
const person = { id: 2, name: 'Ana', username: 'anacozinha' };
const comment = {
  id: 1,
  author_id: 3,
  parent_id: null,
  description: 'Muito bom!',
  created_at: '2026-12-01T12:00:00Z',
};
const recipe = {
  id: 1,
  title: 'Arroz caseiro',
  description: 'Receita caseira.',
  cooking_time_seconds: 60,
  yields: '2.00',
  meal_type: 'lunch',
  author: person,
};
describe('community journeys', () => {
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>,
    query: BehaviorSubject<ReturnType<typeof convertToParamMap>>,
    account: ReturnType<typeof signal<{ id: number } | null>>;
  let api: Record<string, ReturnType<typeof vi.fn>>, recipes: Record<string, ReturnType<typeof vi.fn>>;
  let recipesOnly: boolean;
  beforeEach(() => {
    recipesOnly = false;
    params = new BehaviorSubject(convertToParamMap({}));
    query = new BehaviorSubject(convertToParamMap({}));
    account = signal<{ id: number } | null>({ id: 3 });
    api = {
      people: vi
        .fn()
        .mockReturnValue(of({ data: [person], meta: { page: 1, per_page: 20, has_more: false } })),
      profile: vi.fn().mockReturnValue(of(person)),
      connections: vi.fn().mockReturnValue(of({ data: [], page: 1, per_page: 20 })),
      follow: vi.fn().mockResolvedValue(undefined),
      favorites: vi.fn().mockReturnValue(of({ data: [1], page: 1, per_page: 12 })),
      rankings: vi
        .fn()
        .mockReturnValue(of({ data: [{ recipe_id: 1, total: 2, score: 2 }], page: 1, per_page: 12 })),
      report: vi.fn().mockResolvedValue(undefined),
      comments: vi
        .fn()
        .mockReturnValue(of({ data: [comment], meta: { page: 1, per_page: 20, has_more: false } })),
      ratings: vi.fn().mockReturnValue(of({ data: [], page: 1, per_page: 20 })),
      relation: vi.fn().mockResolvedValue(undefined),
      rate: vi.fn().mockResolvedValue(undefined),
      removeRating: vi.fn().mockResolvedValue(undefined),
      comment: vi.fn().mockResolvedValue(undefined),
      removeComment: vi.fn().mockResolvedValue(undefined),
    };
    recipes = { detail: vi.fn().mockReturnValue(of(recipe)) };
    TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideRouter([]),
        { provide: RECIPES_ONLY, useFactory: () => recipesOnly },
        { provide: ActivatedRoute, useValue: { paramMap: params, queryParamMap: query } },
        { provide: CommunityApi, useValue: api },
        { provide: RecipeApi, useValue: recipes },
        { provide: SessionStore, useValue: { account } },
        { provide: MediaApi, useValue: { images: () => of([]) } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => vi.restoreAllMocks());
  it('keeps public author profiles without media or relationship requests on the versioned server', async () => {
    recipesOnly = true;
    params.next(convertToParamMap({ username: person.username }));
    const fixture = TestBed.createComponent(PeoplePage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(person.name);
    expect(fixture.nativeElement.textContent).not.toContain('Seguidores');
    expect(fixture.nativeElement.querySelector('nat-image-gallery')).toBeNull();
    expect(api['connections']).not.toHaveBeenCalled();
  });
  it('loads a searchable directory and appends only the requested next page', async () => {
    query.next(convertToParamMap({ q: 'Ana' }));
    const fixture = TestBed.createComponent(PeoplePage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain(person.name);
    expect(api['people']).toHaveBeenCalledExactlyOnceWith('Ana', 1);
    await page.search();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { q: 'Ana' } }),
    );
    page.more();
    expect(api['people']).toHaveBeenCalledOnce();
    page.hasMore.set(true);
    api['people']!.mockReturnValueOnce(
      of({ data: [{ ...person, id: 4 }], meta: { page: 2, per_page: 20, has_more: false } }),
    );
    page.more();
    page.more();
    await fixture.whenStable();
    expect(page.people().map((item) => item.id)).toEqual([2, 4]);
  });
  it('retries the missing directory page for the submitted search and ignores overlapping entries', async () => {
    query.next(convertToParamMap({ q: 'Ana' }));
    const fixture = TestBed.createComponent(PeoplePage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    page.hasMore.set(true);
    page.query = 'editei sem enviar';
    api['people']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    page.more();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.people()).toEqual([person]);
    api['people']!.mockReturnValueOnce(
      of({
        data: [person, { ...person, id: 4, username: 'outra' }],
        meta: { page: 2, per_page: 20, has_more: false },
      }),
    );
    fixture.nativeElement.querySelector('nat-notice button').click();
    await fixture.whenStable();
    expect(api['people']!.mock.calls).toEqual([
      ['Ana', 1],
      ['Ana', 2],
      ['Ana', 2],
    ]);
    expect(page.people().map((p) => p.id)).toEqual([2, 4]);
  });
  it('keeps a slow follow result from affecting another profile or its pending list', async () => {
    params.next(convertToParamMap({ username: person.username }));
    const fixture = TestBed.createComponent(PeoplePage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    let finish!: () => void;
    api['follow']!.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    const action = page.follow(true);
    const later = new Subject<typeof person>();
    api['profile']!.mockReturnValueOnce(later);
    page.mutual = true;
    params.next(convertToParamMap({ username: 'nova' }));
    finish();
    await action;
    expect(page.message()).toBe('');
    expect(page.busy()).toBe(true);
    later.next({ ...person, id: 4, username: 'nova' });
    await fixture.whenStable();
    expect(api['connections']).toHaveBeenLastCalledWith(4, 'followers', 1, undefined);
  });
  it('drops mutual results and pending follows when the viewer changes', async () => {
    params.next(convertToParamMap({ username: person.username }));
    const f = TestBed.createComponent(PeoplePage);
    await f.whenStable();
    const page = f.componentInstance;
    page.mutual = true;
    page.selectConnection('friends');
    await f.whenStable();
    let fail!: (reason: unknown) => void;
    api['follow']!.mockReturnValueOnce(new Promise<void>((_, reject) => (fail = reject)));
    const writing = page.follow(true);
    account.set(null);
    f.detectChanges();
    fail(new HttpErrorResponse({ status: 403 }));
    await writing;
    await f.whenStable();
    expect(page.error()).toBe('');
    expect(page.mutual).toBe(false);
    expect(api['connections']).toHaveBeenLastCalledWith(2, 'friends', 1, undefined);
  });
  it('loads public connections, mutual connections and explicit follow/unfollow', async () => {
    params.next(convertToParamMap({ username: 'anacozinha' }));
    const fixture = TestBed.createComponent(PeoplePage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(page.profile()).toEqual(person);
    page.mutual = true;
    page.selectConnection('friends');
    await fixture.whenStable();
    expect(api['connections']).toHaveBeenLastCalledWith(2, 'friends', 1, 3);
    await page.follow(true);
    expect(page.message()).toContain('agora segue');
    await page.follow(false);
    expect(page.message()).toContain('deixou de seguir');
    api['follow']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 422 }));
    await page.follow(true);
    expect(page.error()).not.toBe('');
    page.busy.set(true);
    await page.follow(true);
    page.busy.set(false);
    page.profile.set(null);
    await page.follow(true);
    expect(api['follow']).toHaveBeenCalledTimes(3);
  });
  it('keeps newer directory results when an earlier request fails or finishes late', async () => {
    const stale = new Subject<never>();
    api['people']!.mockReturnValueOnce(stale);
    const fixture = TestBed.createComponent(PeoplePage);
    query.next(convertToParamMap({ q: 'novo' }));
    await fixture.whenStable();
    stale.error(new HttpErrorResponse({ status: 503 }));
    await fixture.whenStable();
    expect(api['people']).toHaveBeenLastCalledWith('novo', 1);
    expect(fixture.componentInstance.people()).toEqual([person]);
    expect(fixture.componentInstance.error()).toBe('');
    api['people']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    fixture.componentInstance.reload();
    await fixture.whenStable();
    expect(fixture.componentInstance.error()).not.toBe('');
  });
  it('ignores stale profile responses and appends connection pages', async () => {
    params.next(convertToParamMap({ username: 'old' }));
    const stale = new Subject<typeof person>();
    api['profile']!.mockReturnValueOnce(stale);
    const fixture = TestBed.createComponent(PeoplePage);
    params.next(convertToParamMap({ username: 'new' }));
    await fixture.whenStable();
    stale.next({ ...person, id: 99 });
    stale.complete();
    await fixture.whenStable();
    expect(fixture.componentInstance.profile()?.id).toBe(2);
    fixture.componentInstance.hasMore.set(true);
    api['connections']!.mockReturnValueOnce(of({ data: [person], page: 2, per_page: 1 }));
    fixture.componentInstance.more();
    await fixture.whenStable();
    expect(fixture.componentInstance.people()).toEqual([person]);
    expect(fixture.componentInstance.hasMore()).toBe(true);
  });
  it('hydrates favorites and rankings in order while ignoring removed recipes', async () => {
    api['favorites']!.mockReturnValueOnce(of({ data: [1, 9], page: 1, per_page: 2 }));
    recipes['detail']!.mockImplementation((id: number) =>
      id === 9 ? throwError(() => new HttpErrorResponse({ status: 404 })) : of(recipe),
    );
    const fixture = TestBed.createComponent(CollectionsPage);
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(page.recipes()).toEqual([recipe]);
    expect(page.hasMore()).toBe(true);
    api['favorites']!.mockReturnValueOnce(of({ data: [1], page: 2, per_page: 12 }));
    page.more();
    page.more();
    await fixture.whenStable();
    expect(page.recipes()).toEqual([recipe]);
    expect(recipes['detail']).toHaveBeenCalledTimes(2);
    page.more();
    for (const ranking of ['likes', 'ratings', 'downloads']) {
      params.next(convertToParamMap({ ranking }));
      await fixture.whenStable();
      expect(page.mode).toBe(ranking);
    }
    expect(api['rankings']).toHaveBeenCalledTimes(3);
  });
  it('shows hydration failures and rejects stale collection results', async () => {
    recipes['detail']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    const fixture = TestBed.createComponent(CollectionsPage);
    await fixture.whenStable();
    expect(fixture.componentInstance.error()).not.toBe('');
    const stale = new Subject<{ data: number[]; page: number; per_page: number }>();
    api['favorites']!.mockReturnValueOnce(stale);
    fixture.componentInstance.reload();
    params.next(convertToParamMap({ ranking: 'likes' }));
    await fixture.whenStable();
    stale.next({ data: [], page: 1, per_page: 12 });
    stale.complete();
    await fixture.whenStable();
    expect(fixture.componentInstance.recipes()).toEqual([recipe]);
  });
  it('validates contact fields for guests and excludes identity overrides for signed-in feedback', async () => {
    account.set(null);
    const fixture = TestBed.createComponent(ReportPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    await page.submit();
    expect(api['report']).not.toHaveBeenCalled();
    page.form.patchValue({ title: 'Sugestão', description: 'Uma melhoria na aplicação.' });
    await page.submit();
    expect(page.error()).toContain('Confira');
    page.form.patchValue({ reporter_name: 'Pessoa', email: 'pessoa@example.test' });
    await page.submit();
    expect(api['report']).toHaveBeenCalledWith(
      expect.objectContaining({ reporter_name: 'Pessoa', email: 'pessoa@example.test' }),
    );
    expect(page.success()).toBe(true);
    account.set({ id: 3 });
    fixture.detectChanges();
    await fixture.whenStable();
    page.form.patchValue({ title: 'Sugestão', description: 'Uma melhoria na aplicação.' });
    api['report']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await page.submit();
    expect(api['report']).toHaveBeenLastCalledWith({
      title: 'Sugestão',
      description: 'Uma melhoria na aplicação.',
      category: 'suggestion',
    });
    expect(page.success()).toBe(false);
    expect(page.error()).not.toBe('');
    page.busy.set(true);
    await page.submit();
    expect(api['report']).toHaveBeenCalledTimes(2);
  });
  async function discussion() {
    const fixture = TestBed.createComponent(RecipeCommunityComponent);
    fixture.componentRef.setInput('recipe', 1);
    fixture.componentRef.setInput('author', 2);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }
  it('supports comment replies, edits, removal and explicit rating/relation writes', async () => {
    const fixture = await discussion(),
      page = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Muito bom!');
    await page.comment();
    expect(api['comment']).not.toHaveBeenCalled();
    page.replyTo(comment);
    expect(page.parent).toBe(1);
    page.description = ' Resposta ';
    await page.comment();
    expect(api['comment']).toHaveBeenCalledWith(1, 'Resposta', 1, undefined);
    expect(page.description).toBe('');
    page.edit(comment);
    expect(page.editing).toBe(1);
    await page.comment();
    expect(api['comment']).toHaveBeenLastCalledWith(1, comment.description, null, 1);
    await page.removeComment(1);
    expect(api['removeComment']).toHaveBeenCalledWith(1, 1);
    await page.rate();
    expect(api['rate']).toHaveBeenCalledWith(1, 5, false, null);
    page.review = ' Bom ';
    page.madeIt = true;
    await page.rate();
    expect(api['rate']).toHaveBeenLastCalledWith(1, 5, true, 'Bom');
    await page.removeRating();
    await page.relation('likes', true);
    await page.relation('favorites', false);
    expect(api['relation']).toHaveBeenLastCalledWith('favorites', 1, false);
    expect(page.message()).toContain('confirmada');
  });
  it('paginates comments and ratings and retains editor input after failed writes', async () => {
    const fixture = await discussion(),
      page = fixture.componentInstance;
    api['comments']!.mockReturnValueOnce(
      of({ data: [{ ...comment, id: 2 }], meta: { page: 2, per_page: 20, has_more: false } }),
    );
    await page.moreComments();
    expect(page.comments()).toHaveLength(2);
    api['ratings']!.mockReturnValueOnce(
      of({
        data: [{ id: 1, author_id: 3, value: 5, made_it: true, description: 'Ótimo' }],
        page: 2,
        per_page: 1,
      }),
    );
    await page.moreRatings();
    expect(page.ratingsMore()).toBe(true);
    page.description = 'Texto preservado';
    api['comment']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 419 }));
    await page.comment();
    expect(page.description).toBe('Texto preservado');
    expect(page.error()).not.toBe('');
    page.busy.set(true);
    await page.relation('likes', true);
    expect(api['relation']).not.toHaveBeenCalled();
  });
  it('shows read errors and ignores old recipe discussions after input change', async () => {
    api['comments']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    const fixture = await discussion();
    expect(fixture.componentInstance.commentFeed.error()).toContain('indisponível');
    const stale = new Subject<never>();
    api['comments']!.mockReturnValueOnce(stale);
    fixture.componentRef.setInput('recipe', 2);
    fixture.detectChanges();
    fixture.componentRef.setInput('recipe', 3);
    fixture.detectChanges();
    await fixture.whenStable();
    stale.error(new HttpErrorResponse({ status: 404 }));
    await fixture.whenStable();
    expect(fixture.componentInstance.comments()).toEqual([comment]);
  });
});
