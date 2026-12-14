---
name: naturally-contract-work
description: Integrar ou corrigir chamadas do frontend Naturally ao BFF, verificando DTOs, parsers, mocks e HTTP contra fontes rastreáveis.
---

# Trabalhar com contratos

Leia `contracts/provenance.json`, `docs/api-integration.md` e a lacuna pertinente em
`docs/backend-gaps.md`. Distinga HEAD, candidato e ambiente publicado. Não edite
snapshots para acomodar o cliente.

Registre método, rota, origem, sessão/CSRF, payload, resposta, paginação e erros do
fluxo afetado. Sem OpenAPI, consulte validadores HTTP, Application/Domain e testes
do backend somente para leitura; documente complementos e propostas separadamente.

Mantenha HTTP/parsing em data access, coordenação em application e estado visual na
apresentação. Interfaces pequenas devem esconder parsing/transporte, sem repositórios
genéricos para um único cliente. Autorização permanece no servidor.

Teste jornadas e falhas com fixtures do contrato. Mock rejeita payload inválido e
preserva escrita seguida de leitura. Use `/api/v1`, mude o destino do proxy e preserve
Origin/Host. 419 renova CSRF sem replay; `/auth/me` confirma identidade.

Registre revisão/hash, alvo e resultado. Mock não comprova sessão, OAuth, worker PDF
ou configuração de produção reais.
