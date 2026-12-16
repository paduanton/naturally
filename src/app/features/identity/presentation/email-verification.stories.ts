import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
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
function scenario(state: SessionState): StoryObj<EmailVerificationPage> {
  return {
    decorators: [
      applicationConfig({
        providers: [
          provideRouter([]),
          { provide: SessionStore, useFactory: () => sessionFixture(state) },
          { provide: IdentityAccountApi, useValue: { resendVerification: async () => undefined } },
        ],
      }),
    ],
  };
}
export const Pending = scenario({ status: 'authenticated', account });
export const Verified = scenario({ status: 'authenticated', account: { ...account, email_verified: true } });
export const SignIn = scenario({ status: 'guest' });
export const Unavailable = scenario({ status: 'unavailable' });
