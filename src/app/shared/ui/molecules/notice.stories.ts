import { Meta, StoryObj } from '@storybook/angular';
import { NoticeComponent } from './notice.component';
const meta: Meta<NoticeComponent> = {
  title: 'Shared/Molecules/Notice',
  component: NoticeComponent,
  parameters: {
    docs: {
      description: {
        component:
          'Mensagem persistente de falha. Use texto seguro, acionável, e referência pública opcional; nunca stack traces, tokens ou valores enviados.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<NoticeComponent>;
export const Unavailable: Story = {
  args: { message: 'O serviço está indisponível. Tente novamente em instantes.' },
};
export const WithReference: Story = {
  args: { message: 'Não foi possível concluir.', reference: '00000000000000000000000000000000' },
};
