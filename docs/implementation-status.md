# Naturally — estado da modernização

Atualizado em **14/12/2026, America/Sao_Paulo**. A modernização da `master`
parte de `b7505114dec0d67bdc6393dfafb0d28ebce082be` e termina com este registro
em C37. O plano aprovado permanece local em `PLANO-DESENVOLVIMENTO.md`,
ignorado por `.git/info/exclude`. A cópia local do legado está em
`.cache/migration/legacy-head-b750511.zip` com 137 arquivos verificados por SHA-256.

## Escopo implementado

- SPA Angular 22.3 com rotas por funcionalidade, design system, Atomic Design e
  Storybook. Configuração pública em JSON e proxy de mesma origem para `/api/v1`.
- Sessão pelo BFF, CSRF, cadastro, conta, recuperação e fluxos sociais em popup ou
  na própria aba. Descoberta, edição por etapas, perfis, relações, interações,
  contato e sugestões, imagens e exportação assíncrona de PDF. O contrato de
  `/reports` não recebe uma referência a conteúdo para moderação.
- [Quatro snapshots e hashes](../contracts/provenance.json), tipos gerados,
  mock local com estado e [lacunas contratuais](backend-gaps.md). O candidato
  local difere do HEAD e da árvore de trabalho do backend, mantido somente para leitura.
- Container sem root, workflows de qualidade e entrega, Helm e Bicep preparados.
  O envio dos commits ao GitHub dispara apenas o workflow de qualidade.
  Provisionamento, publicação de imagem e deploy permanecem separados.

## Evidências locais

Os resultados se referem à árvore integrada da modernização. Logs locais em `.cache/`.
A validação do candidato e os passos para reproduzi-la estão em
[Validação do BFF](bff-validation.md).

| Comando ou verificação | Alvo e resultado |
|---|---|
| `npm run contracts:check` | Quatro snapshots conferidos e geração verificada |
| `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run build` | Aprovados localmente |
| `npm run test:coverage` | 312/312 testes em 19 arquivos. Linhas 99,63%, instruções 99,14%, funções 99,81%, ramificações 98,19%. A verificação independente do relatório confirmou todos os 51 arquivos elegíveis acima de 90% nas quatro métricas. Ver `coverage-strict.log` e `coverage/naturally/coverage-summary.json` |
| `npm run test:mock` | 20/20 testes HTTP do mock local. Ver `mock-check.log` |
| `npm run mock:postman` e `npm run test:postman` | 8/8 cenários de identidade da suíte anterior repetidos via Postman CLI em loopback, porta 4301. Ver `postman-check.log` |
| `npm run catalog:check`, `npm run build-storybook`, `npm run test:stories` | 27/27 componentes e diretivas, compilação aprovada, 43/43 stories renderizadas em Chromium |
| `npm run test:e2e` | 11/11 jornadas com mock, incluindo OAuth simulado, prioridade da imagem de capa, teclado e axe em cinco páginas a 390 e 1440 px. Ver `e2e-strict.log` |
| `npm run test:visual` | 2/2 testes no Chromium Windows, quatro imagens comparadas em login e descoberta a 390 e 1440 px. Ver `visual-strict.log` |
| `npm run test:e2e:bff` | 4/4 jornadas no candidato isolado em 11/12. Um 503 foi injetado para testar retomada. Ver `bff-recheck.log` |
| `npm run test:e2e:bff -- tests/e2e/session.spec.ts` | 1/1 em 14/12 após ampliar o teste para perda do cookie durante o uso. Ver `bff-expiry.log`. Os quatro serviços foram novamente parados, preservando volumes |
| Docker, Helm 4.3.3, Bicep 0.49.2 | Build e smoke local do container, lint e renderização do chart, compilação Bicep. Sem execução remota dos workflows |
| `npm audit --audit-level=moderate` na raiz e em `tools/contracts` | Zero vulnerabilidades reportadas em 14/12. Ver `audit-current.log` e `audit-contracts-current.log` |
| Gitleaks com saída censurada | Nenhum achado na cópia dos arquivos atuais selecionados por `git ls-files -co --exclude-standard`. Um JWT no histórico legado. Ver [segurança](security.md) |

## Ambiente e decisões

