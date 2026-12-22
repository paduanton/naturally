import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from '../../recipes/presentation/recipe-card.stories';
import { PdfExportComponent } from './pdf-export.component';
import { MediaApi } from '../data-access/media-api';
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
export const Failed: StoryObj<PdfExportComponent> = {
  name: 'Falha de geração · consultar sem reenviar',
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: MediaApi,
          useValue: {
            exportPdf: async () => ({ id: '11111111-1111-4111-8111-111111111111', status: 'failed' }),
            pdfStatus: async () => ({ id: '11111111-1111-4111-8111-111111111111', status: 'failed' }),
          },
        },
      ],
    }),
  ],
  play: async ({ canvasElement }) => {
    canvasElement.querySelector('button')!.click();
  },
};
