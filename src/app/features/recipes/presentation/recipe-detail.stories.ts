import { RECIPES_ONLY } from '../../../core/runtime-config';
import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from './recipe-card.stories';
import { RecipeDetailPage } from './recipe-detail.page';
const meta: Meta<RecipeDetailPage> = {
  title: 'Recipes/Pages/Detail',
  component: RecipeDetailPage,
  decorators: [applicationConfig({ providers: contentProviders() })],
  parameters: {
    docs: {
      description: {
        component:
          'Detalhe com leitura ampliada, lista de preparo, autor, mídia e interações. A autorização de edição permanece no servidor. O progresso da lista dura apenas nesta visualização.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<RecipeDetailPage> = {};
export const RecipesOnly: StoryObj<RecipeDetailPage> = {
  decorators: [applicationConfig({ providers: [{ provide: RECIPES_ONLY, useValue: true }] })],
  parameters: {
    docs: {
      description: {
        story: 'Ficha completa com ingredientes, preparo e tags em um destino sem galeria, PDF e interações.',
      },
    },
  },
};
