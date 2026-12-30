# Integração e procedência dos contratos

## Dois destinos de desenvolvimento

| Destino | Comando | Origem da configuração |
|---|---|---|
| Candidato integrado | `npm start` com o BFF local ou `npm run dev:mock` | `public/runtime-config.json` |
| BFF versionado em `796af87` | `npm run dev:versioned` após preparar a [pilha local](bff-validation.md) | `tools/versioned/runtime-config.json` |

O Angular serve a configuração na mesma URL pública em ambos os modos.
O perfil de desenvolvimento versionado substitui somente o arquivo público
na seleção de assets. O proxy conserva Origin e Host. O navegador usa
`http://localhost:4200` e o BFF isolado atende em loopback na porta 8080.
Nenhum dos dois arquivos contém credenciais.

O booleano opcional `recipesOnly` limita o conteúdo às receitas e mantém
as jornadas de Identity. Os dois perfis usam as mesmas classes de acesso
à API e exigem que o detalhe inclua ingredientes, instruções e tags. Um
erro HTTP ou DTO incompleto nunca ativa outro perfil.
Com a opção ativa, imagens, PDF, relações, avaliações, comentários,
favoritos, rankings e denúncias ficam indisponíveis. O diretório e o perfil
público permanecem acessíveis pelas rotas de Identity.

O valor padrão do Helm é `false`. Só habilite `runtime.recipesOnly` em
destino verificado com as 13 operações abaixo. As revisões anteriores
`b2e9abb` e `247d37b` não incluem as coleções. A opção não concede
permissões. A autorização e a sessão continuam sob responsabilidade do BFF.
As flags de e-mail e de conteúdo são independentes.

### Receitas em 796af87

O [manifesto separado](../contracts/recipes-versioned.json) registra a
revisão, o caminho e o SHA-256 do OpenAPI de Recipes. O documento desse
commit é idêntico ao snapshot usado para gerar os tipos. O comando
`npm run contracts:check` verifica a correspondência com o manifesto do
candidato. A pilha local confere os bytes e as referências dos dois
OpenAPI contra a mesma revisão do servidor e as rotas do Laravel. Os recursos abaixo
começam em `/api/v1`. As escritas usam JSON, sessão e CSRF. 419 prepara o
próximo envio sem repetir a escrita. 401, 403, 422, 429 e falhas de rede
continuam sujeitos ao tratamento comum de erros.

| Jornada | Método e caminho | Dados e resultado |
|---|---|---|
| Descoberta pública | `GET /recipes` | `q`, `category`, `meal_type`, `author_id`, `tag`, `sort`, `page`, `per_page`. Lista e `meta.page/per_page/has_more`. Consulta inválida retorna 422. |
| Opções públicas | `GET /recipes/categories`, `GET /recipes/meal-types` | Sem parâmetros. Listas de strings em `data`. |
| Ficha pública | `GET /recipes/{recipe}` | `data` com autor, metadados, ingredientes, instruções e tags. Conferir o ID solicitado. 404 para receita ausente ou removida. |
| Publicar | `POST /recipes` | Título, descrição, duração em segundos, categoria, refeição, porções, custo, dificuldade e, opcionalmente, vídeo e observações. Autor vem da sessão. 201 com `data` e `Location`. |
| Editar | `PATCH /recipes/{recipe}` | Aceita campos de metadados. O formulário envia a ficha editada, usando `null` para limpar os opcionais. 200 com o mesmo ID. |
| Ingredientes | `GET` e `PUT /recipes/{recipe}/ingredients` | Escrita de `ingredients` com medida e descrição. Resposta com `position`, `measure` e `description`. |
| Preparo | `GET` e `PUT /recipes/{recipe}/instructions` | Escrita de `instructions` com descrições. Resposta com `position` e `description`. |
| Tags | `GET` e `PUT /recipes/{recipe}/tags` | Escrita de `tags` com strings. Lista de strings em `data`. |
| Excluir | `DELETE /recipes/{recipe}` | Confirmação explícita, corpo `{}`, retorno 204. A exclusão é lógica. A leitura posterior retorna 404. |

