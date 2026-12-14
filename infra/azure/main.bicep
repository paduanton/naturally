targetScope = 'resourceGroup'

@description('Short alphanumeric prefix; globally unique resource suffixes are derived from the resource group.')
@minLength(3)
@maxLength(12)
param prefix string = 'naturally'
param location string = resourceGroup().location

@description('Supported AKS version for this region, selected and recorded before deployment.')
param kubernetesVersion string

@description('Entra administrator group object IDs. These are identifiers, not credentials.')
@minLength(1)
param administratorGroupIds array

@description('Restrict the public Kubernetes API to the operator/CI network CIDRs. Use a fixed egress runner for deployment.')
@minLength(1)
param apiAuthorizedCidrs array

@description('One node is economical but does not provide high availability.')
@minValue(1)
param nodeCount int = 1
param nodeVmSize string = 'Standard_D2s_v5'
param tags object = { application: 'naturally', purpose: 'portfolio' }

var suffix = uniqueString(resourceGroup().id)

resource registry 'Microsoft.ContainerRegistry/registries@2025-04-01' = {
  name: '${prefix}${suffix}'
  location: location
  tags: tags
  sku: { name: 'Basic' }
  properties: {
    adminUserEnabled: false
    anonymousPullEnabled: false
    publicNetworkAccess: 'Enabled'
    policies: { quarantinePolicy: { status: 'disabled' } }
  }
}

resource vault 'Microsoft.KeyVault/vaults@2025-05-01' = {
  name: '${prefix}-${suffix}'
  location: location
  tags: tags
  properties: {
    tenantId: tenant().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
    enablePurgeProtection: true
    publicNetworkAccess: 'Disabled'
    accessPolicies: []
  }
}

resource cluster 'Microsoft.ContainerService/managedClusters@2026-03-01' = {
  name: '${prefix}-aks'
  location: location
  tags: tags
  identity: { type: 'SystemAssigned' }
  sku: { name: 'Base', tier: 'Free' }
  properties: {
    dnsPrefix: '${prefix}-${suffix}'
    kubernetesVersion: kubernetesVersion
    enableRBAC: true
    disableLocalAccounts: true
    aadProfile: { managed: true, enableAzureRBAC: true, adminGroupObjectIDs: administratorGroupIds, tenantID: tenant().tenantId }
    apiServerAccessProfile: { authorizedIPRanges: apiAuthorizedCidrs }
    oidcIssuerProfile: { enabled: true }
    securityProfile: { workloadIdentity: { enabled: true } }
    autoUpgradeProfile: { upgradeChannel: 'patch', nodeOSUpgradeChannel: 'NodeImage' }
    agentPoolProfiles: [
      {
        name: 'system'
        count: nodeCount
        vmSize: nodeVmSize
        osType: 'Linux'
        osSKU: 'Ubuntu'
        mode: 'System'
        type: 'VirtualMachineScaleSets'
        osDiskSizeGB: 64
        maxPods: 50
        upgradeSettings: { maxSurge: '1' }
      }
    ]
    networkProfile: {
      networkPlugin: 'azure'
      networkPluginMode: 'overlay'
      networkDataplane: 'cilium'
      networkPolicy: 'cilium'
      podCidr: '10.244.0.0/16'
      serviceCidr: '10.0.0.0/16'
      dnsServiceIP: '10.0.0.10'
      loadBalancerSku: 'standard'
      outboundType: 'loadBalancer'
    }
    ingressProfile: {
      gatewayAPI: { installation: 'Standard' }
      webAppRouting: { gatewayAPIImplementations: { appRoutingIstio: { mode: 'Enabled' } } }
    }
  }
}

resource registryPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(registry.id, cluster.id, 'AcrPull')
  scope: registry
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
    principalId: cluster.properties.identityProfile.kubeletidentity.objectId
    principalType: 'ServicePrincipal'
  }
}

output clusterName string = cluster.name
output registryName string = registry.name
output registryLoginServer string = registry.properties.loginServer
output vaultName string = vault.name
output oidcIssuer string = cluster.properties.oidcIssuerProfile.issuerURL
