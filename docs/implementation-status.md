# Naturally — estado da modernização

## Etapa 8 · 30/12/2026 · America/Sao_Paulo

Frontend `master` em `78fa549`, C107–C112 publicados e
[CI aprovado na segunda tentativa](https://github.com/paduanton/naturally/actions/runs/52591790078).
Em 29/12, as duas medições mobile passaram em 20 repetições no Chromium e
12 em Firefox e WebKit com mock (`.cache/repeat113.log`). O ramo local e
remoto do BFF passou a `796af87`. Recipes agora tem OpenAPI versionado
igual ao snapshot integrado. A pilha isolada conferiu 553 arquivos,
101 pacotes e 52 rotas. `9de8bad` altera apenas as dependências PHP.
Os resultados estão vinculados a `796af87`. Não houve edição no servidor.

- `npm run test:coverage` passou 420/420 nos 59 arquivos elegíveis.
  Linhas 99,62%, instruções 99,09%, funções 99,41% e ramificações 97,20%.
  O mínimo por arquivo também passou. Antes do ajuste, seis casos de
  envio incerto e resposta divergente falharam em `.cache/red115.log`.
- `npm run test:mock` passou 25/25, incluindo o limite do campo de texto
  e a preservação da última gravação válida. O mock antigo recusava o
  corpo já em 16 KiB, antes da validação do campo.
- `npm run contracts:check` passou 7/7. O inventário integrado inclui 73
  operações documentadas e 13 provisórias. Lint, formatação, tipagem do
  Angular e tipagem estrita das jornadas alteradas passaram.
- Catálogo 31/31 e Storybook 73/73, incluindo criação sem confirmação.
  O build de produção (320,41 kB iniciais) passou nas seis medições de
  navegador. A imagem local com o build montado passou em
  `node infra/tests/container-smoke.mjs naturally:test --local-bundle`.
- Na primeira execução do BFF, 13/14 passaram. A troca entre contas
  ficou na tela anterior. Após aguardar a lista antes de reabrir o
  editor, o cenário passou duas vezes isolado. A consolidação é feita
  com a execução completa posterior, sem somar as repetições.
- `npm run test:e2e:identity` em `796af87` passou 21/21 no Chromium.
  Foram 14 jornadas principais, três com transporte OAuth simulado e
  quatro de e-mail com Mailpit. O navegador confirmou 47/47 operações
  diretas com 2xx na união das três suítes. Os dois GETs de navegação e
  os três GETs alternativos continuam separados. A pilha foi parada.
- O candidato passou 18/19 na primeira rodada, incluindo mídia e PDF com
  worker. O teste de recuperação de filtros foi corrigido para usar os
  cards efetivamente retornados. Na repetição completa, passaram 19/19
  testes na aplicação PHP e 3/3 com transporte social simulado.
  `npm run contracts:observed -- --candidate` confirmou os quatro hashes
  nos relatórios e 80/80 chamadas diretas na união das duas suítes.
  Worker e pilhas encerrados. Ver [evidências](bff-validation.md).
- A consulta final ao remoto em 30/12 confirmou
  `9de8badcafa654a56aad9e5c925b3023d137ca71`. A comparação integrada
  registrou código 0 em `candidate` e 1 em `head` e `worktree`. Os dois
  últimos têm documentos faltantes ou diferentes. O ramo ainda não
  oferece as rotas do candidato para mídia e comunidade.

- No mock, `npm run test:visual` passou 9/9 sem atualizar imagens.
  `npm run test:e2e` passou 41/41 em Chromium e `npm run test:browsers`
  passou 72/72 em Firefox e WebKit. `npm run contracts:observed` com
  `--mock` e `--browsers` confirmou 80/80 operações por navegador.

Os logs ficam
em `.cache`, incluindo `boot114.log`, `version115.log`, `version117.log`,
`quality117.log`, `contracts118.log`, `candidate118.log`,
`candidate119.log`, `container119.log` e `mock119.log`.

| Lote proposto | Escopo |
|---|---|
| C113 | Medição mobile no mesmo quadro e espera da saída do editor na troca de conta. |
| C114 | Fixação de Identity e Recipes em `796af87` com verificação dos contratos. |
| C115 | Normalização e limites do mock de receitas. |
| C116 | Validação antes da publicação, conferência das etapas e proteção contra envio duplicado. |
| C117 | Story interativa de recuperação após perda de resposta. |
| C118 | Jornadas compartilhadas, filtros com dados reais e relatório isolado do candidato. |
| C119 | Documentação, evidências e lacunas. |

Próximo passo após aprovação de C113–C119, criar os commits conforme
`.cache/revisao-commits/proposta-C113-C119.csv`. Push e acompanhamento
do CI dependem da autorização correspondente. Reavaliar mídia, PDF e
comunidade quando houver uma revisão integrada. Continuam pendentes
provedores externos, revisão implantada, validação do JWT histórico e AKS.
O plano da raiz permanece ignorado.

## Histórico da etapa 8 · Identity e Recipes · 29/12/2026

Frontend `master` em `e80582e` com alterações locais, America/Sao_Paulo.
[CI anterior](https://github.com/paduanton/naturally/actions/runs/52527421826)
aprovado até C106. As mudanças abaixo aguardam revisão e autorização de
commit e push. O plano da raiz permanece ignorado.

| Lote proposto | Entrega |
|---|---|
| C107 | Validar links do YouTube no formulário, parser e mock conforme o domínio de Recipes. |
| C108 | Selecionar o perfil de conteúdo por JSON público no Angular e Helm. |
| C109 | Manter receitas, conta e perfis disponíveis sem chamadas a mídia, PDF e interações ausentes. |
| C110 | Fixar a revisão do BFF e conferir rotas, operações diretas e evidências de navegador por revisão. |
| C111 | Exercitar o perfil de receitas no Storybook e validar sua composição. |
| C112 | Documentar os contratos, as três validações isoladas e os critérios de integração restantes. |

O servidor foi consultado em leitura. As pilhas do frontend usam extrações
Git em `.cache` e volumes separados. As [instruções de reprodução](bff-validation.md)
e a [matriz de integração](api-integration.md) distinguem o ramo versionado,
o candidato completo e as operações alternativas. As revisões intermediárias
`b2e9abb` e `247d37b` passaram 18 jornadas cada, com 42/42 e 44/44 chamadas
diretas respectivamente. Os resultados não são acumulados.

Em `304bad9` foram conferidos 547 arquivos, 101 pacotes e 52 rotas Laravel.
A jornada de receitas passou com criação, três coleções, atualização,
busca pública por tag e refeição, leitura agregada, três consultas públicas
alternativas, cancelamento e exclusão. A exclusão foi seguida de detalhe
ausente e busca vazia. A interface não chamou serviços ausentes.

- `npm run test:e2e:identity` passou 18/18 em Chromium contra o Laravel
  local de `304bad9`. Foram 11 jornadas principais, três sociais com
  transporte dos provedores simulado e quatro de e-mail com Mailpit.
  A consolidação registrou 47/47 operações diretas com 2xx, sendo 37
  de Identity e dez de Recipes. As duas navegações de autenticação e
  os três GETs alternativos não entram nessa contagem.
- `npm run test:coverage` passou 412/412 em 59 arquivos elegíveis, todos
  acima ou no limite de 90% nas quatro métricas. Linhas 99,58%, instruções
  99,03%, funções 99,40% e ramificações 97,12%.
- Lint, formatação, tipagem da aplicação e dos arquivos Playwright alterados,
  seis testes de contratos e 24 testes do mock passaram. O inventário
  integrado mantém 86 operações, 73 OpenAPI e 13 provisórias.
- Catálogo 31/31. Storybook 72/72 no Chromium, incluindo o detalhe sem
  serviços adicionais. O build inicial tem 320,41 kB e transferência
  estimada em 87,01 kB. As seis medições de `test:browser-build` passaram.
- Helm lint e renderizações com `runtime.recipesOnly` verdadeiro e falso
  passaram. O schema rejeitou uma string para essa opção.
- `node infra/tests/container-smoke.mjs naturally:test --local-bundle`
  passou com o build montado na imagem local. Cobriu saúde, configuração,
  cache, links diretos, cabeçalhos, separação da API e execução sem root.
- Os 17 exemplos de vídeo deram o mesmo resultado no domínio PHP, no
  frontend e no mock. Os casos extras de normalização foram incorporados
  aos testes de parser e de requisições do mock. Depois do ajuste, a
  jornada de receitas foi repetida isoladamente em Chromium com o BFF
  `304bad9` e passou 1/1. A pilha foi encerrada ao final.
- No mock integrado, `npm run test:visual` passou 9/9 sem alterar imagens.
  `npm run test:e2e` passou 40/40 e `npm run contracts:observed -- --mock`
  confirmou 80/80 operações diretas no Chromium. `npm run test:browsers`
  passou 70/70 em Firefox e WebKit. `npm run contracts:observed -- --browsers`
  confirmou 80/80 operações diretas em cada um. Esses números dizem
  respeito ao mock integrado, sem comprovar publicação das rotas.
- `gitleaks dir --redact=100` não encontrou segredos na cópia dos 289
  arquivos atuais selecionados por `git ls-files -co --exclude-standard`.
  O histórico tem verificação e tratamento separados.

Logs locais em `.cache` incluem `version108.log`, `version109.log`,
`version110.log`, `static110.log`, `quality111.log`, `parity111.log` e
`allmock110.log`, além da repetição em `replay111.log`. O arquivo local
`revisao-commits/proposta-C107-C112.csv`
nessa pasta relaciona 39 arquivos por lote. Os testes do parser e de rotas
em `recipes-api.spec.ts` foram separados na proposta. O mesmo vale para a
configuração pública e a injeção do perfil em `runtime-config.ts`.

Após revisão e autorização dos lotes, executar os commits incrementais e
acompanhar o CI se o push for autorizado. Na chegada de
nova revisão do servidor, comparar contratos e rotas antes de atualizar
os manifestos e reexecutar a pilha isolada. Os critérios para o BFF
completo estão em [lacunas](backend-gaps.md).
Permanecem externos o aceite com provedores reais, a confirmação da revisão
implantada, a confirmação de revogação do JWT histórico, a homologação e
a promoção em AKS.

## Etapas 8.1 a 8.4 · revisão local do frontend · 29/12/2026

Em `master` sobre `f04d58c`, America/Sao_Paulo. A [execução anterior](https://github.com/paduanton/naturally/actions/runs/52436224456)
refere-se a C94–C99. Os lotes C100–C106 foram aprovados para commit
e push em `master`. O plano da raiz segue
ignorado. Nenhum arquivo do backend foi alterado.

| Lote aprovado | Escopo |
|---|---|
| C100 | Corrigir carregamento de CSS sob CSP, limitar o log de acesso e testar o pacote e seus orçamentos no CI. |
| C101 | Ajustar navegação, controles, conta, detalhe e espaço reservado para a galeria. |
| C102 | Compartilhar a grade de receitas, estados de carregamento e ranking entre descoberta e coleções. |
| C103 | Levar o foco ao primeiro campo inválido de identidade, com testes de DOM. |
| C104 | Conferir interações no Storybook, acessibilidade pública e privada e navegação por teclado. |
| C105 | Ampliar a regressão visual para sete telas em três larguras. |
| C106 | Registrar a auditoria, limites das medições, segurança e próximos passos. |

Consulte a [auditoria local](frontend-audit.md) para método, medições e
critérios de aceite. Mapa por arquivo em `.cache/revisao-commits/proposta-C100-C106.csv`.
Validação em Windows, Node 26.15.0, mock local, sem integração real nesta rodada.

- Lint, formatação, tipagem da aplicação e dos testes Playwright alterados
  passaram. Contratos verificados com seis testes, 73 operações OpenAPI,
  13 provisórias e 80 chamadas diretas. Mock aprovado em 24/24 testes.
- `npm run test:coverage` passou 393/393. Linhas 99,54%, instruções 98,95%,
  funções 99,39% e ramificações 97,10%. O mínimo de 90% foi verificado
  globalmente e em cada um dos 59 arquivos elegíveis.
- Build de produção, seis medições no Chromium e smoke em Nginx com
  montagem local aprovados. Gitleaks aprovou a árvore atual e confirmou
  uma ocorrência no histórico. Ver [pendência do responsável](security.md).
- `npm run test:e2e` passou em 40/40. `npm run contracts:observed -- --mock`
  confirmou 80/80 no Chromium.
- `npm run test:browsers` passou em 70/70, com 35 jornadas por navegador.
  `npm run contracts:observed -- --browsers` confirmou respostas 2xx em
  80/80 chamadas diretas no Firefox e 80/80 no WebKit com mock.
- Catálogo verificado em 31/31 componentes e diretivas. O Chromium renderizou
  71/71 stories e passou as verificações de interação e estado em quatro delas.
- [Comparação do BFF local](backend-gaps.md) até `8476b52`. Só o candidato
  corresponde aos quatro snapshots. HEAD e árvore retornaram divergências.

- `npm run test:visual` passou 9/9 no Chromium, comparando as 21 imagens
  em Windows sem atualizar as referências.

O resultado do CI de C100–C106 deve ser conferido na execução do push de C106.
Logs locais em `.cache/quality105.log`, `.cache/prod105.log`,
`.cache/smoke106.log`, `.cache/journeys105.log` e `.cache/visual106.log`.

O próximo passo de integração exige comparar os contratos e as rotas de
uma revisão integrada versionada e executar as jornadas no mesmo BFF isolado.
Manter `emailVerificationIntent` desativado até verificar o destino. Faltam
aceite manual com tecnologias assistivas, confirmação sobre a credencial
histórica, provedores reais, métricas de campo, homologação e promoção em AKS.

## Etapa 8 · nova revisão de Identity e cobertura das integrações · 28/12/2026

Base do frontend em `master` até `10e27f5`, com
[CI aprovado](https://github.com/paduanton/naturally/actions/runs/52346015593).
Os lotes C94–C99 foram aprovados para commit e push em `master`.
O plano da raiz continua ignorado.

| Lote aprovado | Alteração |
|---|---|
| C94 | Fixar a revisão de Identity em `1c22d61` mantendo o hash OpenAPI. |
| C95 | Impedir no mock acesso de conta excluída, recuperação indevida de senha e restauração social de conta com senha. |
| C96 | Compartilhar jornadas entre mock e BFF, cobrir sete fluxos adicionais por navegador e observar a confirmação entre abas. |
| C97 | Respeitar o limite compartilhado de cadastro entre suítes do BFF e diagnosticar popups por etapa e status HTTP. |
| C98 | Exigir todas as chamadas diretas do mock em cada navegador no CI. |
| C99 | Atualizar procedência, evidências, reprodução e bloqueios. |

### Evidências sobre a base local · Windows e Node 26.15.0

- `node tools/contracts/compare.mjs` com `head`, `worktree` e `candidate`
  confirmou as [diferenças entre revisões](backend-gaps.md). A comparação
  com o manifesto integrado saiu com código 1 em HEAD e na árvore local
  por contratos ausentes ou diferentes, e com 0 no candidato. Apenas o lock
  do Composer avançou no ramo remoto. Nenhum arquivo do backend foi alterado.
- Em `a44e52c`, `node tools/identity-local.mjs check` validou 468 arquivos extraídos, 101
  pacotes e 39 rotas. As [três suítes locais](bff-validation.md) aprovaram
  17 jornadas, com 37/37 chamadas diretas e duas navegações verificadas.
  A primeira execução social teve dois timeouts de popup. A repetição com
  Socialite simulado passou 3/3. A pilha exclusiva foi parada.
- Em `1c22d61`, os 468 arquivos, os 101 pacotes e as 39 rotas coincidiram
  com a referência. A primeira execução passou 10/10 jornadas principais,
  3/3 sociais e 3/4 de e-mail. A interface indicou excesso de tentativas
  no cadastro da segunda conta. A repetição identificou uma condição de
  corrida no teste entre abas. O controle de cadastros e a observação da
  sessão estão descritos em [validação do BFF](bff-validation.md).
  Após as correções, `npm run test:e2e:identity` passou em sequência,
  com 10/10 principais, 3/3 sociais com transporte simulado e 4/4 de e-mail
  com Mailpit. As 37/37 chamadas diretas retornaram 2xx e as duas navegações
  foram verificadas. A pilha isolada foi parada.
- `npm run contracts:check` passou 6 testes, conferiu os quatro hashes e
  validou 86 operações (73 OpenAPI e 13 provisórias) com 80 chamadas
  diretas no cliente. `npm run test:mock` passou 24/24.
- Na rodada final com os prazos padrão do CI, `npm run test:e2e` passou
  33/33 e `npm run contracts:observed -- --mock` comprovou 80/80 no Chromium.
  `npm run test:browsers` passou 56/56 e
  `npm run contracts:observed -- --browsers` comprovou separadamente
  80/80 no Firefox e 80/80 no WebKit. Nos três navegadores a execução usou
  o mock local e registrou apenas as rotas parametrizadas com 2xx.
- `npm run lint`, `npm run typecheck`, `npm run format:check`, tipagem
  estrita dos testes Playwright modificados e `npm run build` passaram.
  O pacote inicial tem 318,13 kB e transferência estimada de 86,45 kB.
- `npm run test:coverage` passou 392/392. O limite de 90% foi verificado
  globalmente e nos 57 arquivos elegíveis. Totais de 99,46% em linhas,
  98,80% em instruções, 99,39% em funções e 97% em ramificações.

O mapa arquivo por lote fica em `.cache/revisao-commits/proposta-C94-C99.csv`.
Logs em `.cache` incluem `identity94.log`, `email94.log`, `social94.log`,
`mock95c.log`, `mockFinal99.log`, `quality97.log`, `type97c.log`,
`contractsLatest94.log`, `build99.log`, `cov99.log`, `identityLatest94.log`,
`identityFinal94.log` e `identityConfirmed94.log`.
O próximo passo de integração é comparar os quatro contratos e as rotas
de uma revisão integrada versionada, depois repetir as jornadas de conteúdo
contra essa mesma revisão isolada. Provedores cadastrados, confirmação do
ambiente implantado, homologação e entrega em AKS seguem pendentes.
Manter `emailVerificationIntent` desativado até verificar o destino.

## Histórico da etapa 8 · Identity e retornos do navegador · 28/12/2026 (America/Sao_Paulo)

Base do frontend `master` em `8e4151e`. [C85–C87](https://github.com/paduanton/naturally/actions/runs/52293458673)
foram enviados com CI aprovado. C88–C93 foram autorizados para commit e push
em `master`. O plano da raiz permanece ignorado. Nenhum deploy.

O ramo remoto do servidor e seu Git local apontam para `b880fe6`. A
[revisão de Identity](../contracts/identity-versioned.json) inclui a confirmação
de e-mail e seis resultados públicos de falha OAuth. A versão integrada dos
quatro contratos continua separada em [proveniência](../contracts/provenance.json).
Não houve escrita no repositório do servidor.

| Lote aprovado | Escopo |
|---|---|
| C88 | Fixar o Identity versionado, conferir suas operações e retirar a cópia de prévia de e-mail. |
| C89 | Interpretar falhas OAuth, proteger a confirmação no popup e orientar a recuperação na mesma aba. |
| C90 | Isolar a simulação da nova revisão e testar os dois comportamentos de callback. |
| C91 | Validar e-mail e OAuth em Chromium, consolidar as três suítes de Identity e recusar evidência incompleta. |
| C92 | Expor a configuração opcional no Helm, verificar os retornos no Nginx e documentar estados no Storybook. |
| C93 | Registrar evidências, contratos divergentes e pendências por destino. |

### Evidência local · Windows, Node 26.15.0

- `node tools/identity-local.mjs check` conferiu 468 arquivos, 101 pacotes
  Composer e 39 rotas. [Validação do BFF](bff-validation.md) com 10 jornadas
  de conta e sessão, quatro de e-mail e três de OAuth. As 37 chamadas diretas
  tiveram 2xx. As duas navegações foram verificadas pelo destino e status.
  Socialite executou com transporte simulado. Nenhum provedor externo foi usado.
- `npm run test:mock` passou 21/21. `npm run test:e2e` passou 26/26 e
  `npm run test:browsers` passou 42/42, incluindo cancelamento em popup
  e na mesma aba. Cada navegador observou 44/80 chamadas diretas contra mock.
  A contagem principal permanece em 86 operações, 73 OpenAPI e 13 provisórias.
- `npm run test:coverage` passou 392/392 com 99,46% em linhas, 98,80% em
  instruções, 99,39% em funções e 97% em ramificações. Os 57 arquivos passaram
  individualmente. O primeiro teste de recuperação misturava duas sessões em
  uma fixture. A rodada final usou sessões independentes.
- `npm run contracts:check` passou após incluir a terceira suíte na prova
  de completude. `npm run build-storybook` e `npm run test:stories` renderizaram
  67/67 stories. As três novas foram conferidas em 390 e 1280 px no Chromium.
  O Helm renderizou as duas opções booleanas e rejeitou a string equivalente.
- Build Angular, tipagem, lint, formatação e catálogo (30/30) aprovados.
  `npm run test:visual` passou 2/2 sem atualizar referências.
  `node infra/tests/container-smoke.mjs naturally:test --local-bundle` aprovou
  os deep links e a separação da API, inclusive o POST de e-mail. O teste
  usou o build local montado em leitura e não publicou imagem.

O mapa de revisão dos 39 arquivos está em
`.cache/revisao-commits/proposta-C88-C93.csv`. Logs locais em `.cache`:
`identity89.log`, `email88.log`, `social93.log`, `cov93.log`, `chromium91.log`,
`browsers91.log`, `visual93.log` e `story-ui93.log`. A pilha foi parada.

O próximo passo após o CI é comparar o pacote integrado do BFF
com o manifesto antes de mudar o destino ou habilitar o POST por ambiente.
Sem confirmação dos contratos implantados, dos aplicativos OAuth reais e
do AKS. Ver [lacunas](backend-gaps.md) para responsabilidades e bloqueios.

## Etapa 8 · correções C85–C87 de 28/12/2026

Base `6e30ff3` em `master` após o envio de C75–C84. As duas tentativas da
[execução anterior](https://github.com/paduanton/naturally/actions/runs/52288895803)
mostraram o campo “Seu nome” vazio e inválido no cadastro social. Os dois
formulários compartilham rótulos e o fechamento do popup pode anteceder a
navegação da janela principal.

Validação local no Windows com Node 26.15.0 e npm 11.21.3:

- C85 · Playwright com `-c playwright.browsers.config.ts --grep "voltar do cadastro preserva" --repeat-each 3`
  passou 6/6 contra o mock em Firefox e WebKit. A jornada aguarda a URL social,
  verifica o destino privado e ambos os valores antes do envio. Sem retries extras.
- C86 · `npm ci`, `npm ls domutils` e `npm audit --audit-level=moderate` na raiz
  e auditoria em `tools/contracts` passaram. As duas auditorias retornaram zero
  vulnerabilidades. Os overrides de `renderkid@3.0.0` reutilizam os parsers
  que já resolvem `domutils@4.1.2`. Validei a renderização de erros com
  PrettyError e html-webpack-plugin e a compilação com `npm run build-storybook`.
  Reavaliar os overrides quando a dependência aceitar esses parsers diretamente.
- C87 · Com `GITHUB_ACTIONS=true`, `CI=true` e `VITEST_MAX_WORKERS=1`,
  o reporter detalhado reproduziu 10 erros de IntersectionObserver em três
  suítes. Após controlar os blocos adiados pelo TestBed, `npm test -- --coverage --reporters=verbose`
  passou 384/384 sem esses erros. `node tools/coverage.mjs` aprovou os 56
  arquivos e os quatro limites globais, com 96,96% em ramificações.

Próxima validação externa após o CI: confirmar os contratos implantados e
os callbacks HTTPS com aplicativos autorizados em homologação. Os testes
sociais desta rodada usaram provedores simulados.

## Etapa 8 · retomada de 24/12/2026 (America/Sao_Paulo)

Frontend `master` em `66b8d26`, igual ao remoto na conferência. Os lotes
C75–C84 seguem locais, sem commit. O arquivo ignorado
`.cache/revisao-commits/proposta-C75-C84.csv` relaciona arquivos e lotes,
inclusive os dois arquivos com mudanças de sessão e e-mail em etapas distintas.
O plano na raiz continua fora do Git. A aprovação de commit e push abrange até C74.

O HEAD e o remoto de `naturally-server` avançaram para `4315d53` e depois
`cf6d8ea`. Ambas as mudanças afetam somente o lockfile. A comparação
de `head`, `worktree` e `candidate` continua com os resultados documentados
em [lacunas](backend-gaps.md). O inventário principal possui 86 operações,
incluindo 13 provisórias e 80 chamadas diretas. O POST de confirmação por
e-mail pertence a [outro candidato](bff-validation.md) e vem desligado.

| Verificação local com Node 26.15.0 | Resultado |
|---|---|
| `node tools/identity-local.mjs check` | 465 arquivos, PHP 8.5.13, 101 pacotes, 38 rotas. |
| `ng test --watch=false --coverage` com `VITEST_MAX_WORKERS=1` e `node tools/coverage.mjs` | 384/384 em 23 arquivos. Linhas 99,46%, instruções 98,79%, funções 99,39%, ramificações 96,96%. Todos os 56 arquivos acima dos quatro limites. Uma execução anterior perdeu dois processos por timeout e foi descartada. |
| `node tools/operations.mjs`, TypeScript, ESLint, Prettier, `ng build` e Nginx `--local-bundle` | Aprovados. O teste de Nginx usou o build montado em leitura. |
| `node tools/test-bff-social.mjs --identity --timeout 240000` | 3/3 com Socialite e transporte simulado. Sem credenciais reais de provedor. |
| Identity `4315d53` com OPcache e Playwright | 10/10. Somadas às três jornadas sociais da mesma revisão, 36/36 chamadas diretas com resposta 2xx e 37/38 operações com 2xx, contando navegações. O callback social pode redirecionar com 303. |
| Identity `cf6d8ea` | Contrato, 465 arquivos, PHP 8.5.13, 101 pacotes e 38 rotas reconferidos. No recorte de quatro jornadas passaram as duas de e-mail e a retomada de sessão. A de logout e novo login excedeu 25 s durante o login e passou isoladamente com o mesmo limite. O recorte não repete as demais jornadas de `4315d53`. |
| Prévia `sec24-email-7903f6c6`, `playwright.email.config.ts` | 3/3 em Chromium e Mailpit, com sessão ativa, após login e recusas de conta divergente ou intenção ausente. A opção foi habilitada apenas no navegador do teste. |
| Playwright com mock na revisão local | 6/6 em Chromium, 3/3 em Firefox e 3/3 em WebKit nos recortes alterados. O primeiro ensaio completo de Chromium passou em 24/25 e revelou a expectativa antiga de botão desabilitado. A regressão corrigida exige formulário ausente e consulta disponível. |
| `test:visual` e Storybook | 2/2 em Chromium, 390 e 1440 px, sem alterar referências. 30/30 componentes e diretivas e 64/64 stories. Cinco estados de sessão e e-mail em 390 e 1280 px sem rolagem horizontal, incluindo foco e confirmação por teclado na story sintética. |

O primeiro teste de retomada em `10055ab` encontrou sessão não confirmada
depois do login. A mesma jornada passou isoladamente e na primeira execução
conjunta em `4315d53`. A causa da falha antiga não foi demonstrada. Quatro
jornadas de conta nessa execução conjunta excederam o tempo no cadastro.
Uma segunda tentativa em série também teve timeouts. A execução com
OPcache passou com o mesmo limite de 25 s por ação. Logs em
`.cache/c81-identity-opcache.log` e `.cache/c81-observed-opcache.log`.
Na primeira prévia de e-mail (`sec22-email-c92f1c9e`), 2/3 jornadas passaram.
O caso com sessão ativa excedeu os 25 s ainda no cadastro da conta de teste.
Os casos de login após abrir o link e de conta divergente passaram com Mailpit.
A configuração específica dessa suíte agora admite 90 s de espera para a
pilha local. O limite do produto e os códigos HTTP esperados não mudaram.
A revisão `sec24-email-7903f6c6` preserva o contrato e o código da anterior.
Os serviços Docker iniciados para estas validações foram encerrados. Os
volumes de teste foram preservados. O próximo passo é revisar os lotes C75–C84
para aprovação de commit e push. Na próxima revisão integrada do servidor,
comparar os contratos e as rotas, repetir as jornadas de e-mail e só ativar a
opção se o destino suportar o POST e os redirecionamentos.
Ver `.cache/c84-identity-test.log`, `c84-login.log`, `c84-email-e2e.log`,
`c84-chromium.log`, `c84-browsers.log`, `c84-visual.log` e `c84-stories.log`.
Permanecem externos a
integração no servidor, OAuth real e as verificações de produção descritas abaixo.

## Etapa 8 · após C74 em 22/12/2026 (America/Sao_Paulo)

Base do frontend `66b8d26`, igual a `origin/master`, com
[CI de C74 aprovado](https://github.com/paduanton/naturally/actions/runs/51122263649).
Revisão local sem commit. O [servidor](backend-gaps.md) permanece em
`c314a6d`. As comparações de `head` e `worktree` continuam divergentes.
Os quatro hashes de `candidate` conferem. O backend foi consultado em leitura.

- A inicialização de uma rota privada aproveita a consulta de sessão inicial.
  Login e cadastro suspendem a entrada de dados em indisponibilidade. Um
  cadastro aceito seguido de erro em `/auth/me` oferece a consulta da sessão
  sem reenviar o cadastro. O retorno respeita o destino interno validado.
- Links de receita inválidos seguem para a tela 404. O cliente rejeita
  respostas de detalhe e atualização com outro ID. A edição não avança
  para o salvamento das coleções se a identidade da receita divergir.
- O teste de Nginx agora cobre também os destinos de conta, recuperação,
  detalhe e edição e a separação das rotas dos três provedores.

| Verificação com Node 26.15.0 | Resultado local |
|---|---|
| `VITEST_MAX_WORKERS=2` e `NG_BUILD_MAX_WORKERS=2`, Angular CLI `test --watch=false --coverage` e `node tools/coverage.mjs` | 370/370 em 23 arquivos. Linhas 99,42%, instruções 98,78%, funções 99,54%, ramificações 96,84%. Todos os 56 arquivos elegíveis passaram nos quatro limites. Dois recortes iniciais tiveram timeout ao iniciar os processos do Vitest. |
| `test:mock`, `contracts:check` e `node tools/contracts/compare.mjs` para cada origem | 20/20 no mock e 5/5 nas ferramentas. 86 operações, 73 documentadas, 13 provisórias. 80 chamadas diretas conferidas no inventário estático. |
| `catalog:check`, `build-storybook`, `test:stories` | 30/30 componentes e diretivas, 61/61 stories renderizadas em Chromium. |
| TypeScript, ESLint, Prettier e Angular CLI `build` | Aplicação e tipagem das duas jornadas alteradas aprovadas. |
| `docker compose config --quiet` e `node infra/tests/container-smoke.mjs naturally:test --local-bundle` | Compose válido. Nginx com o build montado em leitura, 17 links de interface, oito rotas de API, cache, cabeçalhos, saúde e usuário 101. Sem publicar imagem. |

Próximo passo de integração. Confrontar a próxima revisão integrada com o
manifesto, as 86 rotas e os testes de navegação. Repetir as jornadas no
ambiente isolado com fila. Aguardam o servidor os 13 contratos provisórios,
os retornos visuais de e-mail e OAuth e a projeção de métodos de acesso.
Continuam externos a homologação com provedores registrados, confirmação
do JWT histórico, OIDC, DNS, TLS, AKS, promoção e rollback.
O plano permanece ignorado. A aprovação anterior abrange até C74.

## Etapa 8 · após C68 em 18/12/2026 (America/Sao_Paulo)

Base do frontend em `ee54d36`, igual a `origin/master`, com
[CI de C68 aprovado](https://github.com/paduanton/naturally/actions/runs/50374931560).
As mudanças abaixo estão no worktree do frontend. O backend permanece em
somente leitura. O plano local continua ignorado.

- O ramo remoto e o HEAD local do servidor passaram a `c314a6d`, com mudança
  exclusiva no tempo do job de cobertura. Os contratos têm as mesmas
  [pendências de integração](backend-gaps.md). A comparação completa confere
  no candidato e continua divergente nos alvos `head` e `worktree`.
- Diretório e busca retomam a página correta sem repetir cartões. Falhas
  de categorias ou refeições permitem recarregar apenas os filtros afetados.
  O editor aguarda os dados antes de exibir o formulário e preserva as
  confirmações entre tentativas. O PDF respeita o prazo de consulta,
  verifica o identificador e o arquivo, e orienta uma nova solicitação
  quando a receita muda. Ver [comportamentos e limites](api-integration.md).
- Candidato isolado no Chromium com fila real. [Recortes do BFF](bff-validation.md)
  passaram em 6/6 e 3/3, com dois testes repetidos. O serviço de OAuth
  simulado não foi necessário para esses fluxos. Serviços encerrados.

| Verificação local com Node 26.15.0 | Resultado |
|---|---|
| Angular CLI `test --watch=false --coverage` e `node tools/coverage.mjs` | 365/365 em 23 arquivos de teste. Linhas 99,41%, instruções 98,79%, funções 99,53% e ramificações 96,86%. Os 56 arquivos elegíveis cumpriram os quatro limites individuais. |
| Testes do mock e dos contratos | 20/20 no mock HTTP e 5/5 nas ferramentas. Quatro snapshots conferidos e 86 operações no inventário de rotas. |
| Playwright com mock | 23/23 em Chromium e 36/36 em Firefox e WebKit. Inclui cadastro, acessibilidade, filtros recusados, recuperação de falha parcial e invalidação do PDF em outra aba. |
| Regressão visual | 2/2 em Chromium. Login e descoberta conferidos em 390 e 1440 px sem alterar referências. Log em `.cache/c73-visual.log`. |
| `catalog:check`, `build-storybook`, `test:stories` | 30/30 componentes e diretivas, 60/60 stories renderizadas. Conferência de larguras 390 e 1280 px em três novos estados e recuperação das categorias por teclado. |
| Verificações estáticas e build | TypeScript da aplicação e da jornada alterada, ESLint, Prettier, compilação de produção e `git diff --check` aprovados. |

A execução do Firefox registrou uma rejeição na importação de um módulo
de recarregamento do Angular durante o cadastro. O servidor iniciado pelo
Playwright com `npm run dev:mock -- --e2e` desabilita HMR e live reload.
O desenvolvimento com `npm run dev:mock` preserva o comportamento anterior.
O recorte de cadastro e acessibilidade no Firefox passou novamente em 4/4
sem a rejeição. Evidências na pasta ignorada `.cache`, em `c72-coverage.log`,
`c72-e2e.log`, `c72-browsers.log`, `c72-stories.log` e `c73-firefox.log`.
O mapa dos lotes propostos está em `.cache/revisao-commits/proposta-C69-C74.csv`.

Próximo passo de integração. Comparar o próximo runtime versionado com o
manifesto e o inventário. Incorporar apenas diferenças confirmadas e
reexecutar no ambiente isolado com fila. Pendentes a revisão integrada,
os 13 contratos provisórios, os retornos por navegação, as capacidades da
conta e a homologação OAuth real. Para produção, permanecem a confirmação
do JWT histórico pelo responsável, OIDC, DNS, TLS, AKS e os testes de
promoção e rollback. A aprovação anterior cobriu até C68.

## Etapa 8 · revisão de 18/12/2026 (America/Sao_Paulo)

Base `master` e `origin/master` em `7942579`. C59–C64 enviados e
[CI de C64 aprovado](https://github.com/paduanton/naturally/actions/runs/50074163528).
Mudanças desta rodada restritas a testes, ferramentas e documentação do
frontend. O plano local continua ignorado. Backend consultado em leitura.

- O ramo remoto `feature/modernize-naturally` e o HEAD local permanecem em
  `10055ab`. `npm run contracts:compare -- candidate` confere os quatro hashes.
  Os alvos `head` e `worktree` não passam na comparação completa pelas
  [diferenças registradas](backend-gaps.md).
- [Identity a partir do Git](bff-validation.md) passou em 9/9 jornadas locais
  e 3/3 sociais com provedores simulados. As 38 rotas correspondem ao OpenAPI.
  A união cobre 36/36 chamadas diretas. As duas navegações têm asserções
  próprias. O limitador de cadastro continua ativo e os testes agora espaçam
  os envios antes da submissão.
- O candidato integrado passou em 14/14 na API normal, com fila ativa, e
  3/3 com Socialite e provedores simulados. As 80 chamadas diretas registraram
  respostas 2xx. As duas navegações foram exercitadas. Quatro GETs alternativos
  são dispensáveis para as jornadas atuais. Nada disso comprova publicação.
- No mock local, `npm run test:e2e -- tests/e2e/session.spec.ts tests/e2e/content.spec.ts --reporter=list --output=test-results/registration-mock`
  passou em 8/8, incluindo o auxiliar compartilhado de cadastro e as falhas
  de CSRF. Evidência em `.cache/c65-registration-mock.log`.
- `npm run contracts:check` passou com cinco testes das ferramentas e
  conferiu 86 operações, das quais 73 estão em OpenAPI e 13 são provisórias.
  Lint, tipagem da aplicação, tipagem estrita dos testes alterados e formatação
  passaram. A preparação foi exercitada em pasta temporária, com proteção
  contra sobrescrita e detecção de arquivos adicionais no runtime.

Em `.cache`, a matriz `api-map/integracoes-10055ab-candidato.csv` discrimina
as operações por alvo. O mapa `revisao-commits/proposta-C65-C68.csv` identifica
os arquivos por lote. Os logs locais são `identity-10055ab/verified.log`,
`c65-candidate.log` e `c65-candidate-social.log`.

Próximo passo para fechar a etapa 8. Quando o ramo consolidar os demais
módulos, comparar os quatro snapshots e as rotas da revisão integrada,
resolver as 13 operações provisórias e repetir as jornadas com fila ativa.
Validar as respostas por navegação quando o servidor oferecer retorno visual.
Ainda faltam testes com aplicativos OAuth registrados e homologação HTTPS.
Para a etapa 9, confirmar o tratamento do JWT histórico com o proprietário,
validar OIDC, DNS, TLS e AKS, executar as verificações de segurança, smoke e
rollback e promover a imagem por digest em ambiente autorizado.
Novos commits, push, publicação de imagens e deploy dependem de aprovação.

## Etapa 8 · revisão de 17/12/2026 (America/Sao_Paulo)

Base da implementação no worktree principal, `master` e `origin/master` em
`e20ee9d`. C54–C58 foram enviados e os três jobs do
[CI de C58](https://github.com/paduanton/naturally/actions/runs/49889146520)
passaram. Os lotes C59–C64 foram aprovados em 17/12 para commit e envio
a `origin/master`. O plano continua ignorado.
O backend foi consultado somente para leitura. A nova revisão remota
`10055ab` coincide com o OpenAPI de Identity do manifesto. A
[conferência por fonte](backend-gaps.md) preserva a distinção entre a branch,
a árvore de trabalho e a cópia isolada do candidato.

O cadastro local e o popup preservam o destino interno. A continuação do
login social fica vinculada à finalidade e à conta. O frontend avisa as
demais abas após mudanças sensíveis. A sessão de uma rota privada é
reconsultada ao recuperar o foco. Uma falha de leitura permite tentar de novo.
A edição de receita fica restrita à conta inicial e verifica a sessão entre as
etapas de gravação. Os links de verificação assinados ainda terminam em 204.

Em Windows com Node 26.15.0, `npm run test:e2e:bff` passou em 10/10 antes
do ajuste adicional do editor. `npm run test:e2e:bff:social` passou em 3/3
com provedores simulados. Após o ajuste do editor e do layout de segurança,
o recorte do BFF passou em 4/4, incluindo a troca de conta em outra aba.
Três dessas jornadas repetem casos anteriores. A união confirmou 80/80
chamadas diretas da SPA. Serviços locais encerrados, volumes preservados.
Ver [reprodução e limites](bff-validation.md).

| Verificação local sobre C58 | Resultado em 17/12 |
|---|---|
| `npm run contracts:compare -- head`, `worktree` e `candidate` | Divergências nas duas primeiras fontes. Os quatro hashes do candidato conferem. |
| `npm run contracts:check` e `npm run test:mock` | 3/3 testes de referências, 86 operações, 20/20 testes HTTP com mock. |
| `npm run test:coverage` | 352/352. Linhas 99,43%, instruções 98,80%, funções 99,52%, ramificações 97,07%. Piso de 90% global e em cada um dos 55 arquivos elegíveis. |
| `npm run test:e2e` e `npm run test:visual` | 22/22 Chromium com mock, 2/2 visuais em 390 e 1440 px. Referências preservadas. |
| `npm run test:browsers` | 34/34 com mock, 17 por navegador em Firefox e WebKit. A primeira tentativa encontrou sete erros no 302 sintético do Playwright em WebKit. A página simulada agora inicia a navegação ao callback nos três navegadores. |
| `npm run catalog:check`, `npm run build-storybook`, `npm run test:stories` | 30/30 componentes e diretivas. 56/56 stories renderizadas. Conferidos o botão de continuação na story de popup bloqueado e o formulário de edição. |
| `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run build` | Aprovados. Tipagem estrita avulsa dos testes Playwright alterados também aprovada. |
| `node infra/tests/container-smoke.mjs naturally:test --local-bundle` | Build de produção montado em leitura em runtime Nginx local. Doze links diretos, caches, callbacks, cabeçalhos e usuário sem root. A criação de uma nova imagem e o gateway de produção ficam fora desse teste. |
| `gitleaks dir --redact=100` | Gitleaks 8.30.1 sem achados em cópia dos 249 arquivos atuais de `git ls-files --cached --others --exclude-standard`. A verificação do histórico permanece separada. |

O mapa por arquivo fica em `.cache/revisao-commits/proposta-C59-C64.csv`.
As observações por método, rota e alvo ficam em `.cache/api-map/operacoes-C58-local.csv`.
Os logs de execução estão em `.cache/c59-*.log` e `.cache/c60-*.log`.

Próximo passo de integração com o servidor quando o ramo consolidar os módulos
pendentes. Executar `npm run contracts:compare -- head`, conferir as rotas de
comunidade, preparar uma cópia isolada dessa revisão com o lockfile atualizado
e repetir as duas suítes do BFF. Se houver mudança no retorno por e-mail ou
no callback OAuth, validar sucesso, cancelamento e expiração por navegação.

Continuam pendentes a revisão integrada do servidor, aplicativos OAuth reais,
verificação do JWT histórico com o responsável e homologação autorizada em HTTPS.
Commits e envios posteriores a C64, publicação de imagem e deploy exigem aprovação.

## Etapa 8 · integrações em 16/12/2026 (America/Sao_Paulo)

Base dos lotes C54–C58 no worktree principal em `master`, commit `7f60044` (C53).
O [CI de C53](https://github.com/paduanton/naturally/actions/runs/49796153770)
terminou com sucesso. As verificações abaixo foram executadas localmente após esse CI.
O plano continua ignorado. O servidor foi consultado somente para leitura.

O ramo remoto do BFF `feature/modernize-naturally` e seu HEAD local estavam em
`34b6063`. Os avisos após cadastro entraram no ramo. O contrato versionado ainda
tem uma referência ausente a `PublicProfile`. As comparações com `head` e
`worktree` indicaram diferenças e a comparação com `candidate` confirmou os
quatro hashes. Consulte [pendências por fonte](backend-gaps.md).

Na tela de confirmação, voltar à aba reconsulta a sessão pendente. No cadastro
social, o endereço precisa estar confirmado antes da escolha de nome e usuário.
O novo teste isolado usa o Socialite do candidato e simula o provedor externo.
As instruções e os limites estão em [validação do BFF](bff-validation.md).

| Verificação no Windows com Node 26.15.0 | Resultado local |
|---|---|
| `npm run contracts:check` | 3/3 testes de referências, 4 snapshots, 73 operações OpenAPI e 13 provisórias. |
| `npm run test:e2e:bff` e `npm run test:e2e:bff:social` | 10/10 e 3/3. A união cobriu as 80 chamadas diretas. Link assinado com 204, callback com 303 e cancelamento com 401 JSON. Foco da janela disparado pelo teste. Serviços parados, volumes preservados. |
| `npm run test:mock`, `npm run test:e2e` e `npm run test:browsers` | 20/20 HTTP, 19/19 Chromium e 16/16 Firefox e WebKit com mock. |
| `npm run test:visual` | 2/2 no Chromium com mock. Login e descoberta em 390 e 1440 px, sem atualizar as referências. |
| `npm run test:coverage` | 343/343. Linhas 99,42%, instruções 98,78%, funções 99,51% e ramificações 97,07%. Piso de 90% global e nos 55 arquivos elegíveis. |
| `npm run catalog:check`, `npm run build-storybook`, `npm run test:stories` | 30/30 componentes e diretivas, 55/55 stories. Conferidos no Chromium os dois estados do e-mail no cadastro social. |
| `npm run lint`, `npm run typecheck`, `npm run format:check` e `npm run build` | Aprovados localmente. |

Os mapas locais estão em `.cache/api-map/operacoes-C53-local.csv` e
`.cache/revisao-commits/proposta-C54-C58.csv`. Commit e push dos cinco lotes
para `origin/master` foram aprovados em 16/12. Próxima conferência do BFF com
`npm run contracts:compare -- head` assim que o ramo incluir a revisão completa.
Repetir as jornadas contra essa revisão e testar o retorno das abas em navegadores
reais, inclusive no celular. Em homologação, validar login e cancelamento nas
aplicações HTTPS registradas. A etapa 9 ainda depende das verificações de
[segurança](security.md) e dos [passos de entrega](#próximos-passos-e-autorizações).

## Etapa 8 · retorno do CI em 16/12/2026 (America/Sao_Paulo)

Os 12 commits C41–C52 foram enviados para `origin/master`. O GitHub confirmou
`9de7fb4cbd56b9a8f2db46e31baac3165a0464b7`. Os 60 arquivos e as mensagens
conferem com o mapa local `.cache/revisao-commits/commits-C41-C52.csv`.

Na [execução de C52](https://github.com/paduanton/naturally/actions/runs/49794321865),
`visual` e `infrastructure` passaram. Em `verify`, 15 dos 16 testes de Firefox e
WebKit passaram. O axe apontou `color-contrast` na verificação de e-mail em WebKit.
Ao congelar a animação no primeiro quadro, a falha se repetiu nos dois navegadores.
Na tela estabilizada a mesma auditoria passou.

A correção de C53 preserva o deslocamento de 3 px e mantém a página opaca durante
a entrada. O teste agora audita o primeiro quadro e a página estabilizada, com
os mesmos critérios WCAG. No Windows, `npm run test:browsers` passou em 16/16
com mock. Também passaram `npm run test:e2e -- verification.spec.ts` (3/3 no
Chromium), `npm run test:visual` (2/2), o build e a formatação dos arquivos de
código alterados. Os logs locais estão em `.cache/contrast-*.log`. O commit e o
push de C53 foram aprovados em 16/12. A execução de `Frontend quality`
associada ao SHA de C53 terminou com sucesso.

## Etapa 8 · integração local em 15/12/2026 (America/Sao_Paulo)

Base dos lotes C41–C52 em `master`, commit `51d1727`. Commit e push aprovados em 16/12/2026.
O plano permanece fora do Git. Backend consultado em modo de leitura em `ee04f9b`.
O ambiente de testes usa a cópia isolada do candidato de `contracts/provenance.json`.
O último commit observado no servidor altera CI. A confirmação de e-mail consultada
ainda devolve 204 e a documentação do retorno futuro ainda não está na árvore local.

Implementados consulta de verificação, reenvio, retomada de navegação após login,
feedback de recuperação e restauração, preparo com checklist, prévia do editor,
reordenação, filtros removíveis, consulta independente de comentários e avaliações,
galerias editáveis e recuperação parcial das coleções. A matriz de operações e as
instruções de validação ficam em [integração](api-integration.md).

O perfil mantém o feedback durante a reconsulta dos dados. A troca de conta impede
que resultados atrasados sejam exibidos à nova pessoa. O popup de confirmação
e vínculo revalida a conta ativa. Cadastro social e PDF respeitam o limite de
tentativas com retomada manual.

### Evidências da árvore local sobre C40

| Verificação | Resultado local |
|---|---|
| `npm run contracts:check` e `npm run contracts:routes -- .cache/api-map/routes.json` | 4 snapshots, 86 operações do candidato, 73 em OpenAPI e 13 provisórias. |
| `npm run test:e2e:bff` | 10/10 no Chromium, 69 chamadas diretas e a confirmação de e-mail com 204. A abertura posterior da tela Angular foi explícita. Serviços de teste parados, volumes preservados. |
| `npm run test:e2e` | 19/19 no Chromium com mock. 44 operações diretas, incluindo as 11 de conta social e primeira senha sem sucesso observado no BFF. |
| `npm run test:browsers` | 16/16 no subconjunto com mock em Firefox e WebKit, incluindo teclado e axe em 390 e 1440 px. |
| `npm run test:visual` | 2/2 no Windows, quatro comparações. A referência móvel do login foi atualizada para o novo link de destaques no rodapé. |
| `npm run test:coverage` | 341/341 testes em 23 arquivos. Linhas 99,41%, instruções 98,77%, funções 99,51%, ramificações 97,10%. Meta de 90% aprovada globalmente e em todos os 55 arquivos elegíveis. |
| `npm run test:mock` | 20/20 testes HTTP locais. |
| `npm run catalog:check`, `npm run build-storybook` e `npm run test:stories` | Catálogo com 30/30 componentes e diretivas. 54/54 stories renderizadas. |
| `npm run lint`, `npm run typecheck`, `npm run format:check` e `npm run build` | Aprovados localmente com Node 26.15.0. |

Consulte [validação do candidato](bff-validation.md) para reprodução e limites.
Os logs em `.cache/` e os relatórios do Playwright são locais. A união das
observações cobre as 80 chamadas diretas. OAuth com Google, Facebook e X foi
simulado. O callback, o redirecionamento de e-mail, os contratos publicados e
o workflow remoto deste lote continuam sem aceite em ambiente externo.

O mapa de revisão fica em
`.cache/revisao-commits/proposta-C41-C52.csv`. Quando houver a nova revisão do BFF,
comparar contratos e rotas, revisar o retorno do link assinado e repetir a jornada
de e-mail por navegação real antes de atualizar as evidências.

## Histórico até C40

Atualizado em **15/12/2026, America/Sao_Paulo**. C40 acrescenta dois testes de
sessão à revisão `d5d5023214bb92061c283f32a816fe63bbc08f37` (C39), confirmada
na `master` remota antes deste lote. A modernização parte de
`b7505114dec0d67bdc6393dfafb0d28ebce082be`.
O plano aprovado permanece local em `PLANO-DESENVOLVIMENTO.md`,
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

## Resultado no GitHub

| Revisão | Resultado do workflow Frontend quality |
|---|---|
| [C37 · ecefc1d](https://github.com/paduanton/naturally/actions/runs/49291963513) | A ação de instalação do Helm falhou porque o arquivo de entrada estava ausente. |
| [C38 · 3eaa219](https://github.com/paduanton/naturally/actions/runs/49300945789) | A correção da referência de `azure/setup-helm` em `quality.yml` e `deploy.yml` manteve o Helm 4.3.3. O Trivy bloqueou a imagem por 28 alertas altos e 5 críticos. |
| [C39 · d5d5023](https://github.com/paduanton/naturally/actions/runs/49302405218) | A atualização do `Dockerfile` para Alpine 3.24.4 e Nginx 1.30.9 passou em `infrastructure`, `verify` e `visual`. A imagem passou no teste sem root e teve zero alertas altos ou críticos na varredura. |
| [C40 · 51d1727](https://github.com/paduanton/naturally/actions/runs/49542413233) | Workflow aprovado. |
| [C52 · 9de7fb4](https://github.com/paduanton/naturally/actions/runs/49794321865) | Contraste insuficiente durante a entrada da página em WebKit. Diagnóstico acima. |

Em C39, o CI confirmou 312 testes unitários, 20 testes HTTP do mock, 11 jornadas
com mock, 51 arquivos elegíveis na cobertura, 27 componentes e diretivas no catálogo
e 43 stories renderizadas. Os testes com o BFF isolado estão registrados à parte.
O workflow de qualidade não publicou a imagem nem fez deploy.

## Verificação complementar de 15/12

No backend consultado em modo de leitura, o HEAD local `f24d8fb` ainda contém
apenas Identity entre os quatro contratos. A árvore de trabalho é distinta.
Os quatro snapshots continuam idênticos ao candidato registrado no manifesto,
e `node tools/contracts.mjs` verificou os hashes e tipos. O HEAD segue sem as
consultas de diretório e perfil público do candidato.

O contrato Identity de `f24d8fb` documenta 429 com `Retry-After` e 503 em
`GET /api/v1/auth/csrf-cookie`. No backend, consultar `LimitGuestSessionCreation.php`,
`FailClosedThrottle.php` e `ProblemDetailsRenderer.php`. As duas respostas foram
simuladas pelo Playwright em `tests/e2e/session.spec.ts`, sem trocar os snapshots.
Em login e cadastro, o botão respeitou o intervalo de 30 segundos e nenhuma
escrita foi enviada após as falhas. Em C39 com os testes adicionais locais,
`npm run test:e2e` passou em 13/13 jornadas no Chromium com mock. Ver
`.cache/identity-head-e2e.log`. O teste não exercitou o limitador real de `f24d8fb`.

## Evidências locais anteriores a este lote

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
| Docker, Helm 4.3.3, Bicep 0.49.2 | Build e teste local do container, lint e renderização do chart, compilação Bicep. O CI de C39 confirmou esses passos. |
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

## Lotes originais de C01 a C37

Mapa de 14/12/2026 sobre `b750511`. São 342 caminhos únicos, com 194 arquivos
novos, 12 modificados e 136 removidos. Cada caminho pertence a um único lote.
Os identificadores C01 a C37 seguem a ordem cronológica a partir de `e306693`.
Para obter os hashes e os caminhos de cada revisão, execute
`git log --reverse --no-renames --name-status --oneline b750511..ecefc1d`.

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
`docs/implementation-status.md` entrou em C37. O mapa consolidado
`commits-C01-C39.csv` inclui as duas correções posteriores e seus hashes.
São 345 alterações em 342 arquivos distintos.

## Próximos passos e autorizações

1. As autorizações de 16/12 e 17/12 cobrem C41–C58 e C59–C64, respectivamente,
   incluindo o envio a `origin/master`.
   Publicação de imagens, provisionamento e deploy exigem autorização própria.
2. Confirmar a situação do JWT legado com o proprietário. Manter o histórico intacto.
3. Conferir os contratos implantados, em especial as operações de comunidade.
   Revalidar sessões, uploads e PDF em homologação autorizada com fila ativa.
   Habilitar provedores somente após testar cada app registrado e seus callbacks HTTPS.
4. Validar OIDC, permissões, DNS, TLS e capacidade do AKS. Executar o pipeline em
   ambiente autorizado, conferir relatórios de segurança, smoke e rollback antes de promover a imagem.