Cada PUT substitui uma coleção inteira. Antes de marcar a etapa como
concluída, o cliente confere o status 200 e o array `data`. Ingredientes
e passos precisam manter quantidade, texto sem espaços nas extremidades e
posições consecutivas a partir de 1. Tags são comparadas por conjunto,
sem depender da ordem das strings. Duplicatas na entrada são permitidas.
Respostas incompletas ou divergentes interrompem o salvamento. Uma nova
submissão explícita preserva as etapas confirmadas sem alterações. Os três
GETs são alternativas de leitura pública testadas separadamente. A página
usa o detalhe agregado para evitar chamadas duplicadas.

O POST publica a ficha imediatamente. Por isso o editor verifica também
as seções posteriores antes de enviá-lo, inclusive textos em branco, o
limite de 65.535 bytes por texto e as duas casas decimais de porções.
O mock local aplica o teto do gateway local (6 MiB) ao corpo de gravações
de receitas. A validação de cada campo ocorre depois. O limite do corpo
de produção deve ser confirmado no gateway implantado.

Se o POST perder a resposta, receber 408 ou 5xx ou retornar uma confirmação
inválida, o formulário fica preenchido com o envio suspenso. O link para
`/recipes?author_id=…` abre a consulta em outra aba. Título e ingredientes
não são incluídos na URL. O usuário pode abrir a publicação existente ou
liberar outra tentativa após conferir a lista. Liberar não dispara HTTP.
Erros de validação como 422 permitem corrigir o formulário diretamente.
Sem uma chave de idempotência no BFF, o cliente não consegue garantir
unicidade se o usuário decidir enviar o mesmo conteúdo novamente.

O editor e o parser validam o destino de vídeos. A regra de
`Domain/YoutubeUrl.php` aceita HTTPS, YouTube e subdomínios ou `youtu.be`,
sem credenciais nem porta alternativa. `Domain/RecipeContent.php` limita o
tamanho a 2048 bytes e rejeita controles ASCII e espaços. O cliente e o
mock conferem a autoridade antes de chamar `new URL`, pois o navegador
pode normalizar barras extras, usuário vazio ou nome de host codificado.
O link abre em aba separada sem acesso à janela de origem.
O servidor decide sobre os limites e a propriedade mesmo após validação local.

## Verificação de e-mail e recuperação

### Identity versionado em 304bad9

A configuração pública opcional `emailVerificationIntent` aceita apenas um
booleano e vem desligada por omissão. O JSON distribuído permanece sem essa
opção. O Helm aceita `runtime.emailVerificationIntent` como booleano, com
padrão `false`. Habilitar apenas em um destino com a migração, a intenção
na sessão e o POST validados. Os testes de Identity habilitam a opção no
JSON da SPA. A origem e as respostas HTTP da API são preservadas.

O mock local separa login por senha de cadastro exclusivamente social.
Recuperação e restauração retornam 202 inclusive sem destinatário elegível.
Somente contas com senha local recebem uma prova para o estado correspondente
(ativa ou excluída). A troca de credenciais verifica finalidade, e-mail,
expiração e estado atual, invalida as provas da conta e exige novo login.
Referências do BFF em `runtime/tests/Integration` incluem `BrowserLoginTest`,
`BrowserRecoveryRequestTest`, `BrowserRestorationRequestTest`,
`BrowserPasswordResetTest` e `AccountRestorationTest`. Para contas com
provedores, `BrowserSocialRestorationTest`, `BrowserLocalPasswordTest` e
`Domain/LoginMethods.php` reservam a restauração social às contas excluídas
sem senha local. A primeira senha exige confirmação pelo método vinculado
e caixa de e-mail verificada. Um conflito de restauração em navegação na
revisão versionada volta para `/auth/complete?result=conflict` com 303.

