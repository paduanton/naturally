import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from '../../recipes/presentation/recipe-card.stories';
import { PeoplePage } from './people.page';
import { CommunityApi } from '../data-access/community-api';
import { HttpErrorResponse } from '@angular/common/http';
import { throwError } from 'rxjs';
const meta: Meta<PeoplePage> = {
  title: 'Community/Pages/People',
  component: PeoplePage,
  decorators: [applicationConfig({ providers: contentProviders() })],
  parameters: {
    docs: {
      description: {
        component:
          'Diretório autenticado e perfis públicos. Relações e mútuos usam paginação page/per_page sem total nem has_more.',
      },
    },
  },
};
export default meta;
export const Directory: StoryObj<PeoplePage> = {};
export const Unavailable: StoryObj<PeoplePage> = {
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: CommunityApi,
          useValue: {
            people: () => throwError(() => new HttpErrorResponse({ status: 503 })),
          },
        },
      ],
    }),
  ],
};
