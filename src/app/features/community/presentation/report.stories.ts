import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { contentProviders } from '../../recipes/presentation/recipe-card.stories';
import { ReportPage } from './report.page';
const meta: Meta<ReportPage> = {
  title: 'Community/Pages/Report',
  component: ReportPage,
  decorators: [applicationConfig({ providers: contentProviders() })],
  parameters: {
    docs: {
      description: {
        component:
          'Feedback e suporte via /reports. O contrato não aceita alvo de denúncia de conteúdo. Visitantes enviam contato; sessões autenticadas usam sua identidade do servidor.',
      },
    },
  },
};
export default meta;
export const Guest: StoryObj<ReportPage> = {};
