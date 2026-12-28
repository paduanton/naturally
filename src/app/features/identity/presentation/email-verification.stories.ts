import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import { SessionState, SessionStore } from '../application/session-store';
import { IdentityAccountApi } from '../data-access/identity-account-api';
import { account, sessionFixture } from '../../../../../.storybook/session-fixture';
import { EmailVerificationPage } from './email-verification.page';
const meta: Meta<EmailVerificationPage> = {
  title: 'Identity/Pages/EmailVerification',
  component: EmailVerificationPage,
  parameters: {
    docs: {
      description: {
        component:
          'Acessível a visitantes e contas conectadas. A sessão determina o resultado. Consulta sob demanda e reenvio explícito com limite de tentativas. As stories usam uma sessão sintética.',
      },
    },
  },
};
export default meta;
function scenario(state: SessionState, result?: string): StoryObj<EmailVerificationPage> {
  return {
    decorators: [
      applicationConfig({
        providers: [
          provideRouter([]),
          ...(result
            ? [
                {
                  provide: ActivatedRoute,
                  useValue: { snapshot: { queryParamMap: convertToParamMap({ result }) } },
                },
              ]
            : []),
          {
            provide: RUNTIME_CONFIG,
            useValue: {
              apiBasePath: '/api/v1',
              version: 'storybook',
              socialProviders: [],
              emailVerificationIntent: result === 'ready',
            },
          },
          {
            provide: SessionStore,
            useFactory: () => {
              const fixture = sessionFixture(state);
              return {
                ...fixture,
                refresh: async () => {
                  fixture.state.set({
                    status: 'authenticated',
                    account: { ...account, email_verified: true },
                  });
                  return fixture.state();
                },
              };
            },
          },
          {
            provide: IdentityAccountApi,
            useValue: {
              resendVerification: async () => undefined,
              confirmVerification: async () => undefined,
            },
          },
        ],
      }),
    ],
  };
}
export const Pending = scenario({ status: 'authenticated', account });
export const Verified = scenario({ status: 'authenticated', account: { ...account, email_verified: true } });
export const SignIn = scenario({ status: 'guest' });
export const Unavailable = scenario({ status: 'unavailable' });
export const Ready = scenario({ status: 'authenticated', account }, 'ready');
export const RateLimited = scenario({ status: 'authenticated', account }, 'rate-limited');
export const VerificationUnavailable = scenario({ status: 'authenticated', account }, 'unavailable');