| Retorno da navegação do servidor | Comportamento |
|---|---|
| `/auth/email-verification?result=ready` | Com opção ativa e conta ainda pendente, exibir o endereço da sessão e pedir clique em **Confirmar este e-mail**. |
| `/auth/login?intent=email-verification` | O login local leva à confirmação explícita quando a opção está ativa. A intenção sobrevive no servidor. |
| `result=account-mismatch` ou `result=invalid` | Orientar a conferir a conta ou solicitar outro link. |
| `result=rate-limited` ou `result=unavailable` | Informar que a pessoa deve aguardar e abrir o link novamente. Permitir consultar o estado. Não inventar um intervalo a partir da URL. |

A nova operação é `POST /api/v1/auth/email/verify`, corpo `{}`, sessão
e XSRF. Ela está fora das 86 operações do candidato integrado. Nenhum
parâmetro da URL comprova a identidade ou autoriza uma escrita automática.
O clique é bloqueado durante o pedido. Em 403 o link pode ter expirado ou
sido substituído. Em 419 renovar CSRF sem repetir. O 429 da API respeita
`Retry-After`. Depois de um 204, consultar `/auth/me` e notificar as outras
abas sem repassar dados de conta. Exibir sucesso apenas com `email_verified`.

### Sessão e retomada

A primeira rota privada usa o resultado de `GET /api/v1/auth/me` concluído
durante a inicialização. As navegações privadas posteriores revalidam a sessão.
Se a primeira leitura falhar, a rota de entrada conserva o destino e oferece
**Consultar sessão**. O formulário e os provedores ficam ocultos até que a
consulta saia de indisponibilidade. A tela privada só abre após autenticação.

Um 201 de cadastro confirma a criação mesmo que a leitura seguinte falhe.
A página limpa os campos de senha e remove o formulário. Uma nova consulta
usa apenas GET. Se a resposta for 401, a pessoa pode entrar na conta que
acabou de criar. O login também distingue um 204 seguido de 401 de uma
falha de validação no POST. Ver `tests/e2e/session-recovery.spec.ts`.

## Identificação de receitas

O detalhe e a edição aceitam o formato `[1-9][0-9]*` de
`Modules/Recipes/Http/routes.php`, dentro dos inteiros seguros do JavaScript.
Links inválidos seguem para a página 404 antes de abrir o editor ou consultar
uma receita. A criação continua em `/recipes/new`. Se o GET de detalhe ou
o PATCH devolver outra identidade, a camada HTTP rejeita a resposta. Assim,
o editor interrompe o salvamento antes de direcionar coleções à receita errada.

## Destino após autenticação e mudança de sessão

Ao navegar entre login e cadastro, o cliente mantém o destino validado por
`safeReturnUrl`. O cadastro local e o cadastro concluído pela janela principal
após o popup passam pelo mesmo filtro de destinos internos. A navegação completa
ao provedor na própria aba volta pelo caminho fixado pelo BFF. A aplicação não
grava o destino em cookies ou armazenamento persistente.

Em uma rota privada aberta, a volta do foco reconsulta `GET /api/v1/auth/me`
quando há conta ativa. Leituras simultâneas compartilham a mesma requisição.
Uma sessão revogada (401) permite retomar o acesso. Em indisponibilidade, a
interface oculta dados privados e oferece uma nova consulta sem repetir a escrita.
Após mudança sensível confirmada ou conclusão do cadastro social, o evento entre
abas transporta apenas `changed`. Cada aba invalida a representação local e lê
sua própria sessão. Uma consulta recebida por esse canal não publica outro evento.

O botão de continuar na própria aba aparece no bloco que falhou. A tentativa
fica associada ao provedor, à finalidade e à conta ativa. Antes e depois de
solicitar uma nova autorização, o serviço confere se a conta continua a mesma.
O servidor continua responsável pelo vínculo e pela reautenticação.

