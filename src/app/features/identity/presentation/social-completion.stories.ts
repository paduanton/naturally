import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { SocialCompletionPage } from './social-completion.page';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { SessionStore } from '../application/session-store';
import { SOCIAL_WINDOW } from '../application/social-auth';
import { signal } from '@angular/core';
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
function failedReturn(result: 'cancelled' | 'conflict'): StoryObj<SocialCompletionPage> {
  return {
    decorators: [
      applicationConfig({
        providers: [
          { provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'complete' } } } },
          { provide: SOCIAL_WINDOW, useValue: { opener: null, location: { search: '?result=' + result } } },
          { provide: SessionStore, useValue: { account: signal(result === 'conflict' ? { id: 1 } : null) } },
        ],
      }),
    ],
  };
}
export const CancelledLogin = failedReturn('cancelled');
export const LinkConflict = failedReturn('conflict');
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
