# Procedência e adaptações

Consultado em **2026-12-11**: [mattpocock/skills](https://github.com/mattpocock/skills),
revisão `5bcbabacf49c8158152a05ce361e0b5b846dd888`, confirmada pela API GitHub.
Os arquivos abaixo e a licença MIT foram lidos nessa revisão. A licença upstream
está preservada em [LICENSE.upstream](LICENSE.upstream).

| Fonte upstream | Prática aproveitada | Adaptação |
|---|---|---|
| `skills/engineering/tdd/SKILL.md` | Interfaces observáveis, expectativas independentes, ciclos pequenos, prevenção de mock divergente | `naturally-behavior-tests`; plano já autoriza selecionar fronteiras, sem aprovação adicional obrigatória |
| `skills/engineering/codebase-design/SKILL.md` | Interface pequena, complexidade concentrada, dependências substituíveis onde necessário | Contratos/UI; vocabulário Angular preservado, sem abstrações especulativas |
| `skills/engineering/diagnosing-bugs/SKILL.md` | Reprodução rápida, hipóteses verificáveis, causa e limpeza de instrumentação | `naturally-diagnose-review`; rigor proporcional, sem cerimônia fixa para erros evidentes |
| `skills/engineering/grill-with-docs/SKILL.md` | Inspecionado como referência de planejamento/documentação | Não instalado: delega a outras skills e o plano atual já foi aprovado |

As instruções locais foram redigidas para Naturally. Sessão/CSRF, procedência,
Atomic Design, cobertura e limites de publicação vêm do plano e `AGENTS.md`.
Não herdam permissões de ferramentas ou mutações externas do catálogo upstream.

Ficam em `docs/agent-skills/<nome>/SKILL.md`, pois `.agents` é somente leitura neste
ambiente. São referências explícitas do `AGENTS.md`; não são automaticamente
descobertas pelo host. Leia somente a skill pertinente à tarefa.