A tela `/auth/email-verification` usa a sessão carregada na inicialização. Em Minha conta
ou Perfil, uma conta ainda pendente pode abrir a tela, solicitar o reenvio ou consultar
novamente `GET /api/v1/auth/me`. Apenas `data.email_verified` comprova a confirmação
para a conta da sessão. O reenvio usa `POST /api/v1/auth/email/verification-notification`
com sessão, CSRF e corpo `{}`. O retorno 202 aceita a solicitação. A entrega é assíncrona.
O usuário precisa reenviar explicitamente depois de uma falha ou de um limite 429.

O link assinado continua indo para o BFF. O candidato integrado dos quatro
contratos e as revisões de Git testadas até `4315d53` devolvem 204 sem tela para
a sessão correta. Nesses alvos antigos, abrir o link
como visitante devolveu 401 em JSON. Com outra conta conectada, devolveu 403
em JSON e ambas permaneceram pendentes. A SPA não recebe essa navegação e
não deve interceptar nem armazenar a URL assinada. Os
[testes em navegadores separados](bff-validation.md) distinguem esses casos.
Ao recuperar o foco, a página consulta a sessão se o e-mail ainda estiver pendente,
sem repetir uma escrita. Durante um reenvio limitado por 429, o foco não dispara
a leitura. A consulta manual permanece disponível. O e-mail de boas-vindas aponta
para `/auth/login` e não substitui a mensagem com o link assinado.
A entrada `/auth/login?intent=email-verification` seleciona um destino interno fixo.
Em `b880fe6`, a navegação retorna 303. A intenção sobrevive à rotação de
sessão no login local. Um reenvio invalida a intenção anterior. A pessoa
deve abrir o link mais recente e confirmar o endereço explicitamente.
Nenhum valor de `result` autentica ou altera o e-mail.

Recuperação e restauração consomem os fragmentos em memória e limpam o histórico.
O formulário confirma apenas a aceitação do pedido. Uma conclusão bem-sucedida
orienta novo login.

### OAuth no navegador

Em `b880fe6`, o callback de navegação com falha responde 303 para
`/auth/complete` ou, no cancelamento do vínculo ou da confirmação,
`/settings/security`. O cliente reconhece `cancelled`, `conflict`, `invalid`,
`reauthentication-required`, `rate-limited` e `unavailable`. Um valor desconhecido
ou repetido vira `invalid`. Nenhum texto vindo do provedor é exibido.

O popup comunica apenas o tipo do evento e, na falha, o código público.
A janela principal valida origem e janela emissora, encerra a tentativa
sem publicar sucesso nem concluir vínculo ou reautenticação. Quem volta
na mesma aba pode retomar o login ou rever os métodos da conta ativa.
Sucesso continua exigindo consulta ao BFF. Os aplicativos reais e os
callbacks HTTPS precisam ser homologados separadamente.

O mock padrão preserva o comportamento integrado anterior. Para os cenários
de Identity novo, envie `x-mock-identity: versioned` em um contexto isolado.
Após o reenvio, o controle local `POST /__mock/identity/open-verification`
com sessão, XSRF e `{}` prepara a última entrega da sessão sintética.
O POST de confirmação exige essa intenção atual e não expirada. Este controle
existe só no mock. Assinatura, navegação e rotação da sessão visitante são
testadas diretamente com o BFF e Mailpit.

Ao editar o perfil ou concluir uma confirmação ou vínculo social, consulte novamente
`/auth/me` mantendo o formulário montado durante a leitura. No popup de segurança,
compare a identidade inicial e a devolvida pelo servidor antes de anunciar conclusão.
Uma sessão ausente ou diferente invalida essa confirmação. Mudanças sensíveis de
e-mail e senha continuam a invalidar o estado anterior e podem exigir novo login.

Em `npm run dev:mock`, somente o proxy de simulação também encaminha a caixa
`/__mock/identity/mailbox` da sessão sintética. Os testes interceptam as navegações
dos provedores antes de sair do navegador. O link simulado de comprovação usa
`/auth/social/verify-email` com prova no fragmento, conforme
`NativeMailboxVerificationDelivery.php`. Evite copiar URLs de prova para logs,
capturas ou relatórios. O proxy do candidato e a imagem de produção não oferecem
esse recurso.

