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
