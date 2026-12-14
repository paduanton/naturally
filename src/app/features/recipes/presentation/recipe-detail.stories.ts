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
          'Leitura de ingredientes e preparo, autor, mídia e interações. A autorização de edição permanece no servidor. Conteúdo vazio é explicitamente identificado.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<RecipeDetailPage> = {};
