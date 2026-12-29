# Etapas 8.1–8.4 · revisão local da interface

29/12/2026, America/Sao_Paulo. Árvore local de `master` sobre `f04d58c`,
Node 26.15.0, Windows, mock HTTP local. As referências da API permanecem
em [proveniência](../contracts/provenance.json) e
[Identity versionada](../contracts/identity-versioned.json).
O [estado da implementação](implementation-status.md) registra o resultado por alvo.
As 110 jornadas contra o mock passaram, com 80/80 chamadas diretas por navegador.
As 21 referências foram comparadas em nova execução sem atualizar os arquivos.

## 8.1 · Fluxos e responsividade

- Na descoberta, busca e filtros passam a ter uma região própria. Em telas
  estreitas, o botão de filtros indica o estado expandido. O histórico retoma
  a busca após visitar uma receita. A página distingue lista vazia, falha
  recuperável e carregamento da próxima página.
- A navegação identifica a página atual. O cabeçalho acomoda as ações de
  visitantes e contas em telas pequenas. O rodapé aguarda o conteúdo da rota.
- A galeria reserva espaço no detalhe. O editor reorganiza os campos e ações
  por largura disponível. Formulários de identidade compartilham o foco após
  erro de validação. Os controles usam estilos comuns e indicação de foco.
- A inspeção local do pacote compilado percorreu 19 URLs em 320, 390, 768
  e 1440 px. A largura do documento coube na janela nas 76 combinações.
  A URL de edição com ID ausente exercita a recuperação de erro. A captura
  do editor em branco corresponde à criação.

## 8.2 · Reuso e regressão

A grade de receitas é um organismo da funcionalidade. Preserva os componentes
dos itens ao carregar outra página. O título oferece um único destino de
teclado para a receita, inclusive enquanto a foto está fora da janela.
O teste de acessibilidade encontrou uma divergência entre o rótulo do link
original e o texto de espera da miniatura. O link do autor continua próprio.

O [design system](design-system.md) descreve os quatro estados novos, a
verificação de interação e a revisão das 21 imagens. Para reproduzir, use
`npm run catalog:check`, `npm run build-storybook`, `npm run test:stories`
e `npm run test:visual` com o Chromium local no Windows. A primeira geração
de referências requer uma segunda execução sem atualizar imagens.

## 8.3 · Orçamento e medição de laboratório

Execute `npm run build` e `npm run test:browser-build`. O servidor temporário
escuta em loopback, injeta as regras de cabeçalho do Nginx e serve o mock em
mesma origem. O processo grava apenas métricas agregadas por rota em
`test-results/performance/browser.json`. O CI verifica a aplicação das fontes
e da folha global, bloqueios CSP, erros de página, tentativas de saída da
origem, repetição de consultas iniciais e o teto de 150 KiB de JS e CSS por
rota após gzip. O Angular avisa em 350 kB iniciais e falha em 400 kB. Para
estilos por componente os limites são 6 e 10 kB. O pacote inicial desta
execução tem 319,90 kB, com 86,86 kB de transferência estimada pelo builder.

| Tela | Largura px | JS + CSS gzip em bytes | Leituras da API | FCP ms | LCP ms | Soma dos deslocamentos |
|---|---:|---:|---:|---:|---:|---:|
| Login | 390 | 122701 | 1 | 444 | 564 | 0,0002 |
| Descoberta | 390 | 124703 | 6 | 188 | 452 | 0 |
| Detalhe | 390 | 131276 | 6 | 156 | 308 | 0,0003 |
| Login | 1440 | 122701 | 1 | 432 | 568 | 0,0003 |
| Descoberta | 1440 | 124703 | 10 | 184 | 516 | 0,0001 |
| Detalhe | 1440 | 131276 | 6 | 256 | 516 | 0,0002 |

A coluna de tamanho considera arquivos únicos efetivamente carregados,
inclusive os módulos sob demanda. Houve zero leituras iniciais duplicadas.
A descoberta requisita as fotos conforme entram na área visível. A soma dos
deslocamentos sem interação recente no detalhe caiu de 0,1891 para 0,0003
em 390 px e de 0,1232 para 0,0002 em 1440 px após reservar a galeria e
corrigir a entrada do rodapé.

Uma amostra por tela e largura em Chromium, sem limitação artificial de rede
ou CPU. O observador de eventos registrou 24 e 32 ms ao ampliar a leitura.
Os tempos variam com a máquina e não bloqueiam o CI. A soma simples de
deslocamentos e uma interação isolada não certificam CLS e INP em campo.
Lighthouse não estava instalado localmente. Repetir com o ambiente estável,
medir em dispositivos reais e registrar a distribuição em uso antes de
estabelecer metas de campo.

## 8.4 · Segurança e acessibilidade

- O teste do build detectou o conflito entre o CSS crítico e a política de
  scripts. A [correção](security.md) mantém o bloqueio de atributos de script.
  O teste do container confere também que caminho e consulta de uma requisição
  sintética não aparecem no log de acesso. Para reproduzir com imagem já
  disponível, execute `node infra/tests/container-smoke.mjs naturally:test --local-bundle`.
  O pacote e as configurações são montados em modo de leitura. Validar novamente
  a imagem empacotada e o gateway efetivo antes da promoção.
- O Playwright cobre doze rotas públicas e seis privadas nas quatro larguras,
  verifica rolagem horizontal e animação de entrada com movimento reduzido e
  executa regras axe marcadas WCAG 2 A/AA, 2.1 A/AA e 2.2 AA. A jornada de
  teclado cobre navegação direta ao conteúdo, erro de formulário, filtros,
  preparo e retorno à lista. Os testes de sessão incluem logout e isolamento.
- Para o aceite manual, usar NVDA com Firefox e VoiceOver com Safari. Confirmar
  anúncio do título após navegação, erro associado ao campo, quantidade de
  resultados após filtrar, progresso do preparo e retorno de foco. Repetir
  com zoom de 200% e 400% e confirmar que o foco permanece visível.
- Gitleaks 8.30.1 com `--redact=100` sobre cópia dos 287 arquivos listados por
  `git ls-files --cached --others --exclude-standard` passou sem achados.
  A varredura de histórico com `gitleaks git --log-opts=HEAD --redact=100`
  retornou código 1 nos 100 commits até `f04d58c`, com um achado. Regra
  `jwt`, revisão `b750511`, arquivo legado já removido. O responsável ainda
  precisa confirmar a origem e revogar se aplicável conforme [segurança](security.md).
- A suíte automatizada não comprova conformidade integral de acessibilidade.
  Nenhum provedor externo ou BFF real foi acionado nesta rodada.
