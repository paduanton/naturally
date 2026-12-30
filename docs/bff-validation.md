# Validação local do BFF

## Identity e Recipes versionados · 796af87 · 30/12/2026

Base do frontend em `78fa549` com mudanças locais. Node 26.15.0 e PHP
8.5.13 em Docker. `npm run test:e2e:identity` inclui as jornadas de
receitas. Os manifestos de [Identity](../contracts/identity-versioned.json)
e [Recipes](../contracts/recipes-versioned.json) fixam o hash de cada
OpenAPI na mesma revisão. A checagem compara as rotas carregadas pelo
Laravel e confere as referências internas. A última linha da tabela usa
os dois documentos versionados. As anteriores usaram as rotas de Recipes.

| Revisão do BFF | Arquivos extraídos | Rotas | Evidência do navegador |
|---|---:|---:|---|
| `b2e9abb` | 502 | 44 | 11 principais, 3 sociais, 4 de e-mail. 42/42 chamadas diretas. Descoberta, criação e leitura de metadados. |
| `247d37b` | 518 | 46 | 11 principais, 3 sociais, 4 de e-mail. 44/44 chamadas diretas. Edição, limpeza de vídeo, cancelamento de exclusão e remoção confirmada. |
| `304bad9` | 547 | 52 | 11 principais, 3 sociais, 4 de e-mail. 47/47 chamadas diretas. O detalhe completo e as coleções substituem o perfil transitório de metadados. |
| `796af87` | 553 | 52 | 14 principais, 3 sociais, 4 de e-mail. 47/47 chamadas diretas. Confirmação do OpenAPI de Recipes, verificação mobile e recuperação de gravações interrompidas. |

As quatro pilhas usaram volumes distintos e os mesmos 101 pacotes de execução
verificados contra cada lockfile. As três primeiras linhas correspondem ao
frontend intermediário, sem somar observações de versões diferentes. A
configuração atual exige as coleções completas. Os relatórios do perfil
versionado incluem a revisão fixada e a consolidação rejeita outra revisão,
suíte inesperada, operação fora do escopo ou execução com falha. Só use a
pilha validada pelo script. O identificador no relatório é o alvo escolhido
e não atesta uma implantação remota.

Das 52 operações, 47 são chamadas diretas do cliente. Os dois GETs de
navegação pertencem ao e-mail assinado e ao callback OAuth. Os três GETs
alternativos de coleções são conferidos por `page.request` contra o mesmo
servidor, separados dos eventos HTTP observados na interface. Em
`tests/e2e/bff.spec.ts`, a jornada cria uma receita descartável, edita,
busca após logout, compara as coleções públicas, volta à conta, cancela a
primeira exclusão e confirma a segunda. O teste falha se ocorrerem chamadas
extras de mídia, PDF, interações ou escritas fora da ordem esperada.

Na revisão final da validação de vídeo, comparei diretamente o construtor
PHP de `RecipeContent` da extração de `304bad9`, `validVideoUrl` da aplicação
e `validVideo` do mock. Os três aceitaram cinco casos e recusaram 12,
incluindo a fronteira de 2048 bytes, controles ASCII, credenciais vazias
e barras extras. A verificação local usou PHP sem rede, com o domínio
montado somente para leitura. Essa comparação não integra a contagem E2E.

### Gravação interrompida e isolamento entre contas

Em `tests/e2e/content.spec.ts` o Playwright encaminha o POST de criação
uma única vez e interrompe a entrega do 201 ao navegador. A segunda aba
abre a consulta por autor e lê a receita criada antes de excluí-la. O teste
confere que não há outra gravação no editor, inclusive com Enter e após
liberar o envio. Na falha parcial separada somente a primeira resposta
de instruções é simulada com 503. O teste exige uma criação, uma escrita
de ingredientes e retomada explícita até a leitura do preparo.