Node 26.15.0 LTS, [release de segurança](https://nodejs.org/en/blog/release/v26.15.0)
[compatível com Angular](https://angular.dev/reference/versions), npm 11.21.3.
O ZIP Windows verificado tem SHA-256
`879421a4c4fc4c77a55c8e12ac1e1dadb3c4d4a52292d89d86a853468ba97f53`.
Os testes usaram `.cache/tools/node-v26.15.0-win-x64` sem alterar o Node global.

A instalação em Docker ainda emite avisos de depreciação para
`@angular/animations`, `@angular/platform-browser-dynamic`, `memfs` e
`node-abort-controller`. O adaptador do Storybook declara os dois pacotes Angular
como pares, com animações opcionais. A SPA usa `bootstrapApplication` de
`@angular/platform-browser`. Revisar essas dependências ao atualizar o adaptador.

## Sequência aprovada de 37 commits

Mapa de 14/12/2026 sobre `b750511`. São 342 caminhos únicos, com 194 arquivos
novos, 12 modificados e 136 removidos. Cada caminho pertence a um único lote.
Os identificadores C01 a C37 seguem a ordem cronológica a partir de `e306693`.
Para obter os hashes e os caminhos de cada revisão, execute
`git log --reverse --no-renames --name-status --oneline b750511..HEAD` no fechamento de C37.

C02 a C19 preparam os módulos em paralelo ao cliente anterior. C20 ativa as
dependências, o bootstrap e as rotas em conjunto. O build e a tipagem desse
commit (`5b134ed`) passaram em uma cópia isolada exportada com `git archive`,
usando as dependências locais. C21 a C24 retiram o legado. A conferência por
lote compara caminhos, operações e mensagem com o mapa aprovado. As demais
revisões intermediárias não tiveram uma compilação independente.

| Ordem | Mensagem | Novos | Modificados | Removidos | Total |
|---|---|---:|---:|---:|---:|
| C01 | `chore(repo): ignore local artifacts and pin Node LTS` | 1 | 1 | 0 | 2 |
| C02 | `feat(api): snapshot the four BFF contracts and provenance` | 7 | 0 | 0 | 7 |
| C03 | `build(api): generate and verify OpenAPI client types` | 8 | 0 | 0 | 8 |
| C04 | `test(mock): model recipe, community and media fixtures` | 5 | 0 | 0 | 5 |
| C05 | `test(mock): serve stateful identity and content scenarios` | 7 | 0 | 0 | 7 |
| C06 | `feat(ui): introduce Naturally branding and design tokens` | 8 | 0 | 0 | 8 |
| C07 | `feat(ui): add accessible controls and authentication layout` | 5 | 0 | 0 | 5 |
| C08 | `feat(core): validate public runtime settings and API errors` | 5 | 0 | 0 | 5 |
| C09 | `feat(auth): integrate BFF sessions and CSRF protection` | 11 | 0 | 0 | 11 |
| C10 | `feat(account): parse account contracts and validate forms` | 5 | 0 | 0 | 5 |
| C11 | `feat(auth): coordinate provider popups and social registration` | 4 | 0 | 0 | 4 |
| C12 | `feat(auth): add local sign-in, registration and account pages` | 3 | 0 | 0 | 3 |
| C13 | `feat(account): add recovery, profile and security settings` | 6 | 0 | 0 | 6 |
| C14 | `feat(recipes): validate recipe data and connect the HTTP client` | 3 | 0 | 0 | 3 |
| C15 | `feat(media): integrate image uploads and queued PDF exports` | 6 | 0 | 0 | 6 |
| C16 | `feat(recipes): add searchable discovery and recipe cards` | 3 | 0 | 0 | 3 |
| C17 | `feat(community): connect profiles, collections and feedback` | 6 | 0 | 0 | 6 |
| C18 | `feat(community): add recipe discussions and ratings` | 3 | 0 | 0 | 3 |
| C19 | `feat(recipes): compose detail and recover partial saves` | 5 | 0 | 0 | 5 |
| C20 | `build(frontend): activate Angular 22 and standalone navigation` | 9 | 8 | 9 | 26 |
| C21 | `chore(auth): remove legacy JWT services and environment files` | 0 | 0 | 15 | 15 |
| C22 | `chore(ui): remove retired auth pages and templates` | 0 | 0 | 55 | 55 |
| C23 | `chore(ui): remove obsolete atomic components` | 0 | 0 | 50 | 50 |
| C24 | `build(quality): replace legacy runners and enforce coverage` | 4 | 0 | 7 | 11 |
| C25 | `test(storybook): document shared navigation and account components` | 20 | 0 | 0 | 20 |
| C26 | `test(storybook): cover content and enforce catalog completeness` | 13 | 0 | 0 | 13 |
| C27 | `test(auth): verify sessions and provider flows in Chromium` | 3 | 0 | 0 | 3 |
| C28 | `test(content): exercise publication and the isolated BFF` | 3 | 0 | 0 | 3 |
| C29 | `test(ui): check accessibility and visual baselines` | 7 | 0 | 0 | 7 |
| C30 | `build(container): serve the SPA with unprivileged Nginx` | 4 | 1 | 0 | 5 |
| C31 | `build(dev): proxy the local BFF through Compose` | 3 | 1 | 0 | 4 |
| C32 | `build(azure): define AKS resources and deployment identity` | 2 | 0 | 0 | 2 |
| C33 | `build(helm): configure runtime, gateway and network policies` | 11 | 0 | 0 | 11 |
| C34 | `ci(quality): verify client, catalog and container changes` | 1 | 0 | 0 | 1 |
| C35 | `ci(aks): publish and promote approved images by digest` | 3 | 0 | 0 | 3 |
| C36 | `docs(agents): document contribution rules and adapted skills` | 7 | 0 | 0 | 7 |
| C37 | `docs(frontend): record architecture, security and validation evidence` | 3 | 1 | 0 | 4 |
| **Total** | **37 commits** | **194** | **12** | **136** | **342** |

Para a revisão local, os mapas em `.cache/revisao-commits/` listam todos os
caminhos nos dois sentidos. São artefatos ignorados, fora dos lotes. O arquivo
`docs/implementation-status.md` pertence a C37.

## Próximos passos e autorizações

1. Os 37 commits e o push para `origin/master` foram autorizados em 14/12/2026.
   Confirmar o SHA no remoto e conferir o resultado de Frontend quality para C37.
   A autorização não inclui publicação de imagens, provisionamento ou deploy.
2. Confirmar a situação do JWT legado com o proprietário. Manter o histórico intacto.
3. Conferir os contratos implantados, em especial as operações de comunidade.
   Revalidar sessões, uploads e PDF em homologação autorizada com fila ativa.
   Habilitar provedores somente após testar cada app registrado e seus callbacks HTTPS.
4. Validar OIDC, permissões, DNS, TLS e capacidade do AKS. Executar o pipeline em
   ambiente autorizado, conferir relatórios de segurança, smoke e rollback antes de promover a imagem.
