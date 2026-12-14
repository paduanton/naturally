# Naturally — orientações para contribuição

## Objetivo e fontes de verdade

Naturally é uma comunidade de receitas. Preserve o plano local aprovado em
`PLANO-DESENVOLVIMENTO.md` quando disponível; ele permanece ignorado pelo Git.
Leia `docs/architecture.md`, `docs/api-integration.md` e
`docs/implementation-status.md` antes de alterações abrangentes.

- O backend `../naturally-server` é somente leitura nesta demanda. Propostas de
  mudança pertencem a `docs/backend-gaps.md`; não altere seus arquivos ou contratos.
- `contracts/provenance.json` identifica a origem e o hash de cada snapshot. Um
  candidato local não equivale a contrato publicado. Tipos gerados não são editados.
- Verifique os validadores HTTP, Application, Domain e testes de integração do
  candidato quando o OpenAPI omitir comportamento. Registre a divergência.
- Nunca invente endpoints, campos, permissões ou respostas de sucesso nos mocks.

## Código e interface

- Angular standalone, tipagem estrita e módulos por funcionalidade. Mantenha HTTP
  e parsing em data access; coordenação em application; apresentação na UI.
- Atomic Design organiza os componentes visuais. Stories importam os mesmos
  componentes da aplicação. Compartilhe tokens, fontes e assets; não replique telas.
- Tokens creme/salmão, texto acessível, navegação por teclado e estados de erro,
  carregamento, vazio e indisponibilidade fazem parte da entrega.
- Sessão vem de `/api/v1/auth/me`. Cookies HttpOnly pertencem ao servidor; nunca
  armazene JWT, credenciais ou tokens de provedores no navegador.
- Use URLs relativas `/api/v1`, JSON e CSRF. Não contorne Origin/Host no proxy e não
  repita automaticamente escritas após 419, timeout ou resultado desconhecido.
- O JSON runtime é público. Não coloque secrets, connection strings ou tokens em
  `public`, ConfigMaps, imagens, stories, logs ou fixtures.

## Verificação e evidência

- Testes devem observar comportamento e contratos. A meta aprovada é 90% de linhas,
  statements, funções e branches, globalmente e por arquivo de aplicação elegível,
  incluindo código não exercitado. Não crie exclusões para aprovar artificialmente.
- O catálogo deve abranger 100% dos componentes visuais. Cobertura de stories não
  substitui cobertura de código ou E2E.
- Execute verificações pertinentes e registre comando, revisão, alvo (mock/BFF real)
  e resultado. Falha de infraestrutura não é teste aprovado.
- Evite logs de payloads de autenticação, cookies e URLs com provas de recuperação.
- Antes de encerrar uma pausa, atualize `docs/implementation-status.md` com o próximo
  passo executável e os bloqueios reais; não marque trabalho parcial como concluído.

## Autonomia e commits

Continue entre etapas autorizadas, corrigindo falhas e avançando nas tarefas
independentes. Não use uma dependência de deploy como motivo para parar o frontend.
Preserve trabalho concorrente e limite alterações ao escopo atribuído.

Use Conventional Commits incrementais (`feat`, `fix`, `test`, `docs`, `chore`,
`refactor`, `ci`, `build`). A aprovação de commits, push e publicação segue a
autorização vigente do usuário; a implementação não precisa aguardar um commit.
Não publique imagens, crie recursos Azure ou faça deploy sem autorização aplicável.

## Skills locais

As adaptações revisáveis estão em `docs/agent-skills/`; o caminho `.agents` é somente
leitura no ambiente atual. Carregue apenas a skill pertinente:

- `naturally-contract-work`: fronteiras HTTP, contratos, mock e integração.
- `naturally-behavior-tests`: comportamento, regressão e cobertura.
- `naturally-ui-system`: componentes, Atomic Design, stories e acessibilidade.
- `naturally-diagnose-review`: diagnóstico reproduzível e revisão por requisitos.

Origem, revisão, adaptações e licença estão em `docs/agent-skills/PROVENANCE.md`.
