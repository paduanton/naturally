import { InjectionToken } from '@angular/core';

export interface RuntimeConfig {
  readonly apiBasePath: '/api/v1';
  readonly version: string;
  readonly emailVerificationIntent?: boolean;
  readonly socialProviders: readonly ('google' | 'facebook' | 'x')[];
}
export const RUNTIME_CONFIG = new InjectionToken<RuntimeConfig>('RuntimeConfig');

export function parseRuntimeConfig(value: unknown): RuntimeConfig {
  if (!value || typeof value !== 'object') throw new Error('Configuração inválida.');
  const record = value as Record<string, unknown>;
  if (
    Object.keys(record).some(
      (key) => !['apiBasePath', 'version', 'socialProviders', 'emailVerificationIntent'].includes(key),
    ) ||
    ('emailVerificationIntent' in record && typeof record['emailVerificationIntent'] !== 'boolean') ||
    record['apiBasePath'] !== '/api/v1' ||
    typeof record['version'] !== 'string' ||
    !record['version'].trim() ||
    !Array.isArray(record['socialProviders']) ||
    record['socialProviders'].some(
      (provider: unknown) => typeof provider !== 'string' || !['google', 'facebook', 'x'].includes(provider),
    ) ||
    new Set(record['socialProviders']).size !== record['socialProviders'].length
  )
    throw new Error('Configuração inválida.');
  return Object.freeze({
    apiBasePath: '/api/v1',
    version: record['version'],
    ...(typeof record['emailVerificationIntent'] === 'boolean'
      ? { emailVerificationIntent: record['emailVerificationIntent'] }
      : {}),
    socialProviders: Object.freeze([...record['socialProviders']]),
  });
}

export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  const response = await fetch('/runtime-config.json', { cache: 'no-store', credentials: 'same-origin' });
  if (!response.ok) throw new Error('Configuração indisponível.');
  return parseRuntimeConfig(await response.json());
}
