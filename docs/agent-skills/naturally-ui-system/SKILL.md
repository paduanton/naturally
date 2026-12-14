---
name: naturally-ui-system
description: Desenvolver componentes e telas do Naturally com Atomic Design, tokens compartilhados, stories reais e validação visual e acessível.
---

# Desenvolver UI coerente

Consulte `docs/design-system.md`, componentes existentes e `src/styles.scss`.
Reutilize contratos visuais antes de abstrair; mantenha componentes específicos na
funcionalidade até surgir reutilização concreta.

Classifique por responsabilidade em atom, molecule, organism, template ou page.
Atomic Design organiza apresentação, não desloca HTTP/regras para shared UI.
Evite wrappers vazios criados só para preencher níveis.

Stories importam componentes reais, os mesmos tokens/fontes/assets e documentam props,
estados e uso. Substitua dependências externas na borda da página com dados sintéticos;
não mantenha HTML alternativo que possa divergir da aplicação.

Valide texto longo, erro persistente, vazio, carregamento, imagem ausente, teclado,
foco, labels/descrições, mobile e movimento reduzido. Inspecione screenshots quando
alterar composição e confirme experiência no browser. Botão desabilitado não autoriza
nem substitui política do servidor.

Execute catálogo e build Storybook. Catálogo completo não comprova cobertura de código
ou acessibilidade integral; registre testes e revisão visual separadamente.
