# Lacunas e propostas para o BFF

## Conferência de 16/12/2026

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
