import { inject, InjectionToken } from '@angular/core';

export interface RuntimeConfig {
  readonly apiBasePath: '/api/v1';
  readonly version: string;
  readonly emailVerificationIntent?: boolean;
  readonly recipesOnly?: boolean;
  readonly socialProviders: readonly ('google' | 'facebook' | 'x')[];
}
export const RUNTIME_CONFIG = new InjectionToken<RuntimeConfig>('RuntimeConfig');

// A deployment profile, never an authorization decision. Stories can omit runtime config.
export const RECIPES_ONLY = new InjectionToken<boolean>('Recipes without media and community', {
  providedIn: 'root',
  factory: () => inject(RUNTIME_CONFIG, { optional: true })?.recipesOnly === true,
});

export function parseRuntimeConfig(value: unknown): RuntimeConfig {
  if (!value || typeof value !== 'object') throw new Error('Configuração inválida.');
  const record = value as Record<string, unknown>;
  if (
    Object.keys(record).some(
      (key) =>
        !['apiBasePath', 'version', 'socialProviders', 'emailVerificationIntent', 'recipesOnly'].includes(
          key,
        ),
    ) ||
    ('emailVerificationIntent' in record && typeof record['emailVerificationIntent'] !== 'boolean') ||
    ('recipesOnly' in record && typeof record['recipesOnly'] !== 'boolean') ||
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
    ...(typeof record['recipesOnly'] === 'boolean' ? { recipesOnly: record['recipesOnly'] } : {}),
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
