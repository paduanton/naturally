import { Meta, StoryObj } from '@storybook/angular';
import { FieldComponent } from './field.component';
const meta: Meta<FieldComponent> = {
  title: 'Shared/Molecules/Field',
  component: FieldComponent,
  args: { forId: 'example', label: 'Nome de usuário', hint: 'Use de 4 a 20 caracteres.', error: '' },
  parameters: {
    docs: {
      description: {
        component:
          'Agrupa label, controle nativo, orientação e erro. O consumidor associa aria-describedby e aria-invalid ao controle.',
      },
    },
  },
  render: (args) => ({
    props: args,
    template:
      '<nat-field [forId]="forId" [label]="label" [hint]="hint" [error]="error"><input [id]="forId" [attr.aria-describedby]="forId + \'-hint\'" /></nat-field>',
  }),
};
export default meta;
type Story = StoryObj<FieldComponent>;
export const Default: Story = {};
export const Invalid: Story = { args: { error: 'Confira o nome de usuário.' } };
