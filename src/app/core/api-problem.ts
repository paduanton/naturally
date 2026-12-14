import { HttpErrorResponse } from '@angular/common/http';

const messages: Record<number, string> = {
  0: 'Não foi possível conectar. Verifique sua conexão e tente novamente.',
  400: 'Não foi possível interpretar a solicitação.',
  401: 'Sua sessão terminou. Entre novamente para continuar.',
  403: 'Esta operação não está disponível para você.',
  404: 'O conteúdo solicitado não foi encontrado.',
  409: 'Não foi possível concluir a operação devido a um conflito.',
  413: 'O conteúdo enviado excede o tamanho permitido.',
  415: 'O formato enviado não é aceito.',
  419: 'A proteção da sessão foi renovada. Revise os dados e envie novamente.',
  422: 'Confira os campos informados. No login, verifique suas credenciais.',
  423: 'Confirme sua identidade para continuar.',
  429: 'Muitas tentativas. Aguarde antes de tentar novamente.',
  503: 'O serviço está indisponível no momento. Tente novamente em instantes.',
};
export interface ApiProblem {
  status: number;
  message: string;
  fields: Record<string, string[]>;
  correlationId?: string;
  retryAfterSeconds?: number;
}
export function toApiProblem(error: unknown): ApiProblem {
  const http = error instanceof HttpErrorResponse ? error : undefined;
  const status = http?.status ?? 500;
  const body: unknown = http?.error;
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const fields: Record<string, string[]> = {};
  if (record['errors'] && typeof record['errors'] === 'object') {
    for (const [key, value] of Object.entries(record['errors'])) {
      if (Array.isArray(value) && value.every((item) => typeof item === 'string')) fields[key] = value;
    }
  }
  const id = record['correlation_id'];
  const retry = http?.headers.get('Retry-After');
  let seconds: number | undefined;
  if (retry) {
    const parsed = /^\d+$/.test(retry) ? Number(retry) : Math.ceil((Date.parse(retry) - Date.now()) / 1000);
    if (Number.isFinite(parsed)) seconds = Math.max(0, parsed);
  }
  return {
    status,
    message: messages[status] ?? 'Não foi possível concluir. Tente novamente.',
    fields,
    correlationId: typeof id === 'string' && /^[a-f0-9]{32}$/.test(id) ? id : undefined,
    retryAfterSeconds: seconds,
  };
}
