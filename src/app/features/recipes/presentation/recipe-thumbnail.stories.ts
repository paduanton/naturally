import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { of, throwError } from 'rxjs';
import { MediaApi } from '../../media/data-access/media-api';
import { RecipeThumbnailComponent } from './recipe-thumbnail.component';
const meta: Meta<RecipeThumbnailComponent> = {
  title: 'Recipes/Molecules/RecipeThumbnail',
  component: RecipeThumbnailComponent,
  args: { recipe: 1 },
  decorators: [applicationConfig({ providers: [{ provide: MediaApi, useValue: { images: () => of([]) } }] })],
  parameters: {
    docs: {
      description: {
        component:
          'Obtém mídia pública separadamente do DTO da receita. O card instancia esta miniatura somente ao entrar na área visível; falha ou ausência mantém o placeholder. A URL do asset deriva do identificador retornado pelo BFF.',
      },
    },
  },
};
export default meta;
export const Empty: StoryObj<RecipeThumbnailComponent> = {};
export const Unavailable: StoryObj<RecipeThumbnailComponent> = {
  decorators: [
    applicationConfig({
      providers: [
        { provide: MediaApi, useValue: { images: () => throwError(() => new Error('unavailable')) } },
      ],
    }),
  ],
};
