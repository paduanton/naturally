import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { SessionStore } from '../application/session-store';
import { account, sessionFixture } from '../../../../../.storybook/session-fixture';
import { AccountPage } from './account.page';
const meta: Meta<AccountPage> = {
  title: 'Identity/Pages/Account',
  component: AccountPage,
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        { provide: SessionStore, useFactory: () => sessionFixture({ status: 'authenticated', account }) },
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Projeção privada de /auth/me e logout. Nunca recebe tokens e não deduz autorização a partir de campos do perfil.',
      },
    },
  },
};
export default meta;
export const Authenticated: StoryObj<AccountPage> = {};
export const SessionEnded: StoryObj<AccountPage> = {
  decorators: [
    applicationConfig({ providers: [{ provide: SessionStore, useFactory: () => sessionFixture() }] }),
  ],
};
