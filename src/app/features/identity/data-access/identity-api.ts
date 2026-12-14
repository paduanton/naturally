import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import { parseAccount, Registration } from '../domain/account';

@Injectable({ providedIn: 'root' })
export class IdentityApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(RUNTIME_CONFIG).apiBasePath;
  csrf(): Promise<void> {
    return firstValueFrom(this.http.get<void>(`${this.base}/auth/csrf-cookie`));
  }
  async me() {
    return parseAccount(await firstValueFrom(this.http.get<unknown>(`${this.base}/auth/me`)));
  }
  login(login: string, password: string) {
    return this.write('/auth/login', { login, password });
  }
  register(input: Registration) {
    return this.write('/auth/register', input);
  }
  logout() {
    return this.write('/auth/logout', {});
  }
  private async write(path: string, body: unknown): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post<unknown>(this.base + path, body, {
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        }),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 419) {
        // Renew protection; never replay a write whose outcome may be unknown.
        await this.csrf().catch(() => undefined);
      }
      throw error;
    }
  }
}