Em cadastro social, `GET /api/v1/auth/social/registration` decide qual etapa exibir.
Enquanto o endereço não estiver comprovado, a tela pede a confirmação antes do nome
e do username. O POST em `/registration/email` aceita o pedido com 202. A página
de retorno remove a prova do fragmento, envia o POST em `/registration/email/verify`
com CSRF e consulta novamente o cadastro. O 204 sozinho não preenche o endereço.
O mock e a interface usam o e-mail devolvido por `InspectSocialRegistration`
após a comprovação. Se necessário, a pessoa pode voltar à aba original e consultar
o cadastro. O teste `BrowserSocialRegistrationTest` do candidato cobre a rejeição
de endereço não comprovado ou trocado. O servidor decide se o cadastro pode prosseguir.

## Inventário verificável

### Interrupção da edição de receita

A conta que abriu a edição delimita a apresentação do formulário e da prévia.
Se a consulta da sessão falhar, os campos ficam fora do DOM e podem ser retomados
na mesma tela após a confirmação da mesma conta. Outra conta vê a orientação para
sair da edição. Nenhum campo é gravado em armazenamento do navegador.

O editor verifica a conta ativa após cada resposta, antes de enviar ingredientes,
preparo e tags, e antes de navegar ao detalhe. Uma mudança já detectada interrompe
a sequência. Uma requisição já enviada ainda pode ser concluída no BFF e a receita
pode estar pública. Não há cancelamento retroativo nem garantia de atomicidade.
O servidor continua responsável por validar autoria e sessão em cada etapa.

Uma falha em `GET /recipes/{id}` impede montar o formulário de edição.
Uma nova leitura explícita recupera erros transitórios. No envio, o editor
guarda em memória apenas durante a edição os valores confirmados de cada etapa.
Ao salvar novamente depois de uma falha parcial, mantém o ID criado, pula
etapas confirmadas sem mudança e envia as alteradas ou pendentes. Uma tentativa
de gravar um valor diferente invalida a confirmação anterior antes da chamada.
Isso cobre a perda da resposta mesmo quando a pessoa desfaz a alteração depois.
O controle não garante idempotência se o próprio POST de criação perder a resposta.
Não há repetição automática ou proteção contra alterações concorrentes no BFF.

### Recuperação de buscas e páginas

- `GET /recipes` e `GET /users` usam `meta.has_more`. As relações usam
  `page` e `per_page`. Ao falhar uma página, a consulta explícita preserva
  os cartões anteriores e busca a mesma página. O diretório de pessoas usa
  o termo confirmado na URL, mesmo que o campo já tenha sido editado. IDs
  repetidos atualizam o cartão sem duplicá-lo nem mudar sua posição.
- Parâmetros repetidos ou um `author_id` incompatível com um inteiro positivo
  representável no cliente não geram uma busca ambígua. Em 422, a interface
  oferece limpar os filtros. A validação de domínio permanece em
  `Recipes/Http/RecipeQueryRequest.php` e na aplicação do candidato.
- Falhas de `GET /recipes/categories` e `GET /recipes/meal-types` são
  independentes da lista. Cada ação recarrega somente a referência indicada.
  Uma troca de perfil invalida o retorno de seguir ou deixar de seguir.
  A troca de conta também limpa a seleção de relações em comum.

### PDF da versão atual da receita

Ao atingir dois minutos, a consulta automática termina inclusive quando o
próximo intervalo atravessaria o limite. Uma consulta explícita continua
disponível em `pending` ou `failed` e envia apenas GET. O cliente exige
que o ID da resposta coincida com o solicitado. Para o arquivo, verifica
`application/pdf` e o prefixo `%PDF-` antes de oferecer o download. Isso
detecta respostas inesperadas do gateway e não substitui a validação do PDF
no servidor. Um 404 descarta o arquivo indisponível e permite solicitar outro
explicitamente. Ver `QueuedRecipePdfTest` no candidato.

### Fontes e conferência

