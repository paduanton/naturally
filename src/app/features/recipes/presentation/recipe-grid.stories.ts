import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { RecipeGridComponent } from './recipe-grid.component';
import { contentProviders, recipeExample } from './recipe-card.stories';

const recipes = [
  recipeExample,
  { ...recipeExample, id: 2, title: 'Arroz da horta com legumes e ervas frescas da estação' },
];
const meta: Meta<RecipeGridComponent> = {
  title: 'Recipes/Organisms/RecipeGrid',
  component: RecipeGridComponent,
  decorators: [applicationConfig({ providers: contentProviders() })],
  parameters: {
    docs: {
      description: {
        component:
          'Grade da descoberta, favoritos e rankings. Informe recipes, busy e, apenas para rankings, positions por ID. A página controla filtros, paginação, erro e vazio. A grade preserva os cartões durante a próxima leitura, anuncia quantos estão visíveis e usa uma, duas ou três colunas. Os espaços de carregamento não recebem foco.',
      },
    },
  },
  args: { recipes },
};
export default meta;
type Story = StoryObj<RecipeGridComponent>;
export const Results: Story = {};
export const InitialLoad: Story = { args: { recipes: [], busy: true } };
export const NextPage: Story = { args: { busy: true } };
export const Ranking: Story = {
  render: () => ({
    props: {
      recipes,
      positions: new Map([
        [1, 1],
        [2, 2],
      ]),
    },
    template: '<nat-recipe-grid [recipes]="recipes" [positions]="positions" />',
  }),
};