O teste mobile anterior falhou no [CI de C112](https://github.com/paduanton/naturally/actions/runs/52591790078)
ao comparar coordenadas de quadros diferentes de `page-enter`. A diferença
observada foi de 0,30 px. Em `account-return.spec.ts`, as duas posições são
lidas no mesmo quadro e comparadas por igualdade exata. A recuperação de
sessão usa o mesmo princípio ao exigir o intervalo mínimo de 12 px. O teste
de troca de conta em `bff.spec.ts` aguarda a URL e o título da lista antes
de reabrir o editor, evitando que o segundo clique interrompa a navegação.

### Reprodução na revisão atual

Use as portas indicadas abaixo e um diretório novo para a primeira preparação.
As imagens e os pacotes devem existir localmente. O exemplo reaproveita o
volume da rodada anterior apenas em leitura. Se não houver esse volume,
prepare as dependências do projeto com o lockfile correspondente antes
de prosseguir. Execute a sequência em PowerShell e interrompa em caso de erro.

```powershell
$env:COMPOSE_DISABLE_ENV_FILE = 'true'
$root = '.cache/identity-796af87'
$stack = @('-p','naturally-frontend-identity-796af87','-f',"$root/compose.modern.yml",'-f',"$root/local-runtime.yml")
# Somente na primeira criação
node tools/identity-local.mjs prepare
docker compose @stack run --rm --no-deps --pull never init
docker run --pull never --rm --network none --read-only -u 33:33 -v naturally-frontend-identity-304bad9_vendor:/source:ro -v naturally-frontend-identity-796af87_vendor:/dest --entrypoint sh naturally-php-development:security-php8513 -c 'test -z "$(ls -A /dest)" && cp -R /source/. /dest/'
# A cada execução
docker compose @stack up --wait --wait-timeout 220 --no-build --pull never db redis mailpit
docker compose @stack run --rm --no-deps --pull never tools php artisan migrate --no-interaction --no-ansi
docker compose @stack up --no-deps --wait --wait-timeout 120 --no-build --pull never api
npm run test:e2e:identity
node tools/identity-local.mjs stop
```

Para trabalhar manualmente, use `node tools/identity-local.mjs check` e
`npm run dev:versioned` com a API ativa. Pare o servidor Angular antes
da suíte. O transporte dos provedores é simulado e o correio usa Mailpit.
As rotas de conta e de receitas são atendidas pela aplicação PHP real.
Nenhum serviço de produção participa.

### Evidência do candidato integrado

Reserve a porta 4200 para uma suíte de cada vez. Com a pilha anterior
parada, use a [cópia local do candidato](#reproduzir-em-ambiente-isolado)
em `.cache/bff-integration`. Ative o worker antes da jornada de PDF.
Rode `npm run test:e2e:bff`, `npm run test:e2e:bff:social` e então
`npm run contracts:observed -- --candidate`. Pare o worker e os serviços
após os testes. A segunda suíte simula o transporte dos provedores.

O modo `--candidate` lê apenas `test-results/bff` e
`test-results/bff-social`. O Playwright calcula os quatro hashes na
cópia local antes dos testes. O agregador exige origens de suíte corretas,
hashes iguais aos do manifesto e execuções aprovadas. Operações do mock
ou de outra revisão não completam a contagem. O controle identifica os
documentos da cópia local. Não comprova o código de uma API remota.

Em 30/12, a comparação de `runtime`, `docker/runtime` e
`compose.modern.yml` encontrou 669 arquivos na origem e 668 na cópia.
As diferenças foram a configuração local para a porta 4200 e a ausência
de `runtime/vendor/.gitignore` na cópia que monta as dependências em
volume. O hash do lockfile permaneceu igual ao da coleta de dezembro.

Na primeira execução, o teste de recuperação de filtros em
`tests/e2e/content.spec.ts` esperou três cards do mock. A API da pilha
local retornou dois. A asserção agora usa o GET que sucede o 422 para
conferir a quantidade, a ordem, o título e o link de cada receita ou o
estado vazio. O teste ainda exige apenas duas consultas da lista mesmo
após recarregar a categoria que falhou.

Na execução completa seguinte, passaram 19/19 jornadas no candidato com
worker de PDF, mais 3/3 com transporte social simulado. A consolidação
registrou 69/80 chamadas diretas na primeira suíte e 19/80 na segunda.
A união sem duplicatas foi de 80/80. A 81ª operação com 2xx no relatório
é a navegação pelo link assinado de e-mail do candidato. Os quatro hashes
foram conferidos nos 22 relatórios. Logs em `.cache/candidate118.log`
e `.cache/candidate119.log`. A última execução encerrou o worker e parou
API, Mailpit, Redis e banco, preservando os volumes locais.

## Histórico de Identity · 1c22d61 · 28/12/2026

As instruções desta seção exigem os manifestos da época. Para o código
atual use a reprodução de 796af87 acima.

O [manifesto próprio](../contracts/identity-versioned.json) fixa o commit e
o SHA-256 do OpenAPI. O script recusa alterações inesperadas nos arquivos
extraídos, nas referências do contrato, nas operações, nos pacotes instalados
e nas rotas do Laravel. Os dados de teste residem em volumes exclusivos do
frontend. Pré-requisitos locais incluem o Git do servidor, a imagem PHP 8.5.13
de desenvolvimento, imagens do Compose, Node da `.nvmrc` e Chromium.
Reserve as portas 4200, 8080, 8025 e 8091.

```powershell
$env:COMPOSE_DISABLE_ENV_FILE = 'true'
$root = '.cache/identity-1c22d61'
$identity = @('-p','naturally-frontend-identity-1c22d61','-f',"$root/compose.modern.yml",'-f',"$root/local-runtime.yml")
# Primeira preparação. O diretório de destino deve estar ausente.
node tools/identity-local.mjs prepare
docker compose @identity run --rm --no-deps --pull never init
docker compose @identity run --rm --no-deps --pull never dependencies composer install --no-dev --no-plugins --no-scripts --no-interaction --prefer-dist --no-progress
# A cada execução, com os volumes desse projeto.
docker compose @identity up --wait --wait-timeout 220 --no-build --pull never db redis mailpit
docker compose @identity run --rm --no-deps --pull never tools php artisan migrate --no-interaction --no-ansi
docker compose @identity up --no-deps --wait --wait-timeout 120 --no-build --pull never api
npm run test:e2e:identity
node tools/identity-local.mjs stop
```

Em 28/12, os pacotes foram copiados de um volume Composer local montado em
leitura. A instalação com rede desabilitada descartou os pacotes de dev e
o script conferiu os 101 pacotes restantes com o lockfile. OPcache está
habilitado apenas na cópia imutável. A revisão tinha 468 arquivos e 39 rotas.

As jornadas de diretório e perfil, sessões e telefones em
`tests/e2e/contract-journeys.ts` usam a mesma interface nos dois alvos.
Galerias, relações, denúncias e interações com receitas também compartilham
passos entre mock e candidato integrado. Só o mock recebe o identificador
de isolamento por teste, inclusive no segundo contexto de navegador.
O BFF usa Mailpit e o mock usa a caixa sintética da própria sessão. A
verificação de disponibilidade dos provedores externos continua separada.

### Evidência de 1c22d61

Em 28/12, após as duas correções de teste abaixo, a execução completa de
`npm run test:e2e:identity` passou em sequência, com 10/10 de conta,
3/3 de Socialite com transporte simulado e 4/4 de confirmação com Mailpit.
O relatório `--identity` contou 26, 19 e 8 chamadas distintas por suíte,
respectivamente, e 37/37 chamadas diretas na união. Os dois GETs de
navegação (link assinado e callback) foram conferidos por status e destino.
O resultado corresponde à revisão do manifesto executada no Docker local.
A pilha foi parada com `node tools/identity-local.mjs stop`.

### Cadastro compartilhado entre suítes

Na primeira rodada em `1c22d61`, o último teste de e-mail ficou na tela de
cadastro com o aviso de excesso de tentativas. A espera pela rota de conta
expirou antes de exercitar o caso de conta incorreta. O arquivo
`runtime/app/Modules/Identity/Http/routes.php` aplica `identity-registration`
aos POSTs de cadastro local e social. O `BrowserAuthServiceProvider.php`
limita a cinco cadastros por minuto por IP.

As suítes locais de cada pilha usam um worker e são sequenciais.
`tests/e2e/registration.ts` registra apenas os horários dos últimos cinco
retornos em `.cache/registrations-<pilha>.json`. Antes de um sexto cadastro
dentro da janela, aguarda até 61 segundos após o mais antigo. A asserção
exige 201 no primeiro envio. O teste não repete o POST nem altera os limites
do servidor. O mock permanece independente dessa espera.

Na repetição, o teste de confirmação entre abas esperou uma nova requisição
quando a aba original já exibia o sucesso. A notificação entre abas pode
atualizar a sessão antes do evento de foco. Em `tests/e2e/bff.spec.ts`,
o observador agora começa antes da abertura da segunda aba e exige na aba
original um GET de `/api/v1/auth/me` com 200, o mesmo e-mail e
`email_verified` verdadeiro. O teste também verifica o resultado na tela.

### Evidência de a44e52c

Em 28/12, `npm run test:e2e:identity` aprovou as dez jornadas principais e
parou na etapa social. Dois popups excederam 25 s, na confirmação para
restauração e no início via Facebook. O diagnóstico agora registra apenas
etapas e status HTTP do popup. Mantido o prazo de fechamento, a suíte social
inteira passou na segunda execução. A causa da intermitência permanece
indeterminada. Os comandos de conclusão foram

```powershell
node node_modules/@playwright/test/cli.js test -c playwright.email.config.ts
node tools/test-bff-social.mjs --identity --timeout 240000
node tools/observed-operations.mjs --identity
node tools/identity-local.mjs stop
```

O relatório final consolidou 10/10 (26 chamadas distintas), 4/4 de e-mail
(8 chamadas) e 3/3 sociais (19 chamadas). A união cobre 37/37 chamadas diretas
com resposta 2xx. Os dois retornos de navegação (link assinado e callback
OAuth) foram validados separadamente por status e destino. Mailpit e o
transporte simulado do Socialite mantiveram a execução local.

### Histórico de b880fe6

As três suítes foram executadas em comandos separados. Passaram 10/10 em
`playwright.identity.config.ts`, 4/4 em `playwright.email.config.ts` e 3/3
em `node tools/test-bff-social.mjs --identity --timeout 240000`. O limite
por jornada da primeira suíte foi 240 s. O endpoint de confirmação respondeu
204 após o clique e 403 para intenção ausente ou substituída. O callback de
cancelamento do Facebook simulado retornou 303 sem credenciais na URL de
destino. O teste observou o fechamento do popup e a sessão visitante preservada.
Com a conta ativa, cancelar o vínculo retornou a `/settings/security` com
o resultado público de cancelamento. A recarga manteve o Google e não criou
vínculo com o Facebook. O vínculo solicitado depois foi concluído. A suíte
social foi repetida sem recarga automática do servidor Angular.

`node tools/observed-operations.mjs --identity` reuniu 37/37 chamadas diretas
com 2xx. O GET assinado e o callback OAuth são navegações verificadas por
status e destino nos testes. O candidato integrado anterior continua com outro
SHA de Identity, portanto mantém suas expectativas de 204 e erros JSON.

## Histórico de 24/12/2026 · prévia de e-mail retirada

Em 24/12, a prévia `d3c4a990` passou nas três jornadas. Nas duas positivas,
o navegador recebeu 303 com destino fixo, `no-store` e `no-referrer`. Nenhuma
escrita de confirmação ocorreu antes do clique. A confirmação enviou um único
POST com `{}` e XSRF, recebeu 204 e permaneceu confirmada após recarga. Com
outra conta o retorno exibiu a orientação de divergência. Ao abrir a rota de
interface sem intenção válida o servidor rejeitou o POST com 403. As provas do
link ficaram restritas à navegação entre o Mailpit e o BFF.

Recortes usados com a revisão de Git `cf6d8ea` antes de iniciar a prévia:

```powershell
node node_modules/@playwright/test/cli.js test -c playwright.identity.config.ts --timeout 240000 --grep 'cadastro, recarga|sessão interrompida|link de e-mail exige|link assinado' --output test-results/c84-identity
node node_modules/@playwright/test/cli.js test -c playwright.identity.config.ts --timeout 240000 --grep 'cadastro, recarga' --output test-results/c84-login
```

O primeiro recorte passou em 3/4 e o segundo em 1/1. A segunda execução
repete o caso que excedeu 25 segundos no login. O limite de 240 segundos é
por jornada. O tempo por ação continuou em 25 segundos.

## Recuperação de falhas após o C68 · 18/12/2026

Base `ee54d36` com alterações locais. O alvo foi o candidato do manifesto,
em `.cache/bff-integration`, com banco, Redis, Mailpit e worker das filas
`pdf,default`. Foram reconferidos os 459 arquivos de aplicação, as rotas e
os quatro contratos da cópia contra a origem. O inventário do Laravel conferiu
com as 86 operações em `node tools/operations.mjs .cache/c69-routes.json`.
O ramo `c314a6d` não inclui esses quatro módulos integrados.

Após iniciar o projeto isolado como documentado abaixo, execute em série:

```powershell
npm run test:e2e:bff -- --grep 'descoberta pública|receita própria|publicação recupera|galeria do perfil|diretório privado' --reporter=list --output=test-results/c69-bff
npm run test:e2e:bff -- --grep 'publicação recupera|receita própria|editor separa contas' --reporter=list --output=test-results/c72-bff
```

O primeiro recorte passou em 6/6. O segundo, após ajustar o editor, passou
em 3/3 e repete dois casos do primeiro. Logs em `.cache/c69-bff.log` e
`.cache/c72-bff.log`. O worker e os quatro serviços foram encerrados, com
volumes preservados. A conferência não repete a suíte social do C68.

- O Laravel recusou a ordenação inválida com 422. Uma única resposta 503
  de categorias foi injetada pelo Playwright. O recarregamento de categorias
  atingiu a API sem repetir a busca de receitas.
- A primeira escrita de instruções recebeu um 503 injetado. Ao salvar de
  novo, o teste contou um único POST de criação, um PUT de ingredientes e
  nenhum PATCH de metadados durante a jornada inteira.
- A edição real da receita em uma segunda aba tornou o arquivo pronto da
  primeira aba indisponível. O GET recebeu 404, sem interceptação. Depois de
  uma nova solicitação explícita, a fila gerou o PDF e o navegador concluiu
  o download. O caso reproduz a invalidação de `QueuedRecipePdfTest`.
- Também foram conferidos o diretório autenticado, o perfil público, as
  imagens, o vínculo entre pessoas, as relações em comum, contato e troca
  de conta com o editor aberto. Os resultados são locais, sem deploy.

## Candidato integrado em 18/12/2026 · America/Sao_Paulo

No frontend `7942579` com mudanças locais, a cópia isolada do candidato
corresponde à origem do manifesto nos 459 arquivos de aplicação, nas rotas,
nos quatro contratos, nas migrations, em `docker/runtime`, no Compose, em
`runtime/bootstrap/app.php` e no lockfile do Composer. Foram reutilizados os
volumes próprios de `naturally-frontend-integration`, com a API, banco, Redis,
Mailpit e um worker de `pdf,default`. O projeto de Identity foi parado antes
da reutilização das portas. Os dois projetos têm volumes distintos.

- `node tools/operations.mjs .cache/c65-candidate-routes.json` confirmou 86
  operações a partir de 78 registros de rota. O inventário separa os verbos
  quando uma rota aceita mais de um. Há 73 operações em OpenAPI e outras 13
  de comunidade com evidência provisória.
- `npm run test:e2e:bff` passou em 14/14 no Chromium e observou 69/80
  chamadas diretas. Os resultados do link assinado coincidiram com os da
  revisão de Identity abaixo. Houve ainda interação entre duas contas,
  galeria, filtros, publicação com recuperação de uma falha 503 injetada,
  avaliação, comentários, favoritos e download do PDF após processamento.
- `npm run test:e2e:bff:social` passou em 3/3 com Socialite do candidato e
  provedores simulados. Houve 19 chamadas diretas distintas com 2xx, incluindo
  11 adicionais. `npm run contracts:observed -- test-results/bff test-results/bff-social`
  confirmou 80/80 chamadas na união. O serviço temporário, o worker e os
  quatro serviços do Compose foram parados. Os volumes foram preservados.

Quatro GETs alternativos permanecem fora do cliente. O detalhe já fornece
ingredientes, instruções e tags. O fluxo de PDF usa a fila em vez da rota
síncrona. As duas navegações pertencem ao navegador. Não somar esses seis
casos ao denominador de chamadas diretas.

## Identity no Git em 18/12/2026 · America/Sao_Paulo

Frontend em `7942579` com as mudanças locais. Backend em
`10055ab94c66394426be484f3b6e9742bfa059e5`, extraído de objetos Git em uma pasta
ignorada do frontend. A conferência de 465 arquivos inclui o ajuste da URL pública
na cópia de `runtime/settings/local.json` para `http://localhost:4200`. O override
do Compose seleciona a imagem local de desenvolvimento com PHP 8.5.13.
São 101 pacotes de produção com nome, versão e referência de distribuição
conferidos contra o lockfile dessa revisão. As 38 rotas de `/api/v1` do Laravel
coincidem com o OpenAPI de Identity. A revisão não contém o restante da API.

Em Windows com Node 26.15.0, `npm run test:e2e:identity` passou em 9/9
jornadas da API local e 3/3 com Socialite e os serviços de Google, Facebook e X
simulados. As respostas 2xx cobriram 25 das 36 chamadas diretas no primeiro
grupo e 19 no segundo, com sobreposição. A união cobriu 36/36.

| Verificação | Resultado observado |
|---|---|
| Fronteira do navegador | Host ou porta de Origin incorretos retornaram 403. A origem correta recebeu 204 e `no-store` na preparação. Login sem header CSRF recebeu 419. A sessão permaneceu anônima. |
| Pessoas | Diretório sem sessão retornou 401. A busca autenticada e o perfil público após logout expuseram somente `id`, `name` e `username`. |
| Navegação assinada | Com sessão correta, 204 sem tela e atualização da SPA por `/auth/me` após o evento de foco. Sem sessão, 401 JSON. Com outra conta, 403 JSON. As duas contas continuaram pendentes. |
| Navegação OAuth | Callback aceito retornou 303 e o cancelamento testado retornou 401 JSON. A sessão permaneceu anônima no cancelamento. |

O teste do editor verifica isolamento entre contas sem gravar receita.
Esse resultado não comprova a presença do módulo Recipes nessa revisão.
O evento de foco é disparado pelo teste no Chromium headless. As requisições,
cookies, mensagens no Mailpit e validações da sessão são reais no ambiente
isolado. Os serviços foram parados ao terminar e os volumes foram mantidos.

### Como reproduzir em PowerShell

Use Node da `.nvmrc`, dependências do frontend, Chromium do Playwright e Docker
Compose. O repositório irmão precisa conter o commit fixado. Reserve as portas
4200, 8080, 8091 e 8025. A preparação recusa sobrescrever a pasta existente.
Execute o primeiro bloco apenas na criação do ambiente. Para a imagem PHP,
use a linha de build se a tag de desenvolvimento ainda não existir.

```powershell
npm run identity:local -- prepare
$root = '.cache/identity-10055ab'
docker build --target development -t naturally-php-development:security-php8513 "$root/docker/runtime"
$env:COMPOSE_DISABLE_ENV_FILE = 'true'
$identity = @('-p', 'naturally-frontend-identity-10055ab', '-f', "$root/compose.modern.yml", '-f', "$root/local-runtime.yml")
docker compose @identity run --rm --no-deps --pull never init
docker compose @identity run --rm --no-deps --pull never dependencies composer install --no-dev --no-plugins --no-scripts --no-interaction --prefer-dist --no-progress
```

Nas execuções seguintes, reaproveite exclusivamente os volumes desse projeto.
O comando de teste verifica a cópia, portas, pacotes e rotas antes de cadastrar
contas descartáveis. A segunda suíte executa o Socialite da revisão em serviço
temporário com transporte simulado. Não use outras instâncias nessas portas.

```powershell
$env:COMPOSE_DISABLE_ENV_FILE = 'true'
$root = '.cache/identity-10055ab'
$identity = @('-p', 'naturally-frontend-identity-10055ab', '-f', "$root/compose.modern.yml", '-f', "$root/local-runtime.yml")
docker compose @identity up --wait --wait-timeout 130 --no-build db redis mailpit
docker compose @identity run --rm --no-deps --pull never tools php artisan migrate --no-interaction --no-ansi
docker compose @identity up --no-deps --no-build --pull never --wait --wait-timeout 120 api
npm run test:e2e:identity
npm run identity:local -- stop
```

O limitador `identity-registration` em `BrowserAuthServiceProvider.php` admite
cinco cadastros por minuto por IP. Uma execução ampliada atingiu 429 na sexta
conta. `tests/e2e/registration.ts` agora espaça os envios em um único worker
antes do clique. O teste exige 201 sem reenvio. Aguarde o fim da janela se
outra execução acabou de usar o mesmo ambiente.

Naquela revisão, o relatório `npm run contracts:observed -- --identity` usava exclusivamente
`test-results/identity` e `test-results/identity-social`. A partir de
`b880fe6`, exige também `test-results/identity-email`. Rejeita suítes com
falha, alvos trocados, operações fora do documento e chamadas diretas sem
evidência 2xx na união. As duas navegações são verificadas nos próprios testes.
O callback 303 fica fora da contagem de 2xx. Os relatórios guardam os padrões
de rota, sem URLs de verificação, cookies, corpos ou identificadores concretos.

## Avisos de conta e abas em 17/12/2026 · America/Sao_Paulo

Base do frontend em `e20ee9d` com mudanças locais. Cópia isolada do candidato
do [manifesto](../contracts/provenance.json), com MySQL, Redis, Mailpit e
worker local. A branch do backend foi consultada em `36a1eec` e novamente em
`10055ab`. O servidor exercitado foi a cópia isolada. A comparação entre o
diretório do candidato e a cópia usada nos testes encontrou os mesmos 459 arquivos
de `runtime/app`, um de `runtime/routes` e quatro em `runtime/resources/contracts`,
com bytes idênticos. Os dois arquivos `runtime/composer.lock` também coincidem
entre essas cópias e diferem do lockfile do ramo remoto.

- Após a troca de senha em uma aba, uma segunda aba que exibia a conta
  recebeu a mudança e ofereceu **Retomar acesso** sem recarregar. Outro contexto
  de navegador detectou uma revogação por meio de uma nova leitura ao receber
  `focus`. O teste dispara o evento porque o Chromium headless mantém o foco.
- Em `tests/e2e/mailpit.ts`, o teste reconhece avisos por destinatário sintético
  e assunto, para evitar confundir o aviso com as boas-vindas. Exige destinatário
  único, link local de login sem parâmetros e ausência de endereço novo no aviso
  ao anterior. Também confere a existência de uma verificação para a nova caixa.
- Os avisos de recuperação com redefinição de senha, senha alterada, e-mail
  alterado e restauração foram observados via API normal. Restauração social e
  definição da primeira senha usaram o Socialite do candidato com serviço externo
  simulado. O Mailpit local não mede entrega em provedores comerciais de e-mail.
- Para repetir a conferência use os comandos de 16/12 abaixo. Execute uma suíte
  por vez, pois o endereço do navegador é o mesmo em ambas.

Depois de ajustar o editor, o seguinte recorte cobre a saída e a troca de conta
em outra aba, o formulário em branco ao iniciar uma nova edição, a atualização de
credenciais, a recuperação de falha parcial e o caminho de publicação com PDF.

```powershell
npm run test:e2e:bff -- --grep "editor separa contas|publicação recupera|senha e e-mail novos|receita própria aceita" --output=test-results/bff-editor --reporter=list
```

O recorte terminou em 4/4 e observou 32 operações com 2xx. O teste com duas
abas confirmou que o conteúdo não publicado deixou de aparecer após a saída da
conta, a segunda conta iniciou outro formulário vazio e nenhuma escrita de receita
foi enviada nessa troca. Em testes unitários, a troca durante cada uma das quatro
escritas interrompeu as etapas seguintes ou a navegação ao detalhe.

## Integrações de 16/12/2026 · America/Sao_Paulo

Base do frontend em `7f60044` mais as alterações locais. Node 26.15.0 em Windows.
O servidor foi consultado em modo de leitura. Os testes HTTP usaram a cópia em
`.cache/bff-integration`, identificada pelos quatro hashes do
[manifesto](../contracts/provenance.json). O ramo do servidor, as mudanças locais
e o candidato são fontes distintas. Veja a [conferência](backend-gaps.md).

### Cadastro local e link de e-mail

Em `tests/e2e/bff.spec.ts`, uma conta descartável recebe o e-mail de boas-vindas
com destino em `/auth/login` e outro e-mail com o endereço assinado. O teste
obtém os dois links antes de solicitar o reenvio. Outra aba do mesmo contexto
navega para a verificação e recebe 204. Chromium sem interface não notificou a
aba original ao alternar as páginas. O teste envia explicitamente o evento
`focus` à janela, exige 200 em uma nova consulta a `/auth/me` e verifica a tela.
O comportamento de foco do navegador em uso manual ainda precisa de conferência.
O servidor continua sem redirecionar o link para a interface.

### Socialite com serviços externos simulados

Use apenas a cópia isolada e o banco descartável descritos em
[reprodução](#reproduzir-em-ambiente-isolado). São necessários os volumes
inicializados, as dependências do candidato, as migrations aplicadas e os
serviços db, redis e mailpit do projeto `naturally-frontend-integration`. Pare
outros servidores Angular na porta 4200 antes de executar as suítes em sequência.

```powershell
npm run test:e2e:bff
npm run test:e2e:bff:social
npm run contracts:observed -- test-results/bff test-results/bff-social
```

O primeiro comando usa a API normal na porta 8080 e requer o worker do PDF.
O segundo inicia um servidor de teste separado apenas no loopback, porta 8091.
`tools/test-bff-social.mjs` verifica os hashes antes da execução e para o
contêiner pelo ID ao final. Se o processo for interrompido, confira se
`naturally-frontend-social-test` continua ativo antes de repetir a execução.
Os arquivos de `tests/` e `tools/` estão fora da imagem de produção.

O controlador de teste `tests/bff-social/router.php` é montado em modo de leitura,
fora de `/app`. Ele exige ambiente local, origem e serviços do Compose isolado.
O código do candidato executa as rotas, CSRF, sessão, validação de estado,
Socialite, persistência, envio ao Mailpit e regras de acesso. Seguindo
`SocialiteProviderTest.php`, o transporte Guzzle do Socialite recebe respostas
sintéticas para troca de código e consulta de identidade. As credenciais de
teste e o identificador sintético são gerados no tmpfs do contêiner.

O Playwright habilita os botões apenas nessa sessão e intercepta a navegação
HTTPS dos provedores. Confere o destino do callback e a presença de PKCE para
Google e X. A resposta simulada volta à mesma porta em HTTP local. Origin e
Host não são removidos. Essa tradução na simulação não valida o certificado,
as URLs registradas, consentimento nem a troca de dados com provedores reais.
O runtime publicado deve usar a origem HTTPS registrada.

Em `tests/bff-social/social.spec.ts`, a conta Google passa por criação, recarga,
novo login, exclusão, restauração, confirmação recente, proteção do último método,
vínculo e remoção do Facebook e definição da primeira senha. Outra jornada
cancela um cadastro e completa o acesso pelo X sem endereço inicial. O Mailpit
fornece o link com a prova, que é consumida antes de mostrar o e-mail confirmado.
Os passos compartilhados com o mock ficam em `tests/e2e/social-journeys.ts`.

### Resultado de 16/12

| Execução no Chromium | Jornadas | Operações distintas com 2xx | Chamadas diretas da SPA com 2xx |
|---|---:|---:|---:|
| Candidato isolado, API normal | 10/10 | 70 | 69/80 |
| Candidato com Socialite e provedores simulados | 3/3 | 19 | 19/80 |
| União das duas execuções | 13/13 | 81 | 80/80 |

Oito chamadas diretas ocorreram nas duas suítes. A segunda acrescentou 11 à
primeira. A confirmação de e-mail por navegação explica o 81º sucesso com 2xx.
O callback do Google retornou 303 para `/auth/social/complete`. Ao negar o
acesso no Facebook, a janela recebeu 401 com JSON. O teste fecha a janela e
confere que a SPA continua como visitante, inclusive após recarregar.

Das 86 operações inventariadas, quatro GETs alternativos ficam fora da SPA.
O detalhe já fornece ingredientes, instruções e tags. A aplicação usa a fila
em vez da geração síncrona de PDF. O inventário mede método e caminho. Um
sucesso por operação não comprova todos os parâmetros, falhas ou permissões.

O relatório de operações considera somente execuções com resultado aprovado.
Ao consultar dois diretórios, a união deduplica método e caminho. O 303 do callback
é uma navegação separada das chamadas 2xx. Não some as duas contagens diretamente.
Os números de 15/12 abaixo correspondem à execução anterior.

## Execução de 15/12/2026 · America/Sao_Paulo

Frontend `master` em `51d1727` com alterações locais, Node 26.15.0 e Chromium
no Windows. O alvo foi a cópia isolada do candidato identificado em
[proveniência](../contracts/provenance.json). O HEAD local do servidor era
`ee04f9b` e a árvore continha mudanças adicionais. Nenhum desses dois estados
substituiu a cópia em teste. Não houve acesso ao ambiente publicado.

`npm run test:e2e:bff` passou nas dez jornadas em 3,7 minutos, sem repetição
automática. Os testes usaram o proxy na mesma origem, contas sintéticas, MySQL,
Redis, Mailpit e worker das filas `pdf,default`. Foram exercitados os seguintes fluxos.

| Suíte | Jornadas e verificações |
|---|---|
| `session.spec.ts` · 1 | Cadastro, recarga, saída, login inválido e válido, CSRF, cookie HttpOnly e perda do cookie em tela privada. |
| `bff.spec.ts` · 4 de identidade | Perfil, telefones, revogação individual e das outras sessões entre dois contextos. Link assinado e recuperação de senha. Troca de senha e e-mail com novo login. Exclusão e restauração da conta com nova senha. |
| `bff.spec.ts` · 2 de comunidade | Diretório, perfil, seguir e deixar de seguir, relações em comum, contato, curtidas, favoritos, comentários e avaliações. Inclusão, edição de metadados, ampliação e remoção de imagens de perfil, receita e avaliação. |
| `content.spec.ts` · 3 | Descoberta, filtros, detalhe ausente, publicação por etapas, retomada após um único 503 injetado nas instruções, checklist, leitura ampliada, imagem, comentário, favorito privado, geração e download do PDF, exclusão. |

O teste de e-mail consumiu o link obtido no Mailpit com uma requisição no
navegador autenticado e verificou a resposta 204 sem seguir redirecionamentos.
Em seguida abriu a página Angular explicitamente. A tela confirmou o e-mail
usando os dados da sessão. Esse passo manual precisa ser substituído pelo retorno
de navegação quando o contrato mudar. A recuperação de senha e a restauração já
usaram os links da aplicação e verificaram a remoção dos fragmentos.

### Operações observadas

O inventário foi comparado com as rotas do candidato por
`npm run contracts:routes -- .cache/api-map/routes.json`. Para reproduzir,
gere essa exportação com `php artisan route:list --json --no-ansi` na cópia
isolada. O manifesto contém 86 operações, das quais 73 têm OpenAPI e 13 de
comunidade são provisórias.

Após cada suíte execute `npm run contracts:observed -- test-results/bff` ou
use `test-results/mock` e `test-results/browsers`. O observador considera os
métodos e caminhos parametrizados com resposta 2xx em testes aprovados.

- O Chromium com BFF registrou 69 de 80 operações diretas e o GET assinado de
  e-mail, totalizando 70 operações com sucesso.
- O Chromium com mock registrou 44 diretas. Dessas, 33 também apareceram no
  candidato e 11 tiveram sucesso somente no mock. As 11 são criação da primeira
  senha, início de autorização, confirmação e restauração social, cinco operações
  de cadastro social, autorização de vínculo e remoção de vínculo.
- A união cobre as 80 chamadas diretas. O callback OAuth é uma navegação com
  redirecionamento simulado e fica fora da contagem 2xx. As quatro leituras
  alternativas de ingredientes, instruções, tags e PDF síncrono ficam fora da SPA.
- A evidência mede execução por operação. Uma observação não cobre todos os
  parâmetros, negações de acesso e cenários de falha. A expiração por tempo,
  provedores reais, envio de e-mail externo e produção continuam sem validação.

Registros locais em `.cache/bff9.log` e `.cache/mock9.log`. Após a execução,
o worker temporário, a API, o Mailpit, o Redis e o banco foram parados. Os
volumes foram preservados.

## Histórico de 11 e 14/12/2026

Em 11/12/2026, a integração usou o candidato local identificado em
[contracts/provenance.json](../contracts/provenance.json), dentro do projeto
Docker Compose isolado `naturally-frontend-integration`. A base do frontend era
`master`, commit `b750511`, com a modernização na árvore de trabalho.
Esta evidência cobre o candidato local. A versão publicada continua sem confirmação.

### Origem do código

O diretório `.cache/bff-integration` contém cópias de `runtime/`, `docker/runtime/`
e `compose.modern.yml` do candidato indicado no manifesto. A comparação byte a byte
dos 660 arquivos de runtime fora de `vendor/` encontrou diferença somente em
`settings/local.json`. A cópia usa a URL pública `http://localhost:4200`. O código
original do backend foi consultado somente para leitura. Os quatro contratos têm
os SHA-256 do manifesto. O SHA-256 de `runtime/composer.lock` nas duas cópias é
`6388d5d7819a4cf5ec91702696b4da664fa6cb7a5f5ffd33b72f1e61266f5788`.

O manifesto registra o HEAD `4fec62a` observado na coleta anterior. Na validação,
o HEAD local do backend era `62179c2a41b1c2e8a66027f377645438127196e5`.
Nessa revisão, somente Identity estava versionado entre os quatro contratos.
O contrato já inclui a restauração social. Em comparação com o candidato, faltam
`GET /api/v1/users` e `GET /api/v1/users/{username}`. Os caminhos em comum e
os schemas em comum são iguais. A árvore de trabalho do backend tinha outras
mudanças em Identity, inclusive em `Login` e na descrição de `OAuthAuthorization`,
além de um Media sem as três rotas de PDF e de um Recipes com o mesmo hash.
Essas alterações não foram incorporadas aos snapshots.

### Verificações executadas

O MySQL iniciou sem tabela de migrations. `artisan migrate --no-interaction` criou
o schema no banco do projeto isolado. `artisan migrate:status` confirmou as 20
migrations no primeiro lote. Docker indicou API, MySQL, Redis e Mailpit saudáveis.
O worker temporário iniciou nas filas `pdf,default`, com conexão `database` e
duração máxima de 90 minutos. A inicialização do worker sozinha não comprova a
renderização de um PDF.

Os testes HTTP diretos usaram o loopback `127.0.0.1:8080`. Nas rotas da API,
foram enviados `Host: localhost:4200` e `Origin: http://localhost:4200`, com
as variações indicadas na tabela. Não foram persistidos cookies nem dados de conta
nessas verificações. Cada requisição começou sem sessão.

| Requisição GET | Resultado observado |
|---|---|
| `/health/live` | 200, corpo `{"status":"up"}` |
| `/api/v1/auth/csrf-cookie` | 204 |
| `/api/v1/auth/me` | 401 |
| `/api/v1/auth/me` com origem `http://localhost:8080` | 403 |
| `/api/v1/auth/me` com Host `localhost:8080` | 403 |
| `/api/v1/recipes` | 200 |

### Jornadas no navegador

Após iniciar os serviços abaixo, deixe a porta 4200 livre e rode
`npm run test:e2e:bff`. O Playwright inicia o Angular com o proxy de integração.
A suíte cria contas descartáveis no banco isolado. Não use dados de produção.

Em 11/12/2026, as quatro jornadas passaram em Chromium em dois minutos.

- Cadastro local, recarga, logout, senha incorreta e login com cookie HttpOnly.
- Busca sem resultados, filtros após recarga e detalhe inexistente.
- Criação por etapas e retomada sem duplicação. O teste injetou uma única resposta
  503 na escrita das instruções. Os demais pedidos chegaram ao candidato local.
- Publicação, upload PNG com leitura da imagem, comentário, favorito privado,
  geração do PDF na fila, download e exclusão da receita.

O worker e o banco eram reais. Os provedores externos de identidade continuam
simulados em outra suíte. A publicação do candidato não foi verificada.

Em 14/12/2026, `npm run test:e2e:bff -- tests/e2e/session.spec.ts` passou
em Chromium (1/1). A jornada foi ampliada para remover apenas o cookie de
sessão com a tela de segurança aberta. Ao atualizar os dados, o controle de
encerramento da sessão desapareceu e o link para retomar o acesso levou ao
login com destino interno `/settings/security`. Isso simula a perda do cookie
no navegador. A expiração natural no relógio do servidor não foi medida.
API, MySQL, Redis e Mailpit foram parados após o teste, mantendo os volumes.

## Reproduzir em ambiente isolado

Siga o `docs/runtime.md` do candidato. Prepare as cópias acima na pasta ignorada
do frontend e configure apenas a URL pública no JSON copiado. Mantenha os
provedores desabilitados para desenvolvimento HTTP. Certifique-se de que o nome
do projeto e as portas 8080 e 8025 estejam disponíveis ou pertençam a esta
instância. Os comandos abaixo usam PowerShell a partir da raiz do frontend.

```powershell
$env:COMPOSE_DISABLE_ENV_FILE = 'true'
$composeBff = @('-p', 'naturally-frontend-integration', '-f', '.cache/bff-integration/compose.modern.yml')
docker compose @composeBff ps -a
docker compose @composeBff --profile tools build tools
docker compose @composeBff run --rm --no-deps init
docker compose @composeBff run --rm --no-deps dependencies
docker compose @composeBff up --wait db redis mailpit
docker compose @composeBff run --rm --no-deps tools php artisan migrate --no-interaction --no-ansi
docker compose @composeBff run --rm --no-deps tools php artisan migrate:status --no-ansi
docker compose @composeBff up --no-build --no-deps --wait --wait-timeout 90 api
docker compose @composeBff run --detach --rm --no-deps --name naturally-frontend-integration-worker tools php artisan queue:work database --queue=pdf,default --sleep=3 --timeout=60 --max-time=5400 --quiet
```

Nesta execução a imagem PHP local, a inicialização de volumes e a instalação do
Composer já estavam prontas quando as migrations começaram. Para retomar, confira
o estado antes de repetir etapas. O Compose monta o código somente para leitura.
As credenciais geradas pelo inicializador permanecem nos volumes isolados.
O MySQL e o Redis não publicam portas. O Mailpit atende localmente em 8025.

Execute `npm start` com o proxy do BFF e abra `http://localhost:4200`. O proxy
deve manter Host e Origin. Use apenas contas descartáveis de teste. Para encerrar,
pare o worker se ainda estiver ativo e desligue somente o projeto isolado.
Os comandos preservam os volumes para a próxima execução.

```powershell
docker stop naturally-frontend-integration-worker
docker compose @composeBff down
```
