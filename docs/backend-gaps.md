# Lacunas e propostas para o BFF

## Contrato de receitas · 30/12/2026

**Resolvido no Git** em `796af87d30e0b1d2bdc6851945a86332bcac7b2f`.
O arquivo `runtime/resources/contracts/recipes.openapi.json` coincide com o
snapshot do frontend nos 13 métodos e caminhos e no SHA-256 completo.
`RecipeContractTest` verifica referências, rotas, identificadores e
segurança das operações. `RecipeWriteBoundaryTest` cobre JSON inválido
e revogação. `RecipeConcurrencyTest` cobre substituições concorrentes.
Essas referências são de leitura do código do servidor. Os testes
executados pelo frontend estão na [validação do BFF](bff-validation.md).

| Prioridade | Pendência e proposta ao backend |
|---|---|
| P0 | Na revisão testada faltam os contratos e as rotas de mídia, fila de PDF e comunidade. A dependência de renderização em `9de8bad` modifica apenas Composer. A árvore local tem uma rota síncrona, insuficiente para habilitar o fluxo em fila. |
| P1 | Adicionar criação idempotente por autor e chave da tentativa, com reuso do resultado e rejeição da mesma chave para conteúdo diferente. A retomada manual atual reduz duplicações quando o navegador perde o 201. |
| P1 | Definir se haverá publicação agregada ou rascunho privado. Uma receita pode estar visível entre POST e os três PUTs. |
| P1 | Verificar origem HTTPS, revisão publicada, callbacks e credenciais reais dos provedores em homologação. |

## Histórico de coleções de receitas · 29/12/2026 · revisão 304bad9

O ramo remoto avançou para `304bad96811a48c88e6907f855e37eec5b63e4a9`.
O Laravel isolado expõe 52 rotas, sendo 39 de Identity e 13 de Recipes.
O novo `ReadRecipeEndpoint` usa `RecipeResource::detail` com ingredientes,
instruções e tags. Os endpoints públicos e de substituição constam em
`Recipes/Http/routes.php`. A implementação e os testes de integração
`RecipeIngredientsEndpointTest`, `RecipeInstructionsEndpointTest` e
`RecipeTagsEndpointTest` sustentam ordenação, propriedade e substituição.
O frontend voltou a usar a leitura agregada estrita e as gravações por etapa.

| Prioridade | Pendência e proposta ao backend |
|---|---|
| P0 | Versionar o OpenAPI de Recipes. As 13 operações coincidem por método e caminho com o candidato. A igualdade de rotas não comprova igualdade de schemas. |
| P0 | Integrar Media, Community Reads e as operações provisórias de comunidade com contratos e testes no mesmo commit de referência. |
| P1 | Se o produto exigir rascunho privado ou publicação atômica, oferecer operação própria. A transação de metadados não engloba as três coleções. |
| P1 | Confirmar revisão implantada, origem HTTPS e provedores reais antes da liberação. |

## Histórico de receitas · 29/12/2026 · revisão 247d37b

O ramo `feature/modernize-naturally` local e remoto foi conferido em
`247d37b79b9156949db208ab28659d7537ed6ea0`. A revisão de Git não comprova
publicação. A árvore de trabalho do servidor contém outras alterações e não
foi usada para montar a pilha.

| Pendência | Situação e evidência na revisão |
|---|---|
| Descoberta, referências e criação | Implementadas em `72c0179` e `b2e9abb`. Ver `Recipes/Http/RecipeQueryRequest.php`, `RecipeResource.php`, `StoreRecipe.php`, `RecipeCreationEndpointTest`, `RecipePublicEndpointTest`, `RecipeReferenceEndpointTest` e `RecipeDirectoryEndpointTest`. |
| Edição e remoção | Implementadas em `247d37b`. `UpdateRecipeRequest`, `RecipeMetadataRules`, `EmptyRecipeWrite`, `RecipeUpdateEndpointTest` e `RecipeDeletionEndpointTest` documentam a alteração parcial, a propriedade e a exclusão lógica. Outro autor recebe 404. |
| P0 · contrato integrado | O Laravel expõe 39 rotas de Identity e sete de Recipes. O ramo contém apenas o OpenAPI de Identity entre os quatro solicitados. O detalhe usa a projeção de metadados. A definição de classes de ingredientes não comprova a existência de rotas para salvá-los. |
| P1 · conteúdo restante | Faltam as rotas de coleções da receita, mídia, PDF, relações e interações de comunidade no mesmo ramo. O cliente completo e o mock permanecem vinculados aos snapshots integrados. |

