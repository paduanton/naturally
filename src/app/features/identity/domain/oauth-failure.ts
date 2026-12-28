const messages = {
  cancelled: 'Você cancelou a autorização. Nenhuma alteração foi feita.',
  invalid: 'A autorização é inválida ou expirou. Inicie o acesso novamente.',
  conflict: 'Não foi possível vincular esta conta. Confira seus métodos de acesso.',
  'reauthentication-required': 'Confirme sua identidade antes de tentar novamente.',
  'rate-limited': 'Muitas tentativas de autorização. Aguarde antes de tentar novamente.',
  unavailable: 'O acesso pelo provedor está indisponível. Tente novamente mais tarde.',
};

/** The browser result is advisory. Never reflect query values or treat them as success. */
export class OAuthFailure extends Error {
  readonly code: keyof typeof messages;
  constructor(value: unknown) {
    const code =
      typeof value === 'string' && Object.hasOwn(messages, value)
        ? (value as keyof typeof messages)
        : 'invalid';
    super(messages[code]);
    this.code = code;
  }

  static fromSearch(search: string): OAuthFailure | null {
    const values = new URLSearchParams(search).getAll('result');
    if (!values.length) return null;
    return new OAuthFailure(values.length === 1 ? values[0] : 'invalid');
  }
}
