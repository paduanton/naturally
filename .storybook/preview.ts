import { applicationConfig, type Preview } from '@storybook/angular';
import { provideHttpClient } from '@angular/common/http';
import { RUNTIME_CONFIG } from '../src/app/core/runtime-config';
const preview: Preview = {
  tags: ['autodocs'],
  decorators: [
    applicationConfig({
      providers: [
        provideHttpClient(),
        {
          provide: RUNTIME_CONFIG,
          useValue: { apiBasePath: '/api/v1', version: 'storybook', socialProviders: [] },
        },
      ],
    }),
  ],
  parameters: { layout: 'padded', a11y: { test: 'error' }, controls: { expanded: true } },
};
export default preview;
