import { Meta, StoryObj } from '@storybook/angular';
import { AuthLayoutComponent } from './auth-layout.component';
const meta: Meta<AuthLayoutComponent> = {
  title: 'Shared/Templates/AuthLayout',
  component: AuthLayoutComponent,
  parameters: {
    docs: {
      description: {
        component:
          'Estrutura editorial compartilhada por entrada e cadastro. Em telas menores, prioriza o formulário e remove a ilustração decorativa.',
      },
    },
  },
  args: { heading: 'Que bom ter você aqui' },
  render: (args) => ({
    props: args,
    template:
      '<nat-auth-layout [heading]="heading"><p>Espaço para o formulário da jornada.</p></nat-auth-layout>',
  }),
};
export default meta;
export const Default: StoryObj<AuthLayoutComponent> = {};
