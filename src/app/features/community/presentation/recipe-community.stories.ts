import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from '../../recipes/presentation/recipe-card.stories';
import { SessionStore } from '../../identity/application/session-store';
import { RecipeCommunityComponent } from './recipe-community.component';
const meta: Meta<RecipeCommunityComponent> = {
  title: 'Community/Organisms/RecipeCommunity',
  component: RecipeCommunityComponent,
  decorators: [applicationConfig({ providers: contentProviders() })],
  args: { recipe: 1, author: 10 },
  parameters: {
    docs: {
      description: {
        component:
          'Comentários, respostas, avaliações e relações. Sem estado pessoal inicial no contrato, ações de curtir/salvar são explícitas e idempotentes, sem seleção inventada.',
      },
    },
  },
};
export default meta;
export const Guest: StoryObj<RecipeCommunityComponent> = {};
export const SignedIn: StoryObj<RecipeCommunityComponent> = {
  decorators: [
    applicationConfig({ providers: [{ provide: SessionStore, useValue: { account: () => ({ id: 1 }) } }] }),
  ],
};
