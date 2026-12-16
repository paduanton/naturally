# Lacunas e propostas para o BFF

Registro somente documental. Nenhuma proposta autoriza alteração unilateral no backend.

| Prioridade | Evidência no candidato | Consequência / proposta |
|---|---|---|
| P0 | Community `Http/routes.php`; testes Comment/Relation/Rating/Report endpoint | Formalizar OpenAPI para escritas e comentários; manter derivados separados e rastreáveis |
| P1 | `CommunityReportEndpointTest` e validação HTTP de reports | `/reports` atende contato/sugestões; não recebe identificador de conteúdo denunciado. Moderação/denúncia de receita depende de contrato novo, fora da implementação atual |
| P0 | `BrowserBoundary.php`; `BrowserOriginTest::testNonDefaultPortMustMatchExactly` | Origem pública do BFF deve coincidir com navegador; preservar Host/Origin e configurar proxies confiáveis |
| P1 | `docs/identity.md` versus `OAuthController.php` e `BrowserOAuthTest` | Atualizar documentação social que ainda descreve funcionalidades presentes como pendentes |
| P1 | Erros do `OAuthController` retornam JSON | Propor retorno de erro para rota fixa de UI com código seguro; frontend mantém cancelamento/timeout e alternativa na aba |
| P1 | Contrato `/auth/me` sem projeção completa de capacidades | Propor capabilities de métodos/senha, sem inferência de autorização no frontend |
| P1 | Identity `Http/routes.php`, `VerifyEmail`, `BrowserEmailVerificationTest` e GET assinado via Mailpit em 15/12 | O 204 mantém o usuário sem tela. Propor retorno de navegação para `/auth/email-verification`, com caminho fixo na mesma origem, sem assinatura ou dados da conta. Preservar validação de sessão e assinatura no servidor. Até lá, o usuário retorna manualmente e a tela consulta `/auth/me`. |
| P1 | `RecipeResource.php`, testes Directory/DetailGraph | Miniatura e estado pessoal de interação não vêm na listagem; propor projeções apropriadas ou consulta em lote |
| P1 | Recipes cria metadados e coleções em operações separadas | Expor falha parcial na UI; propor criação agregada/transacional e rascunho como evolução separada |
| P2 | `QueuedRecipePdfTest::testExplicitRecoveryIsBoundedToFailedCurrentExport` | Retry é CLI operacional; não apresentar reprocessamento público fictício |
| P2 | `BrowserBoundary` e testes de cache de coleções/rankings | Respeitar no-store no navegador; revisar cache público somente com invalidação explícita |

Para cada lacuna resolvida, registrar revisão do backend, contrato atualizado,
teste comprobatório e nova evidência de integração. Não fechar itens apenas porque
o mock aceita o comportamento desejado.
