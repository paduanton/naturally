import type { StorybookConfig } from '@storybook/angular';
const config: StorybookConfig = {
  framework: '@storybook/angular',
  stories: ['../src/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  staticDirs: ['../public', { from: '../postman/mocks/naturally/photos', to: '/fixtures' }],
};
export default config;
