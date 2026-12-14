import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { ReauthenticationComponent } from './reauthentication.component';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { SocialAuthService } from '../application/social-auth';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
const meta: Meta<ReauthenticationComponent> = {
  title: 'Identity/Organisms/Reauthentication',
  component: ReauthenticationComponent,
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        { provide: RUNTIME_CONFIG, useValue: { socialProviders: [] } },
        { provide: IdentityAccountApi, useValue: { confirmPassword: async () => undefined } },
        { provide: SocialAuthService, useValue: { busy: signal(false), fallbackAvailable: signal(false) } },
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Confirmação recente para operações sensíveis. Não repete automaticamente a escrita que retornou 423; orienta o usuário a repeti-la conscientemente. A senha é removida após confirmação.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<ReauthenticationComponent> = {};
