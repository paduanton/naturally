import type { components } from '../../../generated/recipes';
export type Recipe = components['schemas']['Recipe'];
export type RecipeDetail = components['schemas']['RecipeDetail'];
export type RecipeInput = components['schemas']['RecipeCreate'];
export type IngredientInput = components['schemas']['ReplaceIngredients']['ingredients'][number];
export type InstructionInput = components['schemas']['ReplaceInstructions']['instructions'][number];
function validRecipeText(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && !trimmed.includes('\0') && new TextEncoder().encode(trimmed).length <= 65535;
}

// Validate every section before the first POST makes the recipe public.
export function recipeDraftIssue(
  input: RecipeInput,
  ingredients: IngredientInput[],
  instructions: InstructionInput[],
  tags: string[],
): string | null {
  if (!validRecipeText(input.title)) return 'Preencha o título da receita.';
  if (!validRecipeText(input.description))
    return 'Confira a descrição. Use texto válido de até 65.535 bytes.';
  if (input.notes && !validRecipeText(input.notes))
    return 'Confira as observações. Use texto válido de até 65.535 bytes.';
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(input.yields)))
    return 'Use até duas casas decimais para as porções.';
  const ingredient = ingredients.findIndex(
    (item) => !validRecipeText(item.measure) || !validRecipeText(item.description),
  );
  if (ingredient !== -1) return 'Confira a medida e a descrição do ingrediente ' + (ingredient + 1) + '.';
  const step = instructions.findIndex((item) => !validRecipeText(item.description));
  if (step !== -1) return 'Confira o texto do passo ' + (step + 1) + '.';
  if (tags.length > 100 || tags.some((tag) => !validRecipeText(tag) || [...tag].length > 100))
    return 'Use até 100 tags com no máximo 100 caracteres cada.';
  return null;
}
export interface RecipeQuery {
  page?: number;
  per_page?: number;
  sort?: string;
  q?: string;
  category?: string;
  meal_type?: string;
  author_id?: number;
  tag?: string;
}
export interface RecipePage {
  data: Recipe[];
  meta: { page: number; per_page: number; has_more: boolean };
}
export const categoryLabels: Record<string, string> = {
  diabetic: 'Para diabéticos',
  'low-carb': 'Baixo carboidrato',
  'heart-healthy': 'Saúde do coração',
  'low-calorie': 'Baixa caloria',
  'low-cholesterol': 'Baixo colesterol',
  'low-fat': 'Baixa gordura',
  'weight-loss': 'Controle de peso',
  'high-fiber': 'Rica em fibras',
  keto: 'Cetogênica',
  'gluten-free': 'Sem glúten',
  healthy: 'Saudável',
  vegan: 'Vegana',
  vegetarian: 'Vegetariana',
  fitness: 'Fitness',
  'dairy-free': 'Sem leite',
  'healthy-fried': 'Fritura saudável',
  vegetable: 'Vegetais',
  'quick-and-easy': 'Prática e rápida',
  other: 'Outras',
};
export const mealLabels: Record<string, string> = {
  breakfast: 'Café da manhã',
  brunch: 'Brunch',
  dessert: 'Sobremesa',
  dinner: 'Jantar',
  lunch: 'Almoço',
  other: 'Outras refeições',
};
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Resposta inválida do serviço.');
  return value as Record<string, unknown>;
}
export function positiveId(value: unknown): number {
  if (!Number.isSafeInteger(value) || Number(value) < 1) throw new Error('Identificador inválido.');
  return Number(value);
}
export function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Texto inválido.');
  return value;
}
export function list<T>(value: unknown, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new Error('Lista inválida.');
  return value.map(parse);
}
export function validVideoUrl(value: string): boolean {
  // Check the original authority before URL normalizes extra slashes or empty credentials.
  if (
    !/^https:\/\/[^/?#@%]+(?:[/?#]|$)/u.test(value) ||
    new TextEncoder().encode(value).length > 2048 ||
    // eslint-disable-next-line no-control-regex
    /[\\\u0000-\u0020\u007f]/u.test(value)
  )
    return false;
  try {
    const url = new URL(value);
    return (
      !url.port &&
      (url.hostname === 'youtu.be' || url.hostname === 'youtube.com' || url.hostname.endsWith('.youtube.com'))
    );
  } catch {
    return false;
  }
}
export function parseRecipe(value: unknown): Recipe {
  const v = record(value),
    author = record(v['author']);
  const video = v['youtube_video_url'] === null ? null : text(v['youtube_video_url']);
  if (video !== null && !validVideoUrl(video)) throw new Error('Link de vídeo inválido.');
  if (
    !Number.isInteger(v['cooking_time_seconds']) ||
    Number(v['cooking_time_seconds']) < 0 ||
    !Number.isInteger(v['cost']) ||
    Number(v['cost']) < 1 ||
    Number(v['cost']) > 5 ||
    !Number.isInteger(v['complexity']) ||
    Number(v['complexity']) < 1 ||
    Number(v['complexity']) > 5 ||
    !/^\d+\.\d{2}$/.test(String(v['yields']))
  )
    throw new Error('Receita inválida.');
  const category = text(v['category']),
    meal = text(v['meal_type']);
  if (!Object.hasOwn(categoryLabels, category) || !Object.hasOwn(mealLabels, meal))
    throw new Error('Classificação inválida.');
  return {
    id: positiveId(v['id']),
    author: { id: positiveId(author['id']), name: text(author['name']), username: text(author['username']) },
    title: text(v['title']),
    description: text(v['description']),
    cooking_time_seconds: Number(v['cooking_time_seconds']),
    category: category as Recipe['category'],
    meal_type: meal as Recipe['meal_type'],
    yields: text(v['yields']),
    cost: Number(v['cost']),
    complexity: Number(v['complexity']),
    youtube_video_url: video,
    notes: v['notes'] === null ? null : text(v['notes']),
    created_at: text(v['created_at']),
    updated_at: text(v['updated_at']),
  };
}
export function parseIngredient(item: unknown) {
  const i = record(item);
  return {
    position: positiveId(i['position']),
    measure: text(i['measure']),
    description: text(i['description']),
  };
}
export function parseInstruction(item: unknown) {
  const i = record(item);
  return { position: positiveId(i['position']), description: text(i['description']) };
}
export function parseRecipeDetail(value: unknown): RecipeDetail {
  const v = record(value);
  return {
    ...parseRecipe(v),
    ingredients: list(v['ingredients'], parseIngredient),
    instructions: list(v['instructions'], parseInstruction),
    tags: list(v['tags'], text),
  };
}
export function parseRecipePage(value: unknown): RecipePage {
  const v = record(value),
    meta = record(v['meta']);
  if (typeof meta['has_more'] !== 'boolean') throw new Error('Paginação inválida.');
  return {
    data: list(v['data'], parseRecipe),
    meta: {
      page: positiveId(meta['page']),
      per_page: positiveId(meta['per_page']),
      has_more: meta['has_more'],
    },
  };
}
const servingFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export function recipeServings(yields: string): string {
  const quantity = Number(yields);
  return `${servingFormat.format(quantity)} ${quantity === 1 ? 'porção' : 'porções'}`;
}

export function recipeDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.ceil(seconds / 60);
  return minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
}
