import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import { IdentityApi } from './identity-api';
import {
  OAuthPurpose,
  PasswordChange,
  PhoneInput,
  PhonePatch,
  ProfilePatch,
  Provider,
  ResetInput,
  SocialRegistrationInput,
  parseAuthorization,
  parsePending,
  parsePhones,
  parseSessions,
  parseSocialAccounts,
} from '../domain/identity-contracts';

@Injectable({ providedIn: 'root' })
export class IdentityAccountApi {
  private readonly http = inject(HttpClient);
  private readonly identity = inject(IdentityApi);
  private readonly base = inject(RUNTIME_CONFIG).apiBasePath;

  async authorization(provider: Provider, purpose: OAuthPurpose) {
    await this.identity.csrf();
    const suffix = {
      login: 'authorization',
      confirm: 'confirmation',
      restore: 'restoration',
      link: 'authorization',
    }[purpose];
    const path =
      purpose === 'link'
        ? `/users/me/social-accounts/${provider}/${suffix}`
        : `/auth/social/${provider}/${suffix}`;
    return parseAuthorization(await this.write('POST', path, {}));
  }
  async pending() {
    return parsePending(await this.read('/auth/social/registration'));
  }
  async completeRegistration(input: SocialRegistrationInput) {
    await this.write('POST', '/auth/social/registration', input);
  }
  async cancelRegistration() {
    await this.write('DELETE', '/auth/social/registration', {});
  }
  async requestMailbox(email: string) {
    await this.write('POST', '/auth/social/registration/email', { email });
  }
  async verifyMailbox(token: string) {
    await this.identity.csrf();
    await this.write('POST', '/auth/social/registration/email/verify', { token });
  }
  async requestRecovery(email: string, restoring = false) {
    await this.identity.csrf();
    await this.write('POST', restoring ? '/auth/account/restoration' : '/auth/password/recovery', { email });
  }
  async resetPassword(input: ResetInput, restoring = false) {
    await this.identity.csrf();
    await this.write('POST', restoring ? '/auth/account/restore' : '/auth/password/reset', input);
  }
  async resendVerification() {
    await this.write('POST', '/auth/email/verification-notification', {});
  }
  async confirmVerification() {
    await this.write('POST', '/auth/email/verify', {});
  }
  async confirmPassword(password: string) {
    await this.write('POST', '/auth/password/confirm', { password });
  }
  async changePassword(input: PasswordChange, establish = false) {
    await this.write(establish ? 'POST' : 'PUT', '/auth/password', input);
  }
  async changeEmail(email: string) {
    await this.write('PUT', '/users/me/email', { email });
  }
  async changeProfile(input: ProfilePatch) {
    await this.write('PATCH', '/users/me', input);
  }
  async deleteAccount() {
    await this.write('DELETE', '/users/me', {});
  }
  async sessions(page = 1) {
    return parseSessions(await this.read('/auth/sessions', page));
  }
  async revokeSession(reference: string) {
    await this.write('DELETE', `/auth/sessions/${encodeURIComponent(reference)}`, {});
  }
  async revokeOtherSessions() {
    await this.write('DELETE', '/auth/sessions/others', {});
  }
  async socialAccounts(page = 1) {
    return parseSocialAccounts(await this.read('/users/me/social-accounts', page));
  }
  async unlinkSocial(id: number) {
    await this.write('DELETE', `/users/me/social-accounts/${id}`, {});
  }
  async phones() {
    return parsePhones(await this.read('/users/me/phones'));
  }
  async addPhone(input: PhoneInput) {
    await this.write('POST', '/users/me/phones', input);
  }
  async updatePhone(id: number, input: PhonePatch) {
    await this.write('PATCH', `/users/me/phones/${id}`, input);
  }
  async deletePhone(id: number) {
    await this.write('DELETE', `/users/me/phones/${id}`, {});
  }

  private read(path: string, page?: number) {
    return firstValueFrom(
      this.http.get<unknown>(this.base + path, {
        params: page ? new HttpParams().set('page', page).set('per_page', 20) : undefined,
      }),
    );
  }
  private async write(
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body: unknown,
  ): Promise<unknown> {
    try {
      return await firstValueFrom(
        this.http.request<unknown>(method, this.base + path, {
          body,
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        }),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 419)
        await this.identity.csrf().catch(() => undefined);
      throw error;
    }
  }
}
