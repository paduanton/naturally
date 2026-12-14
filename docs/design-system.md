# Identidade e design system

Naturally combina uma referência editorial de culinária com controles simples. A
marca não pressupõe dieta vegana, emagrecimento ou aconselhamento nutricional.

## Marca autoral

`public/brand/symbol.svg` combina a letra n com a curva de uma tigela. As versões
`logo-horizontal.svg`, `logo-monochrome.svg` e `logo-inverted.svg` usam traços vetoriais
próprios, sem depender de fonte instalada. O símbolo funciona como favicon/avatar.

Use pelo menos 24 px de altura para o símbolo e 180 px de largura para o conjunto.
Reserve espaço livre equivalente a 1/4 da altura do símbolo. Use versão invertida
somente em fundo escuro uniforme; mantenha versões monocromáticas para uma única
tinta. Não distorça, adicione sombras, altere os traços ou sobreponha a fotografias
com pouco contraste. A marca não substitui o nome acessível do link de início.

## Tokens e tipografia

A fonte dos tokens é `src/styles.scss`, compartilhada pela aplicação e Storybook.
Creme `#FFF8F2`, superfície branca, salmão `#EBA08C`, ação `#A84935`, texto `#2F2926`
e secundário `#6B605A` formam a paleta inicial. Não escrever valores paralelos em
componentes quando houver token semântico. Estados devem ser legíveis sem depender
apenas de cor. Foco visível deve contrastar com superfície e controle.

Manrope atende controles/leitura curta e Lora os títulos editoriais. Os arquivos
devem ser locais, com suas licenças; fallback `system-ui`/Georgia evita bloqueio de
conteúdo enquanto uma fonte carrega. Fotos do produto devem vir dos recursos reais
ou de fixtures licenciadas, nunca de URLs aleatórias em produção.

## Componentes e catálogo

Uma entrada canônica por componente real, classificada por domínio e nível Atomic.
Documentar inputs/outputs, propósito, exemplo mínimo, variações, estados pertinentes,
tokens, teclado, foco, responsividade e limitações. Páginas usam adaptadores sintéticos
nas stories; componentes de UI não passam a depender da API para demonstrar estados.

Checklist: teclado e leitor de tela, erro persistente próximo ao campo, texto longo,
imagem ausente, 320 px de viewport, zoom de 200%, movimento reduzido e contraste de cada
estado. A ausência de erro automatizado não comprova acessibilidade completa.

O gate exige catálogo de 100% dos visuais; o resultado efetivo está no checkpoint.
A meta de código permanece 90% por arquivo e
global; esses números não são intercambiáveis. Baselines visuais precisam de revisão
humana e nunca são atualizadas automaticamente para fazer o CI passar.

As três fotos em `postman/mocks/naturally/photos` foram geradas para as receitas
sintéticas do ambiente local. O mock entrega as imagens como assets PNG da API.
O Storybook compartilha esses arquivos pelo caminho local `/fixtures`. A imagem
de produção contém apenas a aplicação e seus recursos públicos.

`npm run catalog:check` verifica os metadados e imports das stories contra as
classes Angular. Depois de `npm run build-storybook`, `npm run test:stories`
abre cada exemplo compilado no Chromium. A suíte `npm run test:e2e` também avalia
fluxos públicos com axe, teclado e movimento reduzido em 390 e 1440 px.

Para regressão visual, `npm run test:visual` compara as páginas públicas de login
e descoberta com as referências de `tests/visual/baselines/win32`. O job usa
Chromium no Windows para manter a rasterização das fontes consistente. O teste
espera o carregamento das fontes e de cada fotografia, inclusive fora da área
visível. A tolerância é de 0,1% dos pixels. Revise diferenças localmente em
`test-results/visual` antes de substituir qualquer referência. O CI nunca aceita
novas imagens automaticamente. Uma mudança intencional exige revisar a página
inteira nos dois tamanhos e incluir as imagens correspondentes no mesmo lote.
