import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';
import { RUNTIME_CONFIG } from '../../../core/runtime-config';
import { record } from '../../recipes/domain/recipe';
import { ImageMetadata, ImageTarget, parseImage, parseImages, parsePdf } from '../domain/media';
@Injectable({ providedIn: 'root' })
export class MediaApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(RUNTIME_CONFIG).apiBasePath;
  images(kind: ImageTarget, target: number) {
    return this.http.get<unknown>(`${this.base}/${kind}/${target}/images`).pipe(map(parseImages));
  }
  asset(id: number): string {
    return `${this.base}/media-assets/${id}`;
  }
  private path(kind: ImageTarget, target: number): string {
    return `/${kind}/${kind === 'users' ? 'me' : target}/images`;
  }
  async upload(kind: ImageTarget, target: number, content: string, metadata: ImageMetadata) {
    return parseImage(
      record(await this.write('POST', this.path(kind, target), { content, ...metadata }))['data'],
    );
  }
  update(kind: ImageTarget, target: number, image: number, metadata: ImageMetadata) {
    return this.write('PUT', `${this.path(kind, target)}/${image}`, metadata);
  }
  remove(kind: ImageTarget, target: number, image: number) {
    return this.write('DELETE', `${this.path(kind, target)}/${image}`, {});
  }
  async exportPdf(recipe: number) {
    await firstValueFrom(this.http.get(`${this.base}/auth/csrf-cookie`));
    return parsePdf(await this.write('POST', `/recipes/${recipe}/pdf-exports`, {}));
  }
  pdfStatus(recipe: number, id: string) {
    return firstValueFrom(
      this.http
        .get<unknown>(`${this.base}/recipes/${recipe}/pdf-exports/${encodeURIComponent(id)}`)
        .pipe(map(parsePdf)),
    );
  }
  pdfFile(recipe: number, id: string) {
    return firstValueFrom(
      this.http.get(`${this.base}/recipes/${recipe}/pdf-exports/${encodeURIComponent(id)}/file`, {
        responseType: 'blob',
      }),
    );
  }
  private async write(method: string, path: string, body: unknown) {
    try {
      return await firstValueFrom(
        this.http.request<unknown>(method, this.base + path, {
          body,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 419)
        await firstValueFrom(this.http.get(`${this.base}/auth/csrf-cookie`)).catch(() => undefined);
      throw error;
    }
  }
}