- `contracts/frontend-operations.json` associa as 86 operações de negócio do candidato
  aos métodos públicos dos clientes, às duas navegações e às quatro alternativas.
  A listagem original veio de `php artisan route:list --json --no-ansi` na cópia
  isolada. HEAD e OPTIONS automáticos e rotas operacionais ficam fora da matriz.
  O detalhe fornece ingredientes, instruções e tags. A interface usa o PDF em fila.
- `npm run contracts:check` confere hashes, tipos e o inventário com a API pública
  dos clientes TypeScript. As 13 operações ainda sem OpenAPI estão explícitas em
  `tools/operations.mjs`. Remova cada exceção quando houver contrato oficial.
  A análise estática verifica nomes e conjuntos, sem inferir execução do método.
- Para comparar uma exportação confiável do Laravel, use
  `npm run contracts:routes -- caminho/para/routes.json`. Revise o delta por verbo
  e caminho antes de atualizar arquivos. O comando não substitui snapshots.
- Para validar o mock, execute `npm run test:e2e` seguido de
  `npm run contracts:observed -- --mock` (Chromium). Depois execute
  `npm run test:browsers` e `npm run contracts:observed -- --browsers`
  (Firefox e WebKit). O CI exige as 80 chamadas diretas em cada navegador
  separadamente. Falta de navegador, suíte com falha, alvo estranho ou
  operação sem sucesso bloqueiam a verificação. As duas navegações e as
  quatro alternativas não fazem parte das 80 chamadas.
- Para diagnóstico parcial, passe o diretório, por exemplo
  `npm run contracts:observed -- test-results/bff`. Os arquivos
  `operations.json` dos testes aprovados contêm só o alvo e operações parametrizadas
  que responderam 2xx. O observador rejeita rotas de API sem correspondência única.
  Dados de conta, URLs concretas, cookies, corpos, fragmentos e assinaturas ficam fora.
  Uma resposta 2xx não comprova todas as permissões e cenários do endpoint.
  A falha de escrita 503 injetada pelo Playwright é seguida de nova ação explícita.
  Os testes de autenticação externa interceptam a saída e usam provedores simulados.

Fonte: candidato local `naturally-server/.cache/modernization-to-aks-20261117/entrega-final/bloco-final/review`.
Manifesto verificável: `contracts/provenance.json`. Os quatro arquivos consultados
são Identity, Recipes, Media e Community Reads. O HEAD registrado no manifesto não
contém todos esses contratos; eles não foram tratados como publicados.

## Matriz de jornadas

Todos os caminhos abaixo usam `/api/v1`. Escritas usam JSON e CSRF; uma sessão
anônima também pode receber cookie/CSRF. `S` indica autenticação obrigatória.

