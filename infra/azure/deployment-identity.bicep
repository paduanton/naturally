targetScope = 'resourceGroup'
@description('Repository owner/name; federation is restricted to a protected GitHub environment.')
param githubRepository string
@allowed(['image-publication', 'staging', 'production'])
param githubEnvironment string
param location string = resourceGroup().location
param identityName string = 'naturally-${githubEnvironment}'

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2024-11-30' = {
  name: identityName
  location: location
}
resource federation 'Microsoft.ManagedIdentity/userAssignedIdentities/federatedIdentityCredentials@2024-11-30' = {
  parent: identity
  name: 'github-environment'
  properties: {
    issuer: 'https://token.actions.githubusercontent.com'
    subject: 'repo:${githubRepository}:environment:${githubEnvironment}'
    audiences: ['api://AzureADTokenExchange']
  }
}
output clientId string = identity.properties.clientId
output principalId string = identity.properties.principalId
// Assign only AcrPush for image-publication; AKS cluster-user + namespace RBAC for deploy.
// Role assignments are intentionally separate from identity creation, not subscription Contributor.