Proposta ao BFF, versionar o OpenAPI das sete rotas com a projeção de
metadados e explicitar a evolução para o detalhe completo. Publicar os
contratos e testes de conteúdo na mesma revisão. Manter a confirmação de
e-mail e os provedores externos condicionados a evidência no ambiente alvo.

## Conferência local de 29/12/2026 · etapas 8.1 a 8.4

O HEAD local `8476b52` acrescentou o guia `docs/frontend-auth-integration.md`.
Comparado com `1c22d61`, os demais arquivos alterados são `docs/identity.md`,
`docs/runtime.md` e `runtime/tests/Integration/PublicAuthorsTest.php`.
O código de execução e o OpenAPI de Identity continuam iguais. A validação
anterior com o BFF isolado permanece atribuída a `1c22d61`. Nenhuma inferência
sobre o remoto ou o ambiente publicado foi feita nesta conferência.

O comparador usa como base os quatro snapshots integrados. Para reproduzir a
conferência, execute `node tools/contracts/compare.mjs` com um alvo por vez.

| Alvo | Resultado e consequência |
|---|---|
| `head` | Código 1. Só existe Identity (`e20211568cc1…`), com as diferenças de confirmação de e-mail e retorno OAuth já tratadas em `contracts/identity-versioned.json`. |
| `worktree` | Código 1. Falta Community Reads, Identity diverge, Media omite as três operações de PDF e Recipes coincide. Não misturar essa árvore aos snapshots. |
| `candidate` | Código 0. Os quatro hashes coincidem. A revisão continua sendo a base integrada do mock. |

Continuar com o botão explícito de confirmação no destino compatível,
preservando o fluxo de visitante e CSRF. Antes de habilitar a opção em
outro ambiente, conferir o contrato, o link emitido e a jornada pelo navegador.
O próximo marco é uma revisão integrada versionada de conteúdo e identidade.

## Conferência de 28/12/2026 · após C93

