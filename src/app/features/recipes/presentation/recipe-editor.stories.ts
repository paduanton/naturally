import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from './recipe-card.stories';
import { RecipeEditorPage } from './recipe-editor.page';
import { SessionStore } from '../../identity/application/session-store';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { throwError } from 'rxjs';
import { RecipeApi } from '../data-access/recipe-api';
const meta: Meta<RecipeEditorPage> = {
  title: 'Recipes/Pages/Editor',
  component: RecipeEditorPage,
  decorators: [
    applicationConfig({
      providers: [
        ...contentProviders(),
        { provide: SessionStore, useValue: { account: () => ({ id: 10 }) } },
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Editor com prévia local em diálogo. Use as setas de cada linha para reordenar ingredientes e passos. As gravações são separadas e públicas. Na mesma edição, salvar de novo envia as etapas pendentes ou alteradas. Ao falhar a leitura, recarregue antes de editar.',
      },
    },
  },
};
export default meta;
export const NewRecipe: StoryObj<RecipeEditorPage> = {};
export const UncertainCreation: StoryObj<RecipeEditorPage> = {
  parameters: {
    docs: {
      description: {
        story:
          'Preencha os campos e salve para simular a perda da resposta. Confira suas receitas em outra aba. Liberar uma nova tentativa preserva os dados e exige novo envio manual.',
      },
    },
  },
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: RecipeApi,
          useValue: {
            create: async () => {
              throw new HttpErrorResponse({ status: 0 });
            },
          },
        },
      ],
    }),
  ],
};
export const ReadFailure: StoryObj<RecipeEditorPage> = {
  decorators: [
    applicationConfig({
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
        {
          provide: RecipeApi,
          useValue: { detail: () => throwError(() => new HttpErrorResponse({ status: 503 })) },
        },
      ],
    }),
  ],
};
