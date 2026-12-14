import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { ProfileSettingsPage } from './profile-settings.page';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { SessionStore } from '../application/session-store';
import { SocialAuthService } from '../application/social-auth';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
const meta: Meta<ProfileSettingsPage> = {
  title: 'Identity/Pages/ProfileSettings',
  component: ProfileSettingsPage,
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        { provide: RUNTIME_CONFIG, useValue: { socialProviders: [] } },
        { provide: SocialAuthService, useValue: { busy: signal(false), fallbackAvailable: signal(false) } },
        {
          provide: SessionStore,
          useValue: {
            account: () => ({
              id: 1,
              name: 'Ana da cozinha',
              username: 'anacozinha',
              email: 'ana@example.test',
              email_verified: false,
              birthday: null,
            }),
          },
        },
        { provide: IdentityAccountApi, useValue: { phones: async () => [] } },
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Dados privados, e-mail, contatos e exclusão explícita da conta. Contatos vazios não são falhas; números não equivalem a comprovação de posse.',
      },
    },
  },
};
export default meta;
export const EmptyContacts: StoryObj<ProfileSettingsPage> = {};
