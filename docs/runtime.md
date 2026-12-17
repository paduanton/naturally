# Desenvolvimento, integração e execução

## Requisitos locais

Use o Node LTS da `.nvmrc` (26.15.0) e o npm compatível com `package.json`.
Você pode selecionar essa versão apenas no terminal do projeto.
No Windows com NVM instalado, uma opção é colocar a pasta dessa versão no PATH do
processo. Nunca sobrescreva variáveis de sistema como HOME para isso.

```powershell
npm ci
npm ci --prefix tools/contracts
npm run contracts:check
npm run dev:mock
```

Abra `http://localhost:4200`. Os mocks são locais, com dados sintéticos e estado
descartável. Use cadastro para criar uma conta de teste. Reiniciar o mock pode
descartar os dados; isso não é persistência do produto. Nunca reutilize senha real.

`npm run mock:postman` é a entrada do mock via Postman CLI. O modo local não exige
publicar mock nem autenticar em um workspace. `npm run dev:mock` coordena o servidor
HTTP local e o Angular usando o mesmo handler. Controles de cenário ficam fora do
bundle de produção. Stories usam providers/fixtures próprios e componentes reais.

Para verificar o transporte do Postman CLI, feche o servidor de desenvolvimento,
rode `npm run mock:postman` na porta 4301 e, em outro terminal, execute
`npm run test:postman`. Os oito cenários de identidade usam dados sintéticos e
o endereço fixo de loopback do manifesto. Encerre o servidor com Ctrl+C.
Esses mesmos casos integram `npm run test:mock` contra o servidor Node em memória.

## Comandos de verificação

```powershell
npm run lint
npm run typecheck
npm run format:check
npm run contracts:check
npm run catalog:check
npm run test:coverage
npm run test:mock
npm run build
npm run build-storybook
npx playwright install chromium firefox webkit
npm run test:stories
npm run test:e2e
npm run test:browsers
```

Não registre sucesso se um comando falhar ou se faltarem browsers/ferramentas.
`docs/implementation-status.md` deve distinguir resultados já executados daqueles
somente preparados no CI. O gerador de contratos usa um lockfile isolado por sua
compatibilidade com TypeScript 5. A aplicação usa TypeScript 6. No Windows, rode
também `npm run test:visual` para conferir as referências em Chromium.
O comando de instalação de navegadores é necessário só na preparação da máquina
ou após uma atualização do Playwright. Com os binários disponíveis, as suítes de
mock funcionam sem provedores externos.

## BFF real local

1. Conferir revisão/candidato no manifesto e o `docs/runtime.md` correspondente do
   backend. O README legado do backend não é a orientação do runtime modernizado.
2. Usar o ambiente de desenvolvimento isolado descrito pelo backend. Seu script
   `scripts/dev.ps1 up` prepara serviços e volumes, mas **não executa migrations**.
   A inicialização de schema segue o procedimento do proprietário do backend.
3. Confirmar `/health/live` na porta 8080 e o schema necessário. MySQL e Redis ficam
   internos. Mailpit local usa a porta 8025. Preserve os volumes de teste.
4. Alinhar a URL pública configurada do BFF a `http://localhost:4200`, e usar
   `npm start` com `proxy.conf.cjs`. O destino é `http://127.0.0.1:8080`.
   Uma configuração JSON externa pode ser montada sem alterar a árvore do backend.
5. Preservar Host e Origin do navegador. Em caso de 403, confira se esquema,
   host e porta coincidem com a URL pública do BFF.
6. Reexecutar as jornadas de sessão, conta, receitas, comunidade, mídia/PDF contra
   o BFF real com dados de teste. Não usar reset/headers de cenário do mock.

Para OAuth real, a URL pública e os callbacks precisam de HTTPS aceito pelos
provedores. Cadastre os aplicativos e escopos previstos no BFF; client secrets
ficam apenas nos arquivos secretos do backend. Ativar um botão no JSON público
não configura nem autoriza um provedor no servidor.

## Prévia do container sem `.env`

Para testar sem acesso a um registro externo, use uma imagem de runtime do
Naturally já disponível no Docker local. O comando abaixo monta a saída atual
do Angular e a configuração Nginx em modo de leitura, com porta efêmera no
loopback. O contêiner de teste é encerrado ao final.

```powershell
npm run build
node infra/tests/container-smoke.mjs naturally:test --local-bundle
```

O teste confere links diretos, callbacks reservados à API, política de cache,
cabeçalhos e execução sem root. O CI executa o mesmo comando sem
`--local-bundle` para conferir os arquivos realmente incluídos na imagem.

```powershell
./infra/local.ps1 config
./infra/local.ps1 up
```

A prévia usa `http://localhost:8088`. O gateway do Compose encaminha `/api/v1` ao
BFF do host na porta 8080, preservando a origem do navegador. O BFF precisa usar
`http://localhost:8088` como URL pública nesse cenário. Não execute simultaneamente
essa topologia e a da porta 4200 com a mesma configuração de origem.

O script desabilita o carregamento automático de `.env` pelo Compose e restaura a
variável anterior do processo ao terminar. `down` remove somente os containers da
prévia; não inclui remoção de volumes de backend. A imagem estática isolada retorna
503 para a API e preserva o erro sem redirecionar para a página da SPA.

## Configuração pública runtime

O schema contém apenas `apiBasePath: /api/v1`, `version` e `socialProviders`.
`public/runtime-config.json` atende o desenvolvimento; ConfigMap atende AKS. A
aplicação valida antes do bootstrap. O arquivo é público e usa `Cache-Control:
no-store`; mudanças entram na próxima carga. O checksum no Deployment causa rollout
controlado quando o ConfigMap muda, inclusive em montagem por subPath.

Não é necessário rebuild por ambiente. Não colocar endereço de banco, senha,
secret OAuth, token Azure ou lógica de autorização nesse JSON.
