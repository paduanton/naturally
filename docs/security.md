# Segurança e limites de validação

## Fronteiras

- Browser recebe somente sessão de servidor e tokenCSRF legível; o cookie de sessão
  é HttpOnly. JWT do legado, refresh token próprio e secrets de provedores não têm
  lugar no cliente. Tokens/provas de recuperação não vão a logs ou storage.
- Configuração runtime é pública e contém uma lista fechada de campos. Feature
  flags não concedem autorização e não configuram OAuth no servidor.
- Falhas Problem Details são sanitizadas na apresentação. A referência de correlação
  é útil para suporte; não imprimir a requisição original.
- Imagens e PDFs vêm de endpoints do BFF. Limites e propriedade são aplicados no
  servidor; validações do navegador apenas ajudam a experiência.
- O popup só notifica conclusão. Validar origem/source, não confiar em mensagens
  como sessão e oferecer fluxo na própria aba.

## Auditoria de dados e dependências

Em 14/12/2026 o Gitleaks, com saída censurada, identificou um JWT no histórico
em `b750511`, linha 32 de `src/app/core/services/authentication/authentication.service.ts`.
O arquivo foi removido da aplicação. A varredura separada dos arquivos atuais
rastreados e novos, sem os ignorados, não encontrou ocorrências. O proprietário
deve confirmar a origem e, se operacional, revogar a credencial e avaliar o impacto
antes da publicação. A validade não foi testada contra serviços. O histórico
permanece intacto, sem supressão do alerta. Uma varredura de todo o histórico
continuará apontando o achado até a resolução documentada.

`npm audit` cobre dependências JavaScript; o CI verifica também ferramenta OpenAPI,
histórico Git com Gitleaks e manifests/imagem com Trivy. Resultados dependem do banco
de avisos consultado e da revisão executada. Não ignorar warnings ou criar exceção
ampla para obter verde. Exceções necessárias documentam risco, alcance, responsável,
prazo e mitigação concreta.

Valores claramente sintéticos em testes (`example.test`, senha aleatória por teste)
não são credenciais operacionais. Um token hardcoded em exemplo legado pode não ser
válido, mas deve sair da aplicação e dos logs. Se uma credencial real estiver no
histórico, remover do HEAD é insuficiente: revogar/rotacionar com o proprietário,
avaliar exposição e só reescrever histórico mediante autorização específica.

`git diff`, relatórios de scanners e traces podem conter dados sensíveis. Guardar
somente evidência sanitizada; restringir retenção de artefatos. E2E deve usar contas
descartáveis e ambiente isolado, sem exportar dados de produção para fixtures.

## Container e origem

Imagem multiestágio com bases por digest, UID 101, sistema de arquivos somente leitura,
capabilities removidas, tmpfs limitado e sem ServiceAccount token. O container
estático não recebe secrets. O Gateway resolve a API na mesma origem; o servidor
estático retorna 503 em JSON para a API se for acessado sem roteamento apropriado.

CSP permite scripts somente da origem; estilos inline são necessários aos estilos
Angular e não autorizam scripts inline. COOP usa same-origin-allow-popups para a
jornada social; COEP não é imposto sem requisito/teste compatível. TLS/HSTS são
responsabilidade da origem pública e devem ser comprovados em staging.

## Compatibilidade entre build e CSP

A extração de CSS crítico do Angular gerava um atributo de evento inline no HTML.
Com a política de produção, a folha global permanecia restrita à impressão.
Mantenha `inlineCritical: false` e a minificação. O navegador deve aplicar o CSS
externo sem handlers inline. A aplicação usa links externos para vídeos e
dispensa frames. `script-src-attr` e `frame-src` ficam em `'none'`.

Após `npm run build`, execute `npm run test:browser-build` para conferir o
pacote com os cabeçalhos locais e o mock. O teste de container confere o
Nginx separadamente. O log de acesso do Nginx registra apenas método, status,
bytes e duração. Verifique separadamente os logs de erro, gateway e BFF antes
de publicar, inclusive ao seguir links de conta e de recuperação.

## Limitações ainda externas

Segurança da implementação BFF, configuração de providers, certificado, RBAC real,
controles do tenant e operação do cluster não são comprovados por mocks ou por build
local. Não afirmar que essas fronteiras estão validadas até executar e registrar
os cenários no ambiente correspondente.
