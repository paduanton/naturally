import { Meta, StoryObj } from '@storybook/angular';
import { OutcomeComponent } from './outcome.component';
const meta: Meta<OutcomeComponent> = {
  title: 'Shared/Molecules/Outcome',
  component: OutcomeComponent,
  parameters: {
    docs: {
      description: {
        component:
          'Resultado não bloqueante de uma jornada. Informe título e orientação curta. O texto descreve o estado também sem cor ou ícone. Mantenha ações fora da região anunciada.',
      },
    },
  },
};
export default meta;
export const Sent: StoryObj<OutcomeComponent> = {
  args: {
    kind: 'mail',
    title: 'Confira seu e-mail',
    description: 'Abra a mensagem mais recente para continuar.',
  },
};
export const Success: StoryObj<OutcomeComponent> = {
  args: { kind: 'success', title: 'Senha atualizada', description: 'Entre novamente com sua nova senha.' },
};
export const Expired: StoryObj<OutcomeComponent> = {
  args: {
    kind: 'info',
    title: 'Link inválido ou expirado',
    description: 'Solicite um novo link para continuar.',
  },
};
