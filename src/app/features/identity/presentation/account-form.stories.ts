import { Meta, StoryObj } from '@storybook/angular';
import { AccountFormComponent } from './account-form.component';
const meta: Meta<AccountFormComponent> = {
  title: 'Identity/Organisms/AccountForm',
  component: AccountFormComponent,
  args: {
    formId: 'profile-story',
    fields: [{ key: 'name', label: 'Seu nome', maxLength: 255, hint: 'Como você gostaria de ser chamado?' }],
    submitLabel: 'Salvar perfil',
  },
  parameters: {
    docs: {
      description: {
        component:
          'Formulário reutilizável de conta. Controles nativos com Reactive Forms, validação local, erros por campo (inclusive caminhos de validação HTTP), estado ocupado e limpeza explícita de senhas. O servidor permanece autoritativo.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<AccountFormComponent> = {};
export const Busy: StoryObj<AccountFormComponent> = { args: { busy: true } };
export const ServerError: StoryObj<AccountFormComponent> = {
  args: { errors: { 'profile.name': ['Invalid'] } },
};
