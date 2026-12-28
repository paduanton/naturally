import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import {
  IngredientInput,
  InstructionInput,
  list,
  parseRecipe,
  parseRecipeDetail,
  parseRecipePage,
  RecipeInput,
  RecipeQuery,
  record,
  text,
} from '../domain/recipe';

function expectedRecipe<T extends { id: number }>(id: number, recipe: T): T {
  if (recipe.id !== id) throw new Error('Receita divergente da solicitada.');
  return recipe;
}

@Injectable({ providedIn: 'root' })
export class RecipeApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(RUNTIME_CONFIG).apiBasePath;
  list(query: RecipeQuery = {}) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query))
      if (value !== '' && value !== undefined) params = params.set(key, String(value));
    return this.http.get<unknown>(`${this.base}/recipes`, { params }).pipe(map(parseRecipePage));
  }
  detail(id: number) {
    return this.http
      .get<unknown>(`${this.base}/recipes/${id}`)
      .pipe(map((value) => expectedRecipe(id, parseRecipeDetail(record(value)['data']))));
  }
  options(kind: 'categories' | 'meal-types') {
    return this.http
      .get<unknown>(`${this.base}/recipes/${kind}`)
      .pipe(map((value) => list(record(value)['data'], text)));
  }
  async create(input: RecipeInput) {
    return parseRecipe(record(await this.write('POST', '/recipes', input))['data']);
  }
  async update(id: number, input: RecipeInput) {
    const recipe = parseRecipe(record(await this.write('PATCH', `/recipes/${id}`, input))['data']);
    return expectedRecipe(id, recipe);
  }
  remove(id: number) {
    return this.write('DELETE', `/recipes/${id}`, {});
  }
  ingredients(id: number, ingredients: IngredientInput[]) {
    return this.write('PUT', `/recipes/${id}/ingredients`, { ingredients });
  }
  instructions(id: number, instructions: InstructionInput[]) {
    return this.write('PUT', `/recipes/${id}/instructions`, { instructions });
  }
  tags(id: number, tags: string[]) {
    return this.write('PUT', `/recipes/${id}/tags`, { tags });
  }
  private async write(method: string, path: string, body: unknown): Promise<unknown> {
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
