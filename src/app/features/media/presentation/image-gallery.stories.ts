import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from '../../recipes/presentation/recipe-card.stories';
import { ImageGalleryComponent } from './image-gallery.component';
const meta: Meta<ImageGalleryComponent> = {
  title: 'Media/Organisms/ImageGallery',
  component: ImageGalleryComponent,
  decorators: [applicationConfig({ providers: contentProviders() })],
  args: { target: 1, kind: 'recipes', editable: false },
  parameters: {
    docs: {
      description: {
        component:
          'Mídia por asset_id com leitura lazy, texto alternativo e uploads JSON/base64. Aceita JPEG/PNG/WebP dentro dos limites do BFF. Nenhuma autorização é concedida por editable.',
      },
    },
  },
};
export default meta;
export const Empty: StoryObj<ImageGalleryComponent> = { args: { target: 2 } };
export const WithCover: StoryObj<ImageGalleryComponent> = {};
export const Editable: StoryObj<ImageGalleryComponent> = { args: { editable: true } };
