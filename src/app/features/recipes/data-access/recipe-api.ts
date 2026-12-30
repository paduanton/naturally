import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import {
  IngredientInput,
  InstructionInput,
  list,
  parseIngredient,
  parseInstruction,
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
  async ingredients(id: number, ingredients: IngredientInput[]) {
    const response = await this.write('PUT', `/recipes/${id}/ingredients`, { ingredients });
    const items = list(record(response)['data'], parseIngredient);
    if (
      items.length !== ingredients.length ||
      items.some(
        (item, index) =>
          item.position !== index + 1 ||
          item.measure !== ingredients[index].measure.trim() ||
          item.description !== ingredients[index].description.trim(),
      )
    )
      throw new Error('Ingredientes não confirmados.');
  }
  async instructions(id: number, instructions: InstructionInput[]) {
    const response = await this.write('PUT', `/recipes/${id}/instructions`, { instructions });
    const items = list(record(response)['data'], parseInstruction);
    if (
      items.length !== instructions.length ||
      items.some(
        (item, index) =>
          item.position !== index + 1 || item.description !== instructions[index].description.trim(),
      )
    )
      throw new Error('Preparo não confirmado.');
  }
  async tags(id: number, tags: string[]) {
    const response = await this.write('PUT', `/recipes/${id}/tags`, { tags });
    const items = list(record(response)['data'], text);
    const expected = new Set(tags.map((tag) => tag.trim()));
    if (items.length !== expected.size || items.some((tag) => !expected.delete(tag)))
      throw new Error('Tags não confirmadas.');
  }
  private async write(
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    path: string,
    body: unknown,
  ): Promise<unknown> {
    try {
      const response = await firstValueFrom(
        this.http.request<unknown>(method, this.base + path, {
          body,
          observe: 'response',
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      const expected = { POST: 201, PATCH: 200, PUT: 200, DELETE: 204 };
      if (response.status !== expected[method]) throw new Error('Resposta inesperada ao salvar receita.');
      return response.body;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 419)
        await firstValueFrom(this.http.get(`${this.base}/auth/csrf-cookie`)).catch(() => undefined);
      throw error;
    }
  }
}
