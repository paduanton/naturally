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

### Recuperação de falhas

O aviso usa uma coluna e reserva 1 rem entre texto, referência e ação para
manter o contorno de foco visível. Em login e cadastro, a indisponibilidade
da sessão substitui os formulários por uma consulta explícita. Após criação
confirmada, comunique que o cadastro foi salvo e preserve o destino interno.

As páginas usam o aviso compartilhado junto à ação que pode recuperar os
dados. Preserve os cartões carregados quando falhar a próxima página e
identifique o filtro a recarregar pelo nome. Os controles de relações
expõem a seleção com `aria-pressed`. O editor aguarda os dados antes de
oferecer campos de edição. A exportação com falha permite consultar o
estado do mesmo pedido, sem oferecer reprocessamento.

| Story | Comportamento a conferir |
|---|---|
| `Recipes/Pages/Directory/PartialFilters` | Recarregar categorias pelo teclado mantém o cartão visível. |
| `Community/Pages/People/Unavailable` | O aviso mantém o campo de busca e oferece nova leitura. |
| `Recipes/Pages/Editor/ReadFailure` | Falha de leitura sem formulário vazio nem ação de salvar. |
| `Recipes/Pages/Editor/UncertainCreation` | Preencha a receita e salve para simular a perda da resposta. O aviso persiste acima do formulário com um link para conferir publicações em outra aba. A ação de liberar nova tentativa conserva o conteúdo e não envia o formulário. |
| `Media/Organisms/PdfExport/Failed` | O aviso convive com o botão de consulta, sem download ou nova criação. |

### Convenções do catálogo

Uma entrada canônica por componente real, classificada por domínio e nível Atomic.
Documentar inputs/outputs, propósito, exemplo mínimo, variações, estados pertinentes,
tokens, teclado, foco, responsividade e limitações. Páginas usam adaptadores sintéticos
nas stories; componentes de UI não passam a depender da API para demonstrar estados.

### Padrões de interação

- Em telas privadas, indisponibilidade oferece **Consultar sessão**. Sessão
  expirada oferece **Retomar acesso**. Ambos os casos ocultam os dados da conta.
- Em **Segurança da conta**, a última atividade usa dia/mês/ano e relógio de
  24 horas no fuso do navegador. Na tela estreita, o número da página aparece
  acima dos controles de navegação, que compartilham a mesma linha.
- Na story `Identity/Organisms/SocialButtons/BlockedPopup`, a ação
  **Continuar nesta aba** fica junto ao botão que iniciou o fluxo. Confirmação
  de identidade e vínculo de provedor podem coexistir na tela de segurança.
  Uma falha em um desses blocos não deve ativar a continuação no outro.

| Entrada no Storybook | Uso e comportamento |
|---|---|
| `Shared/Molecules/Outcome` | Informe `title` e `description`. Use `kind="mail"` para solicitação aceita, `success` para resultado confirmado e `info` para orientação. Deixe as ações fora da região de status. Erros que pedem correção continuam em `Notice` ou junto ao campo. |
| `Identity/Pages/EmailVerification` | Confira visitante, pendência, confirmação e indisponibilidade. O endereço pertence apenas à sessão ativa. O reenvio fica indisponível durante a requisição e o intervalo de espera devolvido pelo BFF. |
| `Identity/Pages/SocialCompletion` | `MissingEmail` abre a solicitação de confirmação e mantém a criação da conta para a etapa seguinte. `VerifiedEmail` mostra nome, usuário e endereço confirmado. Mantenha a ação de consultar a confirmação disponível caso o link tenha sido aberto em outra aba. |
| `Recipes/Organisms/Preparation` | O detalhe e a prévia usam o mesmo componente com `recipe`. Espaço ou toque marca cada item. A leitura ampliada muda o layout. O progresso local é descartado ao trocar a receita. |
| `Media/Organisms/ImageGallery` | Confira galeria vazia, capa e edição. Descreva a imagem pelo conteúdo. A prévia local dura até cancelar, salvar ou sair. Escape fecha a ampliação e a remoção requer confirmação explícita. |

O editor anuncia a posição ao mover um ingrediente ou passo pelo teclado. A prévia
usa um diálogo e não grava dados. Na descoberta, cada filtro ativo pode ser removido
sem limpar os demais. Em coleções, preserve a ordem dos cards mesmo quando a leitura
dos detalhes termina fora de ordem. Comentários e avaliações têm paginação e falhas
independentes.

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

## Listas, formulários e navegação

O organismo `Recipes/Organisms/RecipeGrid` recebe receitas, indicador de busca
e, opcionalmente, posições do ranking. Descoberta e coleções escolhem filtros,
paginação e mensagens de erro ou vazio. Use `InitialLoad` para reservar espaço
antes do primeiro resultado e `NextPage` para manter os cards durante a
paginação. `Results` e `Ranking` mostram as duas apresentações. O leitor de
tela recebe um único anúncio de estado. Os esqueletos são decorativos.

O link do título cobre a foto e o card, inclusive antes de a imagem carregar.
O link do autor segue independente e o teclado percorre um destino de cada vez.
Em formulários de identidade, o primeiro campo inválido recebe foco na ordem
visual. Cada controle deve ter um ID estável e referenciar sua mensagem de erro.
Para campos compartilhados, inclua o prefixo da instância.

## Verificação do catálogo e das telas

O exemplo `Recipes/Pages/Detail/RecipesOnly` apresenta o detalhe com o
mesmo componente e a mesma receita de referência no perfil sem mídia e
interações. A verificação de catálogo abre essa página e exige ingredientes
visíveis sem montar galeria, PDF ou painel de comunidade. O editor é
compartilhado pelos perfis, inclusive salvamento por etapas e prévia.
O campo de vídeo anuncia o erro de destino junto ao controle antes do envio.

`npm run catalog:check` verifica os metadados e imports das stories contra as
classes Angular. Depois de `npm run build-storybook`, `npm run test:stories`
abre cada exemplo compilado no Chromium. Verifica também o foco de AccountForm,
as marcações e a leitura ampliada de Preparation, o ranking e a paginação de
RecipeGrid. A ausência de um exemplo com verificação específica falha no CI.
A suíte `npm run test:e2e` avalia telas públicas e privadas com axe e movimento
reduzido em 320, 390, 768 e 1440 px. Há jornadas próprias de teclado.
Execute também `npm run test:browsers` para repetir o subconjunto de acessibilidade,
receitas e verificação em Firefox e WebKit com mock.

Para regressão visual, `npm run test:visual` compara login, cadastro, conta,
descoberta, busca vazia, detalhe e editor em 390, 768 e 1440 px com as
referências de `tests/visual/baselines/win32`. O job usa
Chromium no Windows para manter a rasterização das fontes consistente. O teste
espera o carregamento das fontes e de cada fotografia, inclusive fora da área
visível. A tolerância é de 0,1% dos pixels. Revise diferenças localmente em
`test-results/visual` antes de substituir qualquer referência. O CI nunca aceita
novas imagens automaticamente. Uma mudança intencional exige revisar a página
inteira nos três tamanhos e incluir as imagens correspondentes no mesmo lote.
