# Validação local do BFF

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
