import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { SocialButtonsComponent } from './social-buttons.component';
import { SocialAuthService } from '../application/social-auth';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
const meta: Meta<SocialButtonsComponent> = {
  title: 'Identity/Organisms/SocialButtons',
  component: SocialButtonsComponent,
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        { provide: RUNTIME_CONFIG, useValue: { socialProviders: ['google', 'facebook', 'x'] } },
        {
          provide: SocialAuthService,
          useValue: {
            busy: signal(false),
            fallbackAvailable: signal(false),
            start: async () => {
              throw new Error('Story does not contact providers');
            },
            continueInThisTab: async () => undefined,
          },
        },
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Opções de provedor habilitadas na configuração pública. Um clique inicia popup do BFF. O componente não recebe tokens. Esta story não abre provedores reais; testes do serviço verificam origem, janela e destinos HTTPS.',
      },
    },
  },
};
export default meta;
export const Providers: StoryObj<SocialButtonsComponent> = {};
export const Linking: StoryObj<SocialButtonsComponent> = { args: { purpose: 'link', label: 'Vincular' } };
export const BlockedPopup: StoryObj<SocialButtonsComponent> = {
  args: { providers: ['google'] },
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: SocialAuthService,
          useValue: {
            busy: signal(false),
            fallbackAvailable: () => true,
            start: async () => {
              throw new Error('Popup bloqueado');
            },
            continueInThisTab: async () => undefined,
          },
        },
      ],
    }),
  ],
  play: async ({ canvasElement }) => {
    canvasElement.querySelector('button')?.click();
  },
  parameters: {
    docs: {
      description: {
        story:
          'A janela foi bloqueada. O usuário escolhe explicitamente se deseja sair da página. A story mantém a navegação local.',
      },
    },
  },
};
export const NoProviders: StoryObj<SocialButtonsComponent> = { args: { providers: [] } };
