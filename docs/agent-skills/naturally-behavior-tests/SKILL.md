---
name: naturally-behavior-tests
description: Criar testes de comportamento do Naturally, investigar cobertura insuficiente e proteger regressões sem acoplar testes à implementação.
---

# Testar comportamento

Escolha a interface observável: parser, cliente HTTP, estado público da jornada, DOM
acessível ou navegador. Os critérios aprovados autorizam essa escolha; não solicite
aprovação repetida para testes ordinários.

Comece pelo menor cenário que falha pelo motivo esperado. Faça passar, revise e
acrescente o próximo caso relevante. Priorize recuperação, isolamento e invariantes.
Não recalcule a implementação na expectativa nem teste métodos privados.

Mocks substituem fronteiras externas e seguem contratos reais. Use dados sintéticos,
estado isolado, relógio controlado para polling/timeout e limpeza. Não flexibilize
payload, CSRF ou paginação para facilitar o teste.

Execute o recorte alterado e o gate aplicável. Cobertura inclui aplicação não exercitada
e exige 90% em linhas, statements, funções e branches, global e por arquivo elegível.
Teste caminhos descobertos pelo relatório com expectativas capazes de revelar defeitos.
Não exclua código nem crie ramos artificiais para aumentar o número. Stories e E2E
são evidências complementares.

Registre alvo/comando/resultado no checkpoint. Falha de ferramenta deve ser corrigida
ou documentada, nunca convertida em aprovação.
