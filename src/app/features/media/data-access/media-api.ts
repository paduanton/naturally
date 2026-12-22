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
  async pdfStatus(recipe: number, id: string) {
    const status = await firstValueFrom(
      this.http
        .get<unknown>(`${this.base}/recipes/${recipe}/pdf-exports/${encodeURIComponent(id)}`)
        .pipe(map(parsePdf)),
    );
    if (status.id !== id) throw new Error('Exportação divergente.');
    return status;
  }
  async pdfFile(recipe: number, id: string) {
    const file = await firstValueFrom(
      this.http.get(`${this.base}/recipes/${recipe}/pdf-exports/${encodeURIComponent(id)}/file`, {
        responseType: 'blob',
      }),
    );
    if (file.type.split(';')[0] !== 'application/pdf' || file.size < 5)
      throw new Error('Arquivo PDF inválido.');
    const prefix = await new Promise<string | ArrayBuffer | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsText(file.slice(0, 5));
    });
    if (prefix !== '%PDF-') throw new Error('Arquivo PDF inválido.');
    return file;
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