O Git local e o ramo remoto `feature/modernize-naturally` coincidem em
`1c22d61589a3ef1157dbeb3d2314c64ca737ff28`. Execuções do servidor em
[Runtime](https://github.com/paduanton/naturally-server/actions/runs/52396676407)
e [Quality](https://github.com/paduanton/naturally-server/actions/runs/52396676381).
As duas execuções passaram. A versão implantada permanece desconhecida.

Desde `b880fe6`, apenas `runtime/composer.lock` mudou no Git do backend
(`egulias/email-validator` de 4.0.4 para 4.0.6 em `a44e52c` e `nette/utils`
de 4.1.5 para 4.1.7 em `1c22d61`). O hash de Identity permanece
`e20211568cc1…`. As comparações de HEAD, árvore e candidato foram refeitas
separadamente. Nenhuma nova operação foi confirmada no ramo.

| Prioridade | Situação atual | Evidência e ação |
|---|---|---|
| P1 · e-mail | Resolvido no ramo por `7d06f9e` | `Identity/Http/VerifyEmail.php`, `BrowserEmailVerificationTest`, migração de revisão de e-mail e quatro jornadas com Mailpit. Habilitar a opção somente no destino validado. |
| P1 · OAuth | Resolvido no ramo por `b880fe6` | `BrowserJourney.php`, `OAuthController.php`, `BrowserOAuthTest::testCancelledBrowserCallbackReturnsToTheApplication` e `testCancelledLinkReturnsToSettingsWithoutChangingTheAccount`. Cancelamento de login e vínculo validado com Socialite e transporte simulado. |
| P0 · revisão integrada | Aberta | O HEAD inclui só Identity, com 39 operações. Faltam Recipes, Media e Community Reads. A árvore local tem Identity divergente, Media sem os três endpoints de PDF e nenhum Community Reads. A revisão integrada anterior mantém os quatro hashes e as 13 operações provisórias. Fornecer revisão única com contratos, rotas e testes de comunidade. |
| P1 · projeções e publicação | Aberta no candidato integrado | Sem evidência de capacidades de autenticação em `me`, miniaturas na listagem, estado pessoal agregado ou publicação transacional. Manter leitura de mídia separada, autoridade do servidor e gravação por etapas. |
| P2 · PDF e cache | Sem mudança verificada | Manter consulta de estado, recuperação operacional e respostas privadas sem persistência no navegador. |

A [validação local](bff-validation.md) separa as 39 operações de Identity
do conjunto de 86 operações. Uma operação nova e duas navegações alteradas
não substituem os outros contratos. Os registros abaixo são históricos.

## Conferência de 24/12/2026 · após C74

O remoto `feature/modernize-naturally` e o HEAD local passaram de
`4315d53` para `cf6d8ea9d6d86b0d0f39d29315b4fd6c773bc42b`, com atualização
de `spomky-labs/pki-framework` de 1.6.4 para 1.6.5. O único arquivo alterado desde
`c314a6d` foi `runtime/composer.lock`. O ramo segue com 38 operações de
Identity e sem os outros três contratos. A árvore de trabalho continua
divergente. O candidato integrado em `contracts/provenance.json` permanece
com os quatro hashes anteriores. As propostas de integração, OAuth e
capacidades da conta continuam abertas. A versão implantada é desconhecida.

**Verificação de e-mail parcialmente resolvida em um candidato distinto.**
Em `.cache/sec24-email-7903f6c6/source`, `Identity/Http/BrowserJourney.php`,
`VerifyEmail.php`, `routes.php` e `BrowserEmailVerificationTest.php` diferenciam
navegação e chamada programática. A navegação válida prepara uma intenção
na sessão e retorna 303. O usuário ainda precisa confirmar com um POST.
O teste `testEmailIntentSurvivesActualLoginSessionRotation` cobre a troca de
sessão no login. `testExpiredIntentAndReplacedDeliveryAreRejected` cobre
expiração e substituição. A verificação programática preserva o 204.
Na comparação dos 458 arquivos do runtime fora de `vendor` com o candidato
`sec22-email-c92f1c9e`, apenas `composer.lock` mudou. A referência revista
é específica para a prévia e não substitui os quatro contratos principais.

Para fechar a pendência, incorporar o fluxo ao Git do servidor e à revisão
integrada, incluindo migração, contrato e testes. Só então promover a operação
de `contracts/email-preview.json` ao inventário principal, atualizar os mocks
e a procedência e revalidar a navegação em uma implantação identificável.
Não alterar o GET de verificação na SPA nem transportar provas pelo cliente.

## Conferência após C74 · 22/12/2026

O HEAD local e a consulta remota com `git ls-remote --heads origin` mantêm
`feature/modernize-naturally` em `c314a6d`. A base e a release continuam em
`4e96fcf`. As três comparações com `node tools/contracts/compare.mjs` mantêm
os resultados anteriores.

- `head` contém somente Identity entre os quatro contratos.
- `worktree` difere em Identity e Media, sem as três operações de PDF em
  fila e sem Community Reads. Recipes confere.
- `candidate` corresponde aos quatro snapshots. No código desse candidato,
  `VerifyEmail.php` segue retornando 204 vazio, `OAuthController.php` mantém
  o 303 de sucesso e `CurrentAccount.php` não informa métodos de acesso.

As propostas da tabela abaixo continuam abertas. O novo teste de recuperação
injeta indisponibilidade na leitura da sessão e não depende de mudança no
contrato. Nenhuma dessas verificações identifica a versão em produção.

## Nova conferência após o C68 · 18/12/2026

O HEAD local e `origin/feature/modernize-naturally` chegaram a
`c314a6dd3ed724ab47c9c3e9ce93b0f8b0bdb6a2`. A diferença desde `10055ab`
atinge apenas `.github/workflows/runtime.yml` e aumenta o tempo do job de
cobertura. O runtime e o lockfile continuam iguais aos que foram testados
em `10055ab`. Não há novo contrato para incorporar. `main` e
`release/naturally-modernization` permaneceram em `4e96fcf`.

As comparações de HEAD, árvore local e candidato mantêm os resultados da
conferência abaixo. Em particular, os retornos de navegação por e-mail e
OAuth e as capacidades de acesso continuam pendentes. O uso de uma fila
real na [validação local](bff-validation.md) comprova o fluxo de PDF do
candidato. Não existe endpoint público para reprocessar a exportação falha.

## Conferência de 18/12/2026

O remoto ainda aponta para `10055ab` em `feature/modernize-naturally` e
`4e96fcf` em `main` e `release/naturally-modernization`. O ramo moderno já
permite [validar Identity isoladamente](bff-validation.md), incluindo as
dependências atualizadas. Nenhum deploy foi inferido dessas referências.

| Prioridade | Situação observada | Proposta ao servidor e condição de aceite |
|---|---|---|
| P0 · versão integrada | `route:list` da revisão registrou exatamente as 38 operações de Identity. Recipes, Media e Community Reads seguem ausentes. A árvore local diverge em Identity e Media, omite as três rotas de PDF e ainda não tem Community Reads. O candidato confere com os quatro hashes. | Disponibilizar uma revisão integrada identificável, com os contratos oficiais das 13 operações provisórias de comunidade. Comparar rotas e esquemas, reexecutar as jornadas com fila e separar a evidência de implantação. |
| P1 · verificação por e-mail | `Identity/Http/routes.php`, `Http/VerifyEmail.php`, `BrowserEmailVerificationTest` e a navegação em `tests/e2e/bff.spec.ts` confirmam a dependência da sessão. A sessão correta recebe 204, visitante recebe 401 e outra conta recebe 403. | Para navegação de documento, redirecionar para uma rota fixa da SPA, sem assinatura nem identificação da conta. Preservar o contrato JSON da API. A tela deve comprovar o resultado por `/auth/me`. Cobrir sucesso, sessão ausente, conta divergente e link expirado. |
| P1 · OAuth e acesso | `Http/OAuthController.php`, `BrowserOAuthTest` e `tests/bff-social/social.spec.ts` mostram 303 em sucesso e 401 em JSON no cancelamento testado. `Http/CurrentAccount.php` continua sem capacidades. | Retorno fixo e seguro nos erros de navegação. Documentar provedores e métodos habilitados para a conta. Manter decisões de autorização e proteção do último método no servidor. |

Os testes de OAuth da revisão usam Socialite e respostas externas simuladas.
Ainda faltam os aplicativos registrados e o ambiente HTTPS de homologação.

## Conferência de 17/12/2026

O HEAD local e o ramo remoto `feature/modernize-naturally` passaram de
`36a1eec` a `10055ab94c66394426be484f3b6e9742bfa059e5` durante a validação.
O ramo `main` continuava em `4e96fcf`. Nenhum ambiente publicado foi consultado.

| Situação | Evidência | Consequência para a SPA |
|---|---|---|
| Resolvido no ramo | `472d30a` atualizou `runtime/resources/contracts/identity.openapi.json`. O SHA-256 completo coincide com o manifesto, inclusive a definição de `PublicProfile`. | O apontamento de 16/12 sobre a referência quebrada está encerrado para esse ramo. Não foi necessário regenerar DTOs. |
| Resolvido no ramo | Avisos de senha, e-mail e restauração em `472d30a`. Ver `AccountNoticeJourneyTest`, `EmailChangeNoticeTest`, `LocalPasswordNoticeTest` e `SocialRestorationNoticeTest`. | A tela orienta a pessoa sobre o encerramento das sessões. O aviso de mudança vai ao endereço anterior. A verificação vai ao novo. |
| Interno ao servidor | `36a1eec`, `PublicAuthorsTest` e `SessionAuthorizationTest` disponibilizam autor e validação de sessão a outros módulos. | Apenas Identity possui `Http/routes.php` no HEAD. Essa entrega não cria novos endpoints públicos de receitas ou comunidade. |
| Dependências do ramo | `10055ab` mudou apenas `runtime/composer.lock`, incluindo Guzzle 8.8.1 e PSR-7 3.6.2. | A comparação de contratos foi repetida. O candidato usa Guzzle 8.2.0 e PSR-7 3.1.0. Revalidar o OAuth em uma revisão integrada com as dependências atualizadas antes de liberar os provedores. |
| Aberto | `VerifyEmail.php` continua respondendo 204. `OAuthController.php` redireciona em caso de sucesso. `CurrentAccount.php` continua sem capacidades dos métodos de acesso. | Manter reconsulta, cancelamento e tratamento de autorização no servidor. Ainda falta uma página de retorno por navegação para os erros do callback e o link assinado. |
| Aberto | O HEAD não contém Recipes, Media ou Community Reads. No diretório de trabalho, Identity e Media divergem, o PDF em fila está ausente do documento e Community Reads não existe. | Continuar com os quatro snapshots do candidato e com as 13 operações provisórias identificadas. |

Os bytes de `Infrastructure/AccountNoticeMail.php` e `Http/OAuthController.php`
coincidem entre esse HEAD e a cópia em teste. Outros arquivos de Identity,
como `Http/VerifyEmail.php` e `Application/ChangeEmail.php`, diferem. A validação
HTTP em [ambiente isolado](bff-validation.md) permanece atribuída ao candidato.

## Histórico de 16/12/2026

O ramo remoto `feature/modernize-naturally` e o HEAD local apontavam para
`34b6063e0ee89b3ee50854d88748a24202bc0f37`. O ramo `main` apontava para
`4e96fcf`. A árvore de trabalho do servidor contém mudanças locais. Nenhuma
dessas observações confirma qual API está publicada.

- **Entregue no ramo** — `9bfef07` acrescentou avisos privados após a conclusão do
  cadastro local e social. Ver `RegistrationNoticeTest`, `SocialRegistrationNoticeTest`
  e `AccountNoticeDeliveryTest`. O candidato já tinha avisos. Boas-vindas e
  verificação de e-mail são mensagens distintas. `34b6063` atualizou dependências.
- **P0 de contrato** — só Identity está versionado entre os quatro OpenAPI.
  O GET de perfil público referencia `#/components/schemas/PublicProfile`, ausente
  da seção de schemas dessa revisão. O mesmo arquivo também não contém os schemas
  adicionais `ProfilePatch`, `EmailChange`, `SocialRegistrationInput` e
  `SocialRegistrationPending` usados pela geração local. Corrigir o ponteiro,
  garantir tipos de transporte equivalentes e validar o documento completo no CI.
  A descrição de 429 e 503 no preparo CSRF já está no HEAD e o cliente os trata.
- **Árvore local do servidor** — faltam Community Reads e as três operações de PDF
  em fila no documento de mídia. Há diferenças em Identity. Não importar esses
  arquivos individualmente como se compusessem uma entrega integrada.
  O controlador `Identity/Http/VerifyEmail.php` ainda retorna 204 sem conteúdo.
  Em `Identity/Http/OAuthController.php`, os redirecionamentos 303 cobrem o
  sucesso. O teste de cancelamento na [cópia isolada](bff-validation.md)
  confirma o 401 em JSON nessa cópia, sem inferir a resposta em produção.
- **Candidato** — os quatro hashes conferem com o manifesto. Continuam pendentes
  as 13 operações provisórias de comunidade. A preparação do frontend se baseia
  nesse conjunto até haver uma versão completa acordada.

## Propostas e dependências

| Prioridade | Evidência no candidato | Consequência / proposta |
|---|---|---|
| P0 | Community `Http/routes.php`; testes Comment/Relation/Rating/Report endpoint | Formalizar OpenAPI para escritas e comentários; manter derivados separados e rastreáveis |
| P1 | `CommunityReportEndpointTest` e validação HTTP de reports | `/reports` atende contato/sugestões; não recebe identificador de conteúdo denunciado. Moderação/denúncia de receita depende de contrato novo, fora da implementação atual |
| P0 | `BrowserBoundary.php`; `BrowserOriginTest::testNonDefaultPortMustMatchExactly` | Origem pública do BFF deve coincidir com navegador; preservar Host/Origin e configurar proxies confiáveis |
| P1 | `docs/identity.md` versus `OAuthController.php` e `BrowserOAuthTest` | Atualizar documentação social que ainda descreve funcionalidades presentes como pendentes |
| P1 | Erros do `OAuthController` retornam JSON | Propor retorno de erro para rota fixa de UI com código seguro; frontend mantém cancelamento/timeout e alternativa na aba |
| P1 | Contrato `/auth/me` sem projeção completa de capacidades | Propor capabilities de métodos/senha, sem inferência de autorização no frontend |
| P1 | Identity `Http/routes.php`, `VerifyEmail`, `BrowserEmailVerificationTest` e navegação via Mailpit em 16/12 | HEAD e candidato ainda retornam 204 sem tela. Propor retorno de navegação para `/auth/email-verification`, com caminho fixo na mesma origem, sem assinatura ou dados da conta. Preservar validação de sessão e assinatura no servidor. Ao voltar à aba de confirmação, o frontend reconsulta `/auth/me`. |
| P1 | `RecipeResource.php`, testes Directory/DetailGraph | Miniatura e estado pessoal de interação não vêm na listagem; propor projeções apropriadas ou consulta em lote |
| P1 | Recipes cria metadados e coleções em operações separadas | Expor falha parcial na UI; propor criação agregada/transacional e rascunho como evolução separada |
| P2 | `QueuedRecipePdfTest::testExplicitRecoveryIsBoundedToFailedCurrentExport` | Retry é CLI operacional; não apresentar reprocessamento público fictício |
| P2 | `BrowserBoundary` e testes de cache de coleções/rankings | Respeitar no-store no navegador; revisar cache público somente com invalidação explícita |

Para cada lacuna resolvida, registrar revisão do backend, contrato atualizado,
teste comprobatório e nova evidência de integração. Não fechar itens apenas porque
o mock aceita o comportamento desejado.
