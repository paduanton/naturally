import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { SessionStore } from './features/identity/application/session-store';
import { sessionFixture } from '../../.storybook/session-fixture';
import { ShellComponent } from './shell.component';
const meta: Meta<ShellComponent> = {
  title: 'Shared/Templates/Shell',
  component: ShellComponent,
  decorators: [
    applicationConfig({
      providers: [provideRouter([]), { provide: SessionStore, useFactory: () => sessionFixture() }],
    }),
  ],
};
export default meta;
export const Guest: StoryObj<ShellComponent> = {};