| Jornada | Contrato HTTP | Fronteira e estados |
|---|---|---|
| Sessão | GET `/auth/csrf-cookie`; POST `/auth/login`, `/auth/register`, `/auth/logout`; GET `/auth/me` | Login/cadastro reconsultam `me`; 401 visitante, 503 indisponível, 419 renovar proteção sem replay |
| Sessões e segurança | GET `/auth/sessions`; DELETE `/auth/sessions/{session}`, `/others`; POST `/auth/password/confirm`; POST/PUT `/auth/password` | S; 423 autenticação recente; mudanças podem revogar sessão |
| Recuperação | POST `/auth/password/recovery`, `/reset`; POST `/auth/account/restoration`, `/restore` | Resposta genérica quando prevista; provas em memória, nunca em logs/storage |
| E-mail | POST `/auth/email/verification-notification`; GET `/auth/email/verify/{id}/{hash}`; PUT `/users/me/email` | Link assinado; respeitar invalidação de sessão |
| Social | POST `/auth/social/{provider}/authorization`, `/confirmation`, `/restoration`; GET `/callback` | `google`, `facebook`, `x`; código/tokens tratados pelo servidor |
| Cadastro social | GET/POST/DELETE `/auth/social/registration`; POST `/email`, `/email/verify` | Cadastro pendente vinculado ao navegador; prova de e-mail e conflito de conta |
| Perfil | GET `/users/{username}`, `/users`; PATCH/DELETE `/users/me`; CRUD `/users/me/phones` | Diretório S; perfil público separado da conta privada |
| Vínculos | GET `/users/me/social-accounts`; POST `/{provider}/authorization`; DELETE `/{id}` | S e autenticação recente; último método protegido no BFF |
| Descoberta | GET `/recipes`, `/recipes/categories`, `/recipes/meal-types` | Filtros estritos, vazio 200, `page/per_page/has_more` |
| Receitas | GET/POST `/recipes`; GET/PATCH/DELETE `/recipes/{id}`; PUT `/ingredients`, `/instructions`, `/tags` | S nas escritas; salvamento por etapas não é publicação atômica |
| Comunidade | GET `/users/{account}/{connection}`, `/users/{account}/mutual/{other}/{connection}`, `/recipe-rankings/{ranking}` | Coleções públicas; favoritos em `/users/me/favorites` são privados |
| Interações | Comentários GET/POST e PATCH/DELETE por ID; avaliações GET e PUT/DELETE `/ratings/me`; PUT/DELETE `/likes/me`, `/favorites/me`, `/users/me/following/{target}` | Parte dessas operações é derivada de rotas/testes, sem OpenAPI oficial completo |
| Contato e sugestões | POST `/reports` | Aceita visitante; categorias `bug`, `suggestion`, `idea`, `partnership`, `application_improvement`, `other`; não é denúncia de conteúdo |
| Imagens | GET coleções `/images`; POST/PUT/DELETE por recurso; GET `/media-assets/{asset}` | JSON base64, não multipart; metadados têm `asset_id` |
| PDF | POST `/recipes/{id}/pdf-exports`; GET `/{export}`, `/{export}/file` | Visitante com CSRF pode solicitar; `pending/ready/failed`; sem porcentagem ou retry público |

## Atualizar contratos

Na raiz do frontend, com `../naturally-server` disponível, compare separadamente:

```powershell
npm run contracts:compare -- head
npm run contracts:compare -- worktree
npm run contracts:compare -- candidate
```

Os comandos apenas leem o servidor e retornam código diferente de zero quando
há arquivos adicionais ou ausentes, hashes divergentes ou referências locais não
resolvidas. O relatório detalha mudanças de caminhos e schemas. Compare o SHA de
HEAD com o ramo remoto antes de atribuir a mudança a uma entrega. Os comandos
de verificação e geração também rejeitam referências quebradas nos snapshots.

1. Identificar revisão do backend e distinguir HEAD, alterações locais e candidato.
2. Copiar somente contratos aprovados para a integração pretendida, registrar SHA-256
   e origem no manifesto. Não alterar snapshots manualmente para ajustar a UI.
3. Executar `npm run contracts:generate` e `npm run contracts:check`.
4. Revisar diferenças de tipos, parsers, mocks e testes. Não aceitar resposta nova
   por cast ou fallback silencioso para dados fictícios.
5. Reexecutar jornadas contra mock e, separadamente, contra BFF real; registrar alvos.

## Evidência complementar no backend

Consultar `runtime/app/Modules/*/Http/routes.php`, validadores HTTP e
`runtime/tests/Integration`. Exemplos centrais: `BrowserOriginTest`,
`BrowserOAuthTest`, `BrowserSocialRegistrationTest`, `RecipeCreationEndpointTest`,
`RecipeIngredientsEndpointTest`, `CommunityReadEndpointsTest`,
`CommunityCommentEndpointTest`, `CommunityRelationEndpointTest`,
`CommunityRatingEndpointTest`, `CommunityReportEndpointTest`, `QueuedRecipePdfTest`.

Uma implementação coberta por testes no candidato não comprova que esses testes
foram executados aqui nem que a versão foi implantada. Lacunas em
`docs/backend-gaps.md` continuam explícitas até decisão do proprietário do BFF.
