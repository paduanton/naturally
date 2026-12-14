import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { SessionStore } from '../application/session-store';
import { sessionFixture } from '../../../../../.storybook/session-fixture';
import { LoginPage } from './login.page';
const meta: Meta<LoginPage> = {
  title: 'Identity/Pages/Login',
  component: LoginPage,
  decorators: [
    applicationConfig({
      providers: [provideRouter([]), { provide: SessionStore, useFactory: () => sessionFixture() }],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Entrada por usuário/e-mail e senha, com estado vindo de /auth/me. Esta story usa um adaptador sintético e não autentica contra serviços reais.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<LoginPage> = {};
export const Unavailable: StoryObj<LoginPage> = {
  decorators: [
    applicationConfig({
      providers: [{ provide: SessionStore, useFactory: () => sessionFixture({ status: 'unavailable' }) }],
    }),
  ],
};
