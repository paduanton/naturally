# Arquitetura do frontend Naturally

O frontend é uma SPA Angular e o BFF é um serviço externo responsável por sessão,
autorização, regras de negócio e persistência. O navegador acessa ambos pela mesma
origem: arquivos da SPA em `/` e HTTP do BFF em `/api/v1`.

```mermaid
flowchart LR
  Browser[Navegador] --> Gateway[Gateway HTTPS da origem pública]
  Gateway -->|/| Static[Frontend estático Nginx]
  Gateway -->|/api/v1| BFF[BFF Naturally]
  BFF --> Session[Sessão e infraestrutura do backend]
```

## Organização e dependências

`features/identity`, `features/recipes`, `features/community` e `features/media`
concentram seu vocabulário e casos de uso. `domain` contém modelos e funções puras;
`application` coordena jornadas e estado; `data-access` traduz contratos HTTP;
`presentation` compõe páginas, formulários e componentes. `shared/ui` contém
componentes reutilizáveis sem conhecimento de API, sessão ou armazenamento.

DTOs gerados são formatos de transporte. Parsers validam dados desconhecidos nas
fronteiras e produzem modelos utilizados pela UI. Não duplicar regras autoritativas
de propriedade, autorização ou concorrência no cliente. Guards melhoram navegação;
uma rejeição do servidor sempre prevalece.

Signals armazenam estado de apresentação e valores derivados. RxJS trata fluxos
HTTP canceláveis e composição assíncrona. Não introduzir um store global para dados
que pertencem a uma página. Não persistir sessão, provas ou respostas privadas.

## Sessão e autenticação

`/auth/me` distingue visitante, autenticado e indisponibilidade. Antes de uma escrita
anônima, carregar `/auth/csrf-cookie`; enviar `X-XSRF-TOKEN` a partir de `XSRF-TOKEN`.
O cookie da sessão é HttpOnly e permanece inacessível ao código da aplicação.
Após login, cadastro, logout ou autenticação social, revalidar a sessão do servidor.

O popup social conduz o navegador ao endereço de autorização retornado pelo BFF.
O backend recebe o callback e estabelece a sessão. A mensagem entre janelas é uma
notificação, não uma credencial: validar origem e janela e consultar `/auth/me`.
Disponibilizar continuação na própria aba quando popups/opener não funcionarem.
Não transportar token/secret em URL, postMessage ou storage.

## Contratos e ambientes

Os snapshots em `contracts` pertencem ao candidato identificado no manifesto de
procedência. O mesmo cliente HTTP atende mock, BFF local e BFF publicado; o proxy ou
Gateway determina o destino. Configuração runtime pública em JSON não altera essa
fronteira de origem e nunca desabilita proteção CSRF/Origin.

O gerador OpenAPI possui dependências isoladas em `tools/contracts`: o pacote atual
exige TypeScript 5, enquanto a aplicação usa TypeScript 6. Cada ferramenta tem seu
lockfile; código gerado é validado por `npm run contracts:check`.

## Atomic Design

Átomos: elementos simples; moléculas: composição pequena; organismos: blocos de
domínio; templates: estrutura de layout; páginas: rota e integração. A classificação
descreve responsabilidade, não tamanho do arquivo. Não criar wrappers vazios para
preencher níveis. O catálogo usa uma entrada canônica por componente real e stories
para variantes/estados. Aplicação e Storybook compartilham tokens e assets.

## Cache, falhas e escalabilidade

Respostas atuais do BFF usam `no-store, private`. O frontend mantém somente estado
necessário à tela e deduplica requisições concorrentes; revalida após mutações e
limpa estado privado ao trocar identidade. Não usa cache persistente, service worker
ou Redis próprio. Assets com hash têm cache longo; HTML/configuração são revalidados.

O cliente interpreta paginação por contrato, sem inventar totais. Erros Problem
Details recebem mensagens públicas e referências de correlação; dados sensíveis e
detalhes internos não chegam à telemetria. 419 não repete escrita automaticamente.
423 solicita reautenticação e 429 respeita Retry-After.

O frontend estático escala por réplicas sem volume persistente. A disponibilidade de
sessão, banco, filas e PDF é responsabilidade do BFF. A topologia econômica de um
nó não oferece alta disponibilidade; escalar o frontend não resolve falhas do backend.
