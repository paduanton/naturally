---
name: naturally-diagnose-review
description: Diagnosticar falhas e revisar entregas do Naturally com reprodução mínima, evidência verificável e critérios aprovados.
---

# Diagnosticar e revisar

Identifique sintoma, revisão e ambiente. Reproduza com comando/teste que falhe no
comportamento investigado. Distinga defeito, mock divergente, ferramenta ausente e BFF
indisponível. Reduza o cenário sem retirar a condição causadora.

Para causas ambíguas, compare hipóteses falsificáveis e altere uma variável por vez.
Use instrumentação mínima e remova depois. Nunca registre cookies, senhas, headers
de autenticação ou URLs com provas de recuperação.

Corrija a causa no escopo autorizado e reexecute a reprodução original. Mantenha teste
de regressão na fronteira correta quando útil. Não transforme erro em sucesso vazio
nem relaxe origem para ocultar falhas.

Confronte diff/evidências com contratos, camadas, UX, cache, segurança e aceite pertinentes.
Distinga fato, inferência e limitação; priorize defeitos concretos. Build/mock não
comprovam integração real ou publicação.

Atualize o checkpoint com resultado e próximo passo. Preserve trabalho concorrente;
revisão não autoriza alterar backend nem publicar.
