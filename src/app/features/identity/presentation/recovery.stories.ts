import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { signal } from '@angular/core';
import { RecoveryPage } from './recovery.page';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { SocialAuthService, SOCIAL_WINDOW } from '../application/social-auth';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
const meta: Meta<RecoveryPage> = {
  title: 'Identity/Pages/Recovery',
  component: RecoveryPage,
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'request' } } } },
        {
          provide: SOCIAL_WINDOW,
          useValue: {
            location: { hash: '', pathname: '/auth/forgot-password', search: '' },
            history: { replaceState: () => undefined },
          },
        },
        {
          provide: IdentityAccountApi,
          useValue: { requestRecovery: async () => undefined, resetPassword: async () => undefined },
        },
        { provide: RUNTIME_CONFIG, useValue: { socialProviders: [] } },
        { provide: SocialAuthService, useValue: { busy: signal(false), fallbackAvailable: signal(false) } },
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Recuperação e restauração sem revelar existência da conta. Links de prova são consumidos do fragmento e removidos do histórico. Senhas e provas permanecem só em memória durante a jornada.',
      },
    },
  },
};
export default meta;
export const Request: StoryObj<RecoveryPage> = {};
