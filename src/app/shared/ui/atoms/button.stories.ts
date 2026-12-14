import { Meta, StoryObj } from '@storybook/angular';
import { ButtonDirective } from './button.directive';
const meta: Meta<ButtonDirective> = {
  title: 'Shared/Atoms/Button',
  component: ButtonDirective,
  parameters: {
    docs: {
      description: {
        component:
          'Ação primária ou secundária sobre um botão/link nativo. Preserve type, disabled, nome acessível e semântica do elemento.',
      },
    },
  },
  render: (args) => ({
    props: args,
    template: '<button natButton [tone]="tone">Compartilhar receita</button>',
  }),
};
export default meta;
type Story = StoryObj<ButtonDirective>;
export const Primary: Story = { args: { tone: 'primary' } };
export const Secondary: Story = { args: { tone: 'secondary' } };
export const Disabled: Story = {
  render: () => ({ template: '<button natButton disabled>Salvando…</button>' }),
};
