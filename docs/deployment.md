# Publicação em AKS e promoção por digest

Os arquivos desta entrega preparam a publicação. Nenhum recurso Azure, certificado,
registro de imagem ou deploy foi criado pela implementação do frontend.

## Topologia e consumo

O container estático não usa banco, Redis ou volume persistente. Recursos iniciais
estimados por pod são 25 mCPU e 32 MiB reservados, com limites de 250 mCPU e
128 MiB. Ajuste os valores após medir a carga.
Uma réplica basta para demonstração, mas não oferece continuidade durante falha de nó.
O cluster AKS, Gateway, balanceador e serviços do backend consomem muito mais que o
frontend. Um cluster compartilhado com namespaces/RBAC/limites pode atender outros
projetos; o perfil econômico não deve ser descrito como alta disponibilidade.

`infra/azure/main.bicep` prepara AKS Standard/Free, ACR Basic, identidade gerenciada,
OIDC/Workload Identity, rede com políticas e Key Vault sem acesso público. O vault
não é utilizado pelo frontend; conectividade privada e identidade do backend/vault
são dependências externas e precisam ser concluídas antes de usar seus secrets.
Não existem credenciais em parâmetros ou outputs.

KubernetesVersion, grupos administradores e CIDRs da API devem ser fornecidos para
a região/assinatura de destino. Não há valor fictício que autorize cluster público
sem restrição. A configuração de um nó é demonstrativa; confirmar quota, SKU, custo
de egress, disco, load balancer e Gateway antes de aprovar o provisionamento.

## Gateway e TLS

O chart usa Gateway API v1, sem novas dependências de Ingress-Nginx. A implementação
AKS adotada é `approuting-istio`, com Gateway API gerenciada. Confirmar suporte na
região e a versão CLI/AKS antes de aplicar. Consulte a documentação de
[AKS Application Routing Gateway API](https://learn.microsoft.com/en-us/azure/aks/app-routing-gateway-api).

`infra/gateway/gateway.example.yaml` é um exemplo deliberadamente não implantável
sem substituir domínio e certificado. O Secret TLS é gerenciado externamente,
preferencialmente pela integração suportada com Key Vault/certificados; não copiar
chave privada para o repositório. HTTP redireciona para HTTPS. HSTS é aplicado nas
rotas HTTPS, sem incluir automaticamente subdomínios não controlados.

O chart roteia `/api/v1` ao serviço BFF e `/` ao frontend. Nenhuma regra altera Host
ou Origin. A URL pública do BFF deve ser a origem HTTPS do navegador, e a confiança
nos proxies encaminhadores deve ser configurada no backend. O administrador do
namespace backend aplica o ReferenceGrant de exemplo e a política de ingresso
correspondente; o frontend não ganha direito de mutar aquele namespace.

O NetworkPolicy do frontend só admite o Gateway esperado e não permite egress.
Nenhum pod estático precisa consultar Azure, DNS externo ou banco. O navegador faz
as chamadas HTTP através da origem pública. Ajustar seletores apenas para os labels
efetivos do Gateway; não desabilitar políticas para ocultar uma configuração errada.

## Preparação e validação sem publicação

```powershell
bicep build infra/azure/main.bicep
bicep build infra/azure/deployment-identity.bicep
helm lint infra/helm/naturally --set-string image.digest=sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
helm template naturally infra/helm/naturally --set-string image.digest=sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa --set gateway.enabled=true
docker build --tag naturally:test .
node infra/tests/container-smoke.mjs naturally:test
```

O digest sintético acima serve somente a lint/render local. A validação do chart
rejeita digest vazio; implantação usa exclusivamente digest real validado. Compilar
Bicep e renderizar Helm não comprovam quotas, RBAC, disponibilidade regional ou
funcionamento do cluster.

## CI e identidade de publicação

`quality.yml` executa gates e publica somente artefatos de evidência/Storybook no
GitHub. `publish-image.yml` é manual, depende dos gates e requer o environment
`image-publication`; usa OIDC para ACR e produz imagem/SBOM/proveniência por digest.
`deploy.yml` é manual e promove esse digest para staging/production sem rebuild.

Configurar environments com revisores e restrição de branch. Criar a federação por
`infra/azure/deployment-identity.bicep` para cada environment. Conceder somente
AcrPush à identidade de publicação; à identidade de implantação, acesso de usuário
ao cluster e RBAC limitado ao namespace frontend. Não usar Contributor na assinatura
nem credencial administrativa AKS. O runner de deploy tem egress fixo autorizado
na API do cluster, Azure CLI, kubectl e kubelogin instalados.

Variáveis públicas por environment: AZURE_CLIENT_ID, AZURE_TENANT_ID,
AZURE_SUBSCRIPTION_ID, ACR_NAME, ACR_LOGIN_SERVER, AKS_RESOURCE_GROUP,
AKS_CLUSTER_NAME, KUBERNETES_NAMESPACE, PUBLIC_HOST, BFF_NAMESPACE, BFF_SERVICE.
Nenhuma representa secret. Restringir quem altera esses destinos. Os provedores
sociais começam desabilitados até confirmação de configuração e testes reais.

## Aceite, observabilidade e rollback

Antes da promoção, registre em homologação as evidências por digest.

- Confira contratos e revisão implantada, estados Accepted e Programmed do Gateway,
  DNS, TLS, cabeçalhos, cache e acesso direto às rotas da SPA.
- Valide Secure, HttpOnly e SameSite do cookie de sessão, CSRF e origem, callbacks
  e popups. Confira 401 em `/auth/me` como visitante, recarga, logout e escrita autorizada.
- Teste os limites de requisições, a recuperação de erros e a fila de PDF com worker real.

Nginx registra método, path sem query, status, bytes e tempo; não registra cookies,
Authorization, referrer ou bodies. Integrar logs/métricas ao destino aprovado com
retenção limitada e alertas de erros 5xx e latência. O BFF conserva seu correlation_id.
Probes do frontend comprovam processo e configuração presente, não saúde do BFF.

Helm usa rollout e rollback-on-failure. Após falha de smoke, inspecionar causa e
reverter ao digest/revisão anterior aprovada (`helm history`, depois `helm rollback`
com revisão explícita). Reverter imagem e configuração juntas quando incompatíveis.
Não editar o tag remoto nem reconstruir uma versão antiga para simular rollback.
