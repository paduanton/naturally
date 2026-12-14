import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from '../../recipes/presentation/recipe-card.stories';
import { PdfExportComponent } from './pdf-export.component';
const meta: Meta<PdfExportComponent> = {
  title: 'Media/Organisms/PdfExport',
  component: PdfExportComponent,
  decorators: [applicationConfig({ providers: contentProviders() })],
  args: { recipe: 1 },
  parameters: {
    docs: {
      description: {
        component:
          'Solicita exportação e acompanha pending/ready/failed. Não fabrica percentual, processing, expiração ou retry público. Polling é suspenso na aba oculta e limitado a dois minutos.',
      },
    },
  },
};
export default meta;
export const Default: StoryObj<PdfExportComponent> = {};
