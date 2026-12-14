import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { RecipeDetail } from '../domain/recipe';
import { RecipeApi } from '../data-access/recipe-api';
import { CommunityApi } from '../../community/data-access/community-api';
import { MediaApi } from '../../media/data-access/media-api';
import { SessionStore } from '../../identity/application/session-store';
import { RecipeCardComponent } from './recipe-card.component';
export const recipeExample: RecipeDetail = {
  id: 1,
  author: { id: 10, name: 'Ana da cozinha', username: 'anacozinha' },
  title: 'Arroz de uma panela só',
  description: 'Um almoço simples, colorido e cheio de sabor para reunir quem você gosta.',
  cooking_time_seconds: 1800,
  category: 'quick-and-easy',
  meal_type: 'lunch',
  yields: '4.00',
  cost: 2,
  complexity: 2,
  youtube_video_url: null,
  notes: null,
  created_at: '2026-12-01T12:00:00Z',
  updated_at: '2026-12-01T12:00:00Z',
  ingredients: [{ position: 1, measure: '1 xícara', description: 'arroz' }],
  instructions: [{ position: 1, description: 'Cozinhe até ficar macio.' }],
  tags: ['caseiro'],
};
export function contentProviders() {
  return [
    provideRouter([]),
    { provide: SessionStore, useValue: { account: () => null } },
    {
      provide: RecipeApi,
      useValue: {
        list: () => of({ data: [recipeExample], meta: { page: 1, per_page: 12, has_more: false } }),
        detail: () => of(recipeExample),
        options: (kind: string) =>
          of(kind === 'categories' ? ['other', 'quick-and-easy'] : ['lunch', 'dinner']),
        create: async () => recipeExample,
        update: async () => recipeExample,
        ingredients: async () => undefined,
        instructions: async () => undefined,
        tags: async () => undefined,
        remove: async () => undefined,
      },
    },
    {
      provide: MediaApi,
      useValue: {
        images: (kind: string, id: number) =>
          of(
            kind === 'recipes' && id === 1
              ? [
                  {
                    id: 1,
                    asset_id: 1,
                    position: 1,
                    thumbnail: true,
                    title: null,
                    alt: 'Arroz com cenoura e salsa',
                    width: 800,
                    height: 500,
                  },
                ]
              : [],
          ),
        asset: () => '/fixtures/arroz.png',
        exportPdf: async () => ({ id: '11111111-1111-4111-8111-111111111111', status: 'pending' }),
        pdfStatus: async () => ({ id: '11111111-1111-4111-8111-111111111111', status: 'ready' }),
        pdfFile: async () => new Blob(['%PDF-storybook'], { type: 'application/pdf' }),
        upload: async () => undefined,
        update: async () => undefined,
        remove: async () => undefined,
      },
    },
    {
      provide: CommunityApi,
      useValue: {
        profile: () => of(recipeExample.author),
        people: () => of({ data: [recipeExample.author], meta: { page: 1, per_page: 20, has_more: false } }),
        connections: () => of({ data: [], page: 1, per_page: 20 }),
        comments: () => of({ data: [], meta: { page: 1, per_page: 20, has_more: false } }),
        ratings: () => of({ data: [], page: 1, per_page: 20 }),
        favorites: () => of({ data: [1], page: 1, per_page: 12 }),
        rankings: () => of({ data: [{ recipe_id: 1, total: 2, score: 2 }], page: 1, per_page: 12 }),
        report: async () => undefined,
        relation: async () => undefined,
        rate: async () => undefined,
        removeRating: async () => undefined,
        comment: async () => undefined,
        removeComment: async () => undefined,
        follow: async () => undefined,
      },
    },
  ];
}
const meta: Meta<RecipeCardComponent> = {
  title: 'Recipes/Organisms/RecipeCard',
  component: RecipeCardComponent,
  excludeStories: ['recipeExample', 'contentProviders'],
  decorators: [applicationConfig({ providers: contentProviders() })],
  parameters: {
    docs: {
      description: {
        component:
          'Card usa campos públicos de Recipe e consulta a coleção de imagens separadamente, somente quando entra na área visível. A ilustração neutra aparece enquanto a imagem está ausente ou indisponível. Links nativos preservam navegação por teclado.',
      },
    },
  },
  args: { recipe: recipeExample },
};
export default meta;
export const Default: StoryObj<RecipeCardComponent> = {};
export const LongTitle: StoryObj<RecipeCardComponent> = {
  args: {
    recipe: {
      ...recipeExample,
      title:
        'Uma receita de família com um título muito longo para verificar o comportamento do card em telas menores',
    },
  },
};
