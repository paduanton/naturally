import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { RecipeApi } from '../data-access/recipe-api';
import { RecipeDirectoryPage } from './recipe-directory.page';
import { contentProviders, recipeExample } from './recipe-card.stories';
const meta: Meta<RecipeDirectoryPage> = {
  title: 'Recipes/Pages/Directory',
  component: RecipeDirectoryPage,
  decorators: [applicationConfig({ providers: contentProviders() })],
  parameters: {
    docs: {
      description: {
        component:
          'Busca, filtros contratuais, paginação sem total e estados vazio/erro. Alterações da busca são refletidas na URL e consultas anteriores são canceladas.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<RecipeDirectoryPage> = {};
export const PartialFilters: StoryObj<RecipeDirectoryPage> = {
  name: 'Categorias indisponíveis · busca preservada',
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: RecipeApi,
          useFactory: () => {
            let unavailable = true;
            return {
              list: () => of({ data: [recipeExample], meta: { page: 1, per_page: 12, has_more: false } }),
              options: (kind: string) => {
                if (kind === 'meal-types') return of(['lunch']);
                if (!unavailable) return of(['quick-and-easy']);
                unavailable = false;
                return throwError(() => new HttpErrorResponse({ status: 503 }));
              },
            };
          },
        },
      ],
    }),
  ],
};
export const Empty: StoryObj<RecipeDirectoryPage> = {
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: RecipeApi,
          useValue: {
            list: () => of({ data: [], meta: { page: 1, per_page: 12, has_more: false } }),
            options: () => of([]),
          },
        },
      ],
    }),
  ],
};
export const Unavailable: StoryObj<RecipeDirectoryPage> = {
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: RecipeApi,
          useValue: {
            list: () => throwError(() => new HttpErrorResponse({ status: 503 })),
            options: () => of([]),
          },
        },
      ],
    }),
  ],
};
