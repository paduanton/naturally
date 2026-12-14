# Integração e procedência dos contratos

Fonte: candidato local `naturally-server/.cache/modernization-to-aks-20261117/entrega-final/bloco-final/review`.
Manifesto verificável: `contracts/provenance.json`. Os quatro arquivos consultados
são Identity, Recipes, Media e Community Reads. O HEAD registrado no manifesto não
contém todos esses contratos; eles não foram tratados como publicados.

## Matriz de jornadas

Todos os caminhos abaixo usam `/api/v1`. Escritas usam JSON e CSRF; uma sessão
anônima também pode receber cookie/CSRF. `S` indica autenticação obrigatória.

| Jornada | Contrato HTTP | Fronteira e estados |
|---|---|---|
| Sessão | GET `/auth/csrf-cookie`; POST `/auth/login`, `/auth/register`, `/auth/logout`; GET `/auth/me` | Login/cadastro reconsultam `me`; 401 visitante, 503 indisponível, 419 renovar proteção sem replay |
| Sessões e segurança | GET `/auth/sessions`; DELETE `/auth/sessions/{session}`, `/others`; POST `/auth/password/confirm`; POST/PUT `/auth/password` | S; 423 autenticação recente; mudanças podem revogar sessão |
| Recuperação | POST `/auth/password/recovery`, `/reset`; POST `/auth/account/restoration`, `/restore` | Resposta genérica quando prevista; provas em memória, nunca em logs/storage |
| E-mail | POST `/auth/email/verification-notification`; GET `/auth/email/verify/{id}/{hash}`; PUT `/users/me/email` | Link assinado; respeitar invalidação de sessão |
| Social | POST `/auth/social/{provider}/authorization`, `/confirmation`, `/restoration`; GET `/callback` | `google`, `facebook`, `x`; código/tokens tratados pelo servidor |
| Cadastro social | GET/POST/DELETE `/auth/social/registration`; POST `/email`, `/email/verify` | Cadastro pendente vinculado ao navegador; prova de e-mail e conflito de conta |
| Perfil | GET `/users/{username}`, `/users`; PATCH/DELETE `/users/me`; CRUD `/users/me/phones` | Diretório S; perfil público separado da conta privada |
| Vínculos | GET `/users/me/social-accounts`; POST `/{provider}/authorization`; DELETE `/{id}` | S e autenticação recente; último método protegido no BFF |
| Descoberta | GET `/recipes`, `/recipes/categories`, `/recipes/meal-types` | Filtros estritos, vazio 200, `page/per_page/has_more` |
| Receitas | GET/POST `/recipes`; GET/PATCH/DELETE `/recipes/{id}`; PUT `/ingredients`, `/instructions`, `/tags` | S nas escritas; salvamento por etapas não é publicação atômica |
| Comunidade | GET `/users/{account}/{connection}`, `/users/{account}/mutual/{other}/{connection}`, `/recipe-rankings/{ranking}` | Coleções públicas; favoritos em `/users/me/favorites` são privados |
| Interações | Comentários GET/POST e PATCH/DELETE por ID; avaliações GET e PUT/DELETE `/ratings/me`; PUT/DELETE `/likes/me`, `/favorites/me`, `/users/me/following/{target}` | Parte dessas operações é derivada de rotas/testes, sem OpenAPI oficial completo |
| Contato e sugestões | POST `/reports` | Aceita visitante; categorias `bug`, `suggestion`, `idea`, `partnership`, `application_improvement`, `other`; não é denúncia de conteúdo |
| Imagens | GET coleções `/images`; POST/PUT/DELETE por recurso; GET `/media-assets/{asset}` | JSON base64, não multipart; metadados têm `asset_id` |
| PDF | POST `/recipes/{id}/pdf-exports`; GET `/{export}`, `/{export}/file` | Visitante com CSRF pode solicitar; `pending/ready/failed`; sem porcentagem ou retry público |

## Atualizar contratos

1. Identificar revisão do backend e distinguir HEAD, alterações locais e candidato.
2. Copiar somente contratos aprovados para a integração pretendida, registrar SHA-256
   e origem no manifesto. Não alterar snapshots manualmente para ajustar a UI.
3. Executar `npm run contracts:generate` e `npm run contracts:check`.
4. Revisar diferenças de tipos, parsers, mocks e testes. Não aceitar resposta nova
   por cast ou fallback silencioso para dados fictícios.
5. Reexecutar jornadas contra mock e, separadamente, contra BFF real; registrar alvos.

## Evidência complementar no backend

Consultar `runtime/app/Modules/*/Http/routes.php`, validadores HTTP e
`runtime/tests/Integration`. Exemplos centrais: `BrowserOriginTest`,
`BrowserOAuthTest`, `BrowserSocialRegistrationTest`, `RecipeCreationEndpointTest`,
`RecipeIngredientsEndpointTest`, `CommunityReadEndpointsTest`,
`CommunityCommentEndpointTest`, `CommunityRelationEndpointTest`,
`CommunityRatingEndpointTest`, `CommunityReportEndpointTest`, `QueuedRecipePdfTest`.

Uma implementação coberta por testes no candidato não comprova que esses testes
foram executados aqui nem que a versão foi implantada. Lacunas em
`docs/backend-gaps.md` continuam explícitas até decisão do proprietário do BFF.
