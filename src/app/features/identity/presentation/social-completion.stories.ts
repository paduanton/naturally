import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { SocialCompletionPage } from './social-completion.page';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { SessionStore } from '../application/session-store';
import { SOCIAL_WINDOW } from '../application/social-auth';
const meta: Meta<SocialCompletionPage> = {
  title: 'Identity/Pages/SocialCompletion',
  component: SocialCompletionPage,
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'registration' } } } },
        {
          provide: SOCIAL_WINDOW,
          useValue: { opener: null, location: { origin: 'https://naturally.example' } },
        },
        { provide: SessionStore, useValue: { refresh: async () => ({ status: 'guest' }) } },
        {
          provide: IdentityAccountApi,
          useValue: {
            pending: async () => ({ provider: 'x', email: null, email_verified: false }),
            requestMailbox: async () => undefined,
          },
        },
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Conclusão explícita de cadastro social, incluindo prova de e-mail quando o provedor não a entrega. Não associa usuários automaticamente por coincidência de e-mail.',
      },
    },
  },
};
export default meta;
export const MissingEmail: StoryObj<SocialCompletionPage> = {};
export const VerifiedEmail: StoryObj<SocialCompletionPage> = {
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: IdentityAccountApi,
          useValue: {
            pending: async () => ({
              provider: 'google',
              email: 'cozinha@example.test',
              email_verified: true,
            }),
            requestMailbox: async () => undefined,
          },
        },
      ],
    }),
  ],
};
