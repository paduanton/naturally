import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { SecurityPage } from './security.page';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { SessionStore } from '../application/session-store';
import { SocialAuthService, SOCIAL_WINDOW } from '../application/social-auth';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
const meta: Meta<SecurityPage> = {
  title: 'Identity/Pages/Security',
  component: SecurityPage,
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        { provide: SOCIAL_WINDOW, useValue: { opener: null, location: { search: '' } } },
        { provide: RUNTIME_CONFIG, useValue: { socialProviders: [] } },
        { provide: SocialAuthService, useValue: { busy: signal(false), fallbackAvailable: signal(false) } },
        {
          provide: SessionStore,
          useValue: { account: signal({ id: 1 }), refresh: async () => ({ status: 'authenticated' }) },
        },
        {
          provide: IdentityAccountApi,
          useValue: {
            sessions: async () => ({
              data: [{ reference: 'a'.repeat(64), last_seen_at: '2026-12-10T12:00:00Z', current: true }],
              meta: { current_page: 1, per_page: 20, total: 1 },
            }),
            socialAccounts: async () => ({ data: [], meta: { current_page: 1, per_page: 20, total: 0 } }),
          },
        },
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Sessões privadas, alterações de senha e vínculos sociais. A autorização recente e a proteção do último método de acesso são verificadas pelo servidor. Não contém IP, token ou credencial de sessão.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<SecurityPage> = {};
export const CancelledLink: StoryObj<SecurityPage> = {
  decorators: [
    applicationConfig({
      providers: [
        { provide: SOCIAL_WINDOW, useValue: { opener: null, location: { search: '?result=cancelled' } } },
      ],
    }),
  ],
};
