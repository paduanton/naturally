import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import { positiveId, record } from '../../recipes/domain/recipe';
import {
  parseComments,
  parseCommunityPage,
  parsePeoplePage,
  parsePerson,
  parseRating,
  ReportInput,
} from '../domain/community';
@Injectable({ providedIn: 'root' })
export class CommunityApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(RUNTIME_CONFIG).apiBasePath;
  people(q: string, page = 1) {
    return this.http
      .get<unknown>(`${this.base}/users`, { params: { q, page, per_page: 20, sort: 'username' } })
      .pipe(map(parsePeoplePage));
  }
  profile(username: string) {
    return this.http
      .get<unknown>(`${this.base}/users/${encodeURIComponent(username)}`)
      .pipe(map((value) => parsePerson(record(value)['data'])));
  }
  connections(id: number, connection: 'followers' | 'following' | 'friends', page = 1, other?: number) {
    return this.http
      .get<unknown>(`${this.base}/users/${id}${other ? `/mutual/${other}` : ''}/${connection}`, {
        params: { page, per_page: 20 },
      })
      .pipe(map((value) => parseCommunityPage(value, parsePerson)));
  }
  favorites(page = 1) {
    return this.http
      .get<unknown>(`${this.base}/users/me/favorites`, { params: { page, per_page: 12 } })
      .pipe(map((value) => parseCommunityPage(value, (item) => positiveId(record(item)['recipe_id']))));
  }
  rankings(kind: 'likes' | 'downloads' | 'ratings', page = 1) {
    return this.http
      .get<unknown>(`${this.base}/recipe-rankings/${kind}`, { params: { page, per_page: 12 } })
      .pipe(
        map((value) =>
          parseCommunityPage(value, (item) => {
            const v = record(item);
            if (typeof v['score'] !== 'number' || v['score'] < 0) throw new Error('Ranking inválido.');
            return {
              recipe_id: positiveId(v['recipe_id']),
              total: positiveId(v['total']),
              score: v['score'],
            };
          }),
        ),
      );
  }
  comments(recipe: number, page = 1) {
    return this.http
      .get<unknown>(`${this.base}/recipes/${recipe}/comments`, { params: { page, per_page: 20 } })
      .pipe(map(parseComments));
  }
  ratings(recipe: number, page = 1) {
    return this.http
      .get<unknown>(`${this.base}/recipes/${recipe}/ratings`, { params: { page, per_page: 20 } })
      .pipe(map((value) => parseCommunityPage(value, parseRating)));
  }
  comment(recipe: number, description: string, parent_id: number | null = null, id?: number) {
    return this.write(
      id ? 'PATCH' : 'POST',
      `/recipes/${recipe}/comments${id ? `/${id}` : ''}`,
      id ? { description } : { description, parent_id },
    );
  }
  removeComment(recipe: number, id: number) {
    return this.write('DELETE', `/recipes/${recipe}/comments/${id}`, {});
  }
  rate(recipe: number, value: number, made_it: boolean | null, description: string | null) {
    return this.write('PUT', `/recipes/${recipe}/ratings/me`, { value, made_it, description });
  }
  removeRating(recipe: number) {
    return this.write('DELETE', `/recipes/${recipe}/ratings/me`, {});
  }
  relation(kind: 'likes' | 'favorites', recipe: number, enabled: boolean) {
    return this.write(enabled ? 'PUT' : 'DELETE', `/recipes/${recipe}/${kind}/me`, {});
  }
  follow(target: number, enabled: boolean) {
    return this.write(enabled ? 'PUT' : 'DELETE', `/users/me/following/${target}`, {});
  }
  async report(input: ReportInput) {
    await firstValueFrom(this.http.get(`${this.base}/auth/csrf-cookie`));
    return this.write('POST', '/reports', input);
  }
  private async write(method: string, path: string, body: unknown) {
    try {
      return await firstValueFrom(
        this.http.request<unknown>(method, this.base + path, {
          body,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 419)
        await firstValueFrom(this.http.get(`${this.base}/auth/csrf-cookie`)).catch(() => undefined);
      throw error;
    }
  }
}
