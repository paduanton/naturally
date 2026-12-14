# Naturally

Comunidade de receitas em português: descobrir, preparar, publicar, organizar e compartilhar receitas. SPA Angular 22, TypeScript 6, sessão de servidor do BFF, Atomic Design e Storybook.

## Executar localmente

Use Node **26.15.0 LTS** (`.nvmrc`) e o npm compatível indicado em `package.json`. Execute `npm ci`, `npm ci --prefix tools/contracts`, `npm run contracts:check` e `npm run dev:mock`. Abra `http://localhost:4200`. Os mocks têm dados sintéticos e estado descartável; não reutilize credenciais pessoais.

Para o BFF real local, use `npm start` e alinhe sua URL pública com a origem do navegador conforme [execução](docs/runtime.md). Configuração pública em `public/runtime-config.json`, sem `.env`.

## Qualidade

```powershell
npm run lint
npm run typecheck
npm run format:check
npm run test:coverage
npm run test:mock
npm run catalog:check
npm run build
npm run build-storybook
npx playwright install chromium
npm run test:stories
npm run test:e2e
```

Para conferir a regressão visual, execute `npm run test:visual` no Windows com
Chromium. As [referências visuais](docs/design-system.md) usam o mesmo sistema
do job de comparação no CI.

Os gates exigem 90% nos quatro indicadores de cobertura, globalmente e por arquivo elegível, e catálogo de todos os componentes visuais. Gates preparados não significam aprovação: resultados e limitações estão no [checkpoint](docs/implementation-status.md).

## Documentação

- [Arquitetura e camadas](docs/architecture.md)
- [Contratos e integração](docs/api-integration.md), [lacunas do BFF](docs/backend-gaps.md)
- [Jornadas contra o candidato real isolado](docs/bff-validation.md)
- [Design system e marca](docs/design-system.md)
- [Segurança](docs/security.md)
- [Docker, CI/CD e AKS](docs/deployment.md)
- [Contribuição](AGENTS.md), [skills adaptadas](docs/agent-skills/PROVENANCE.md)

O backend é fonte de verdade e permanece somente leitura nesta implementação. Os snapshots vêm de um candidato local identificado em `contracts/provenance.json`, não de uma implantação comprovada. Mock não substitui validação contra o BFF.

O plano `PLANO-DESENVOLVIMENTO.md` permanece local e não versionado. Commits seguem Conventional Commits e a autorização vigente. Push, publicação de imagens e provisionamento Azure são etapas separadas dos comandos de desenvolvimento.
