import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { NotFoundPage } from './not-found.page';
const meta: Meta<NotFoundPage> = {
  title: 'Shared/Pages/NotFound',
  component: NotFoundPage,
  decorators: [applicationConfig({ providers: [provideRouter([])] })],
};
export default meta;
export const MissingPage: StoryObj<NotFoundPage> = {};
