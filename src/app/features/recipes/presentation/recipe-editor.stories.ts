import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from './recipe-card.stories';
import { RecipeEditorPage } from './recipe-editor.page';
const meta: Meta<RecipeEditorPage> = {
  title: 'Recipes/Pages/Editor',
  component: RecipeEditorPage,
  decorators: [applicationConfig({ providers: contentProviders() })],
  parameters: {
    docs: {
      description: {
        component:
          'Editor com metadados, ingredientes, passos e tags. As gravações são separadas e públicas; confirmação de etapas permite retomar uma falha sem recriar a receita.',
      },
    },
  },
};
export default meta;
export const NewRecipe: StoryObj<RecipeEditorPage> = {};
