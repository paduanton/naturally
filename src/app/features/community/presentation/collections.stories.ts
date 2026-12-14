import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from '../../recipes/presentation/recipe-card.stories';
import { CollectionsPage } from './collections.page';
import { SessionStore } from '../../identity/application/session-store';
const meta: Meta<CollectionsPage> = {
  title: 'Community/Pages/Collections',
  component: CollectionsPage,
  decorators: [
    applicationConfig({
      providers: [...contentProviders(), { provide: SessionStore, useValue: { account: () => ({ id: 3 }) } }],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Favoritos privados e rankings públicos. IDs são hidratados com concorrência máxima três; entradas removidas são omitidas sem esconder falhas de rede.',
      },
    },
  },
};
export default meta;
export const Favorites: StoryObj<CollectionsPage> = {};
