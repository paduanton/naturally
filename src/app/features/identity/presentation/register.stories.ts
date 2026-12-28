import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { SessionStore } from '../application/session-store';
import { sessionFixture } from '../../../../../.storybook/session-fixture';
import { RegisterPage } from './register.page';
const meta: Meta<RegisterPage> = {
  title: 'Identity/Pages/Register',
  component: RegisterPage,
  decorators: [
    applicationConfig({
      providers: [provideRouter([]), { provide: SessionStore, useFactory: () => sessionFixture() }],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Cadastro local conforme contrato Identity. Senhas longas, sem regras inventadas de composição. Validação do servidor permanece autoritativa.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<RegisterPage> = {};
export const Unavailable: StoryObj<RegisterPage> = {
  decorators: [
    applicationConfig({
      providers: [{ provide: SessionStore, useFactory: () => sessionFixture({ status: 'unavailable' }) }],
    }),
  ],
};
