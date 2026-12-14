import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';
import { CommunityApi } from '../app/features/community/data-access/community-api';
import {
  parseComment,
  parseComments,
  parseCommunityPage,
  parsePeoplePage,
  parsePerson,
  parseRating,
} from '../app/features/community/domain/community';
const person = { id: 1, name: 'Ana', username: 'anacozinha' };
const comment = {
  id: 1,
  author_id: 1,
  parent_id: null,
  description: 'Muito bom!',
  created_at: '2026-12-01T12:00:00Z',
};
const rating = { id: 1, author_id: 1, value: 5, made_it: null, description: null };
describe('community projections', () => {
  it('keeps the two pagination envelopes distinct', () => {
    expect(parsePerson(person)).toEqual(person);
    expect(parseComment(comment)).toEqual(comment);
    expect(parseComment({ ...comment, parent_id: 2 }).parent_id).toBe(2);
    expect(parseRating(rating)).toEqual(rating);
    expect(parseRating({ ...rating, made_it: true, description: 'Bom' }).made_it).toBe(true);
    expect(parseCommunityPage({ data: [person], page: 1, per_page: 20 }, parsePerson).page).toBe(1);
    expect(
      parsePeoplePage({ data: [person], meta: { page: 1, per_page: 20, has_more: false } }).data,
    ).toEqual([person]);
    expect(parseComments({ data: [comment], meta: { page: 1, per_page: 20, has_more: false } }).data).toEqual(
      [comment],
    );
  });
  it.each([{ value: '5' }, { value: 0 }, { value: 6 }, { made_it: 1 }])(
    'rejects invalid rating %j',
    (change) => expect(() => parseRating({ ...rating, ...change })).toThrow(),
  );
  it('does not fabricate has_more', () => {
    expect(() => parsePeoplePage({ data: [], meta: { page: 1, per_page: 20 } })).toThrow();
    expect(() => parseComments({ data: [], meta: { page: 1, per_page: 20 } })).toThrow();
  });
});
describe('CommunityApi', () => {
  let api: CommunityApi, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RUNTIME_CONFIG, useValue: { apiBasePath: '/api/v1' } },
      ],
    });
    api = TestBed.inject(CommunityApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('reads profiles, directory and public connections', async () => {
    const people = firstValueFrom(api.people('Ana'));
    const query = http.expectOne((req) => req.url === '/api/v1/users');
    expect(query.request.params.get('q')).toBe('Ana');
    query.flush({ data: [person], meta: { page: 1, per_page: 20, has_more: false } });
    await people;
    const profile = firstValueFrom(api.profile('ana.test'));
    http.expectOne('/api/v1/users/ana.test').flush({ data: person });
    expect(await profile).toEqual(person);
    for (const other of [undefined, 2]) {
      const result = firstValueFrom(api.connections(1, 'friends', 1, other));
      http
        .expectOne((req) => req.url === `/api/v1/users/1${other ? '/mutual/2' : ''}/friends`)
        .flush({ data: [person], page: 1, per_page: 20 });
      await result;
    }
  });
  it('reads IDs, scores, comments and ratings in their own envelopes', async () => {
    const favorite = firstValueFrom(api.favorites());
    http
      .expectOne((req) => req.url === '/api/v1/users/me/favorites')
      .flush({ data: [{ recipe_id: 3 }], page: 1, per_page: 12 });
    expect((await favorite).data).toEqual([3]);
    const ranking = firstValueFrom(api.rankings('likes'));
    http
      .expectOne((req) => req.url === '/api/v1/recipe-rankings/likes')
      .flush({ data: [{ recipe_id: 3, score: 2, total: 2 }], page: 1, per_page: 12 });
    expect((await ranking).data[0]?.score).toBe(2);
    for (const score of ['2', -1]) {
      const invalid = firstValueFrom(api.rankings('likes'));
      const reject = expect(invalid).rejects.toThrow();
      http
        .expectOne((req) => req.url.includes('rankings'))
        .flush({ data: [{ recipe_id: 1, total: 1, score }], page: 1, per_page: 12 });
      await reject;
    }
    const comments = firstValueFrom(api.comments(1));
    http
      .expectOne((req) => req.url.endsWith('/comments'))
      .flush({ data: [comment], meta: { page: 1, per_page: 20, has_more: false } });
    await comments;
    const ratings = firstValueFrom(api.ratings(1));
    http.expectOne((req) => req.url.endsWith('/ratings')).flush({ data: [rating], page: 1, per_page: 20 });
    await ratings;
  });
  it('writes exact comment, rating, relationship and feedback payloads', async () => {
    const operations: [() => Promise<unknown>, string, string, unknown][] = [
      [() => api.comment(1, 'Oi'), '/recipes/1/comments', 'POST', { description: 'Oi', parent_id: null }],
      [
        () => api.comment(1, 'Editado', null, 2),
        '/recipes/1/comments/2',
        'PATCH',
        { description: 'Editado' },
      ],
      [() => api.removeComment(1, 2), '/recipes/1/comments/2', 'DELETE', {}],
      [
        () => api.rate(1, 5, true, 'Bom'),
        '/recipes/1/ratings/me',
        'PUT',
        { value: 5, made_it: true, description: 'Bom' },
      ],
      [() => api.removeRating(1), '/recipes/1/ratings/me', 'DELETE', {}],
      [() => api.relation('likes', 1, true), '/recipes/1/likes/me', 'PUT', {}],
      [() => api.relation('favorites', 1, false), '/recipes/1/favorites/me', 'DELETE', {}],
      [() => api.follow(2, true), '/users/me/following/2', 'PUT', {}],
      [() => api.follow(2, false), '/users/me/following/2', 'DELETE', {}],
    ];
    for (const [operation, path, method, body] of operations) {
      const pending = operation();
      const request = http.expectOne('/api/v1' + path);
      expect(request.request.method).toBe(method);
      expect(request.request.body).toEqual(body);
      request.flush(null);
      await pending;
    }
    const input = { title: 'Sugestão', description: 'Mensagem de teste', category: 'suggestion' };
    const report = api.report(input);
    http.expectOne('/api/v1/auth/csrf-cookie').flush(null);
    await Promise.resolve();
    const request = http.expectOne('/api/v1/reports');
    expect(request.request.body).toEqual(input);
    request.flush({ data: { id: 1 } });
    await report;
  });
  it.each([true, false])('renews csrf without repeating community mutation (%s)', async (success) => {
    const result = api.follow(1, true);
    const rejected = expect(result).rejects.toMatchObject({ status: 419 });
    http.expectOne('/api/v1/users/me/following/1').flush({}, { status: 419, statusText: 'Expired' });
    await Promise.resolve();
    http
      .expectOne('/api/v1/auth/csrf-cookie')
      .flush(null, { status: success ? 204 : 503, statusText: 'Result' });
    await rejected;
  });
  it('propagates conflicts', async () => {
    const result = api.removeComment(1, 1);
    const rejected = expect(result).rejects.toMatchObject({ status: 409 });
    http.expectOne('/api/v1/recipes/1/comments/1').flush({}, { status: 409, statusText: 'Conflict' });
    await rejected;
  });
});
