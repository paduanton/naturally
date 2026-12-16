import type { Meta, StoryObj } from '@storybook/angular';
import { RecipePreparationComponent } from './recipe-preparation.component';
import { recipeExample } from './recipe-card.stories';
const meta: Meta<RecipePreparationComponent> = {
  title: 'Recipes/Organisms/Preparation',
  component: RecipePreparationComponent,
  parameters: {
    docs: {
      description: {
        component:
          'Lista local de ingredientes e passos para o detalhe e a prévia. Marque itens com espaço ou toque no texto. A leitura ampliada agrupa o conteúdo em uma coluna. A troca da receita reinicia o progresso sem escrever na API ou no navegador.',
      },
    },
  },
  args: { recipe: recipeExample },
};
export default meta;
export const Default: StoryObj<RecipePreparationComponent> = {};
export const Empty: StoryObj<RecipePreparationComponent> = {
  args: { recipe: { ingredients: [], instructions: [] } },
};
export const ManySteps: StoryObj<RecipePreparationComponent> = {
  args: {
    recipe: {
      ingredients: [
        { measure: '1 xícara', description: 'arroz' },
        { measure: '2 xícaras', description: 'água quente' },
        { measure: '1 pitada', description: 'sal' },
      ],
      instructions: [
        { description: 'Refogue o arroz em uma panela larga.' },
        {
          description: 'Adicione a água e o sal e cozinhe em fogo baixo com a panela semitampada até secar.',
        },
        { description: 'Deixe descansar por cinco minutos antes de servir.' },
      ],
    },
  },
};
