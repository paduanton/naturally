import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { RUNTIME_CONFIG } from '../app/core/runtime-config';
import { MediaApi } from '../app/features/media/data-access/media-api';
import { imageContent, parseImage, parseImages, parsePdf } from '../app/features/media/domain/media';
const image = {
  id: 1,
  asset_id: 2,
  position: 1,
  thumbnail: true,
  title: null,
  alt: null,
  width: 100,
  height: 100,
};
const job = { id: '11111111-1111-4111-8111-111111111111', status: 'pending' };
describe('media contracts', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('parses bounded images and only documented PDF states', () => {
    expect(parseImages({ data: [image] })).toEqual([image]);
    expect(parseImage({ ...image, title: 'Receita', alt: 'Descrição' }).alt).toBe('Descrição');
    expect(parsePdf({ data: job })).toEqual(job);
  });
  it('rejects arrays that stringify to a supported PDF status', () => {
    expect(() => parsePdf({ data: { ...job, status: ['ready'] } })).toThrow();
  });
  it.each([{ thumbnail: 1 }, { width: 4097 }, { height: 4097 }])(
    'rejects invalid image metadata %j',
    (change) => expect(() => parseImage({ ...image, ...change })).toThrow(),
  );
  it('rejects fabricated export states and malformed identifiers', () => {
    expect(() => parsePdf({ data: { ...job, id: '1' } })).toThrow();
    expect(() => parsePdf({ data: { ...job, status: 'processing' } })).toThrow();
  });
  it.each([
    { type: 'image/svg+xml', size: 1 },
    { type: 'image/png', size: 0 },
    { type: 'image/png', size: 4194305 },
  ])('rejects unsupported uploads before reading %j', async (file) => {
    await expect(imageContent(file as File)).rejects.toThrow();
  });
  it.each([
    { width: 0, height: 1 },
    { width: 1, height: 0 },
    { width: 4097, height: 1 },
    { width: 1, height: 4097 },
    { width: 4000, height: 4000 },
  ])('rejects oversized decoded raster %j and closes bitmap', async (dimensions) => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ ...dimensions, close }));
    await expect(imageContent({ type: 'image/png', size: 10 } as File)).rejects.toThrow();
    expect(close).toHaveBeenCalledOnce();
  });
  it('encodes original bytes into plain base64 without a data URL', async () => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 100, height: 100, close }));
    const bytes = new Uint8Array(33000).fill(65);
    const content = await imageContent({
      type: 'image/png',
      size: bytes.length,
      arrayBuffer: async () => bytes.buffer,
    } as File);
    expect(atob(content)).toHaveLength(33000);
    expect(content).not.toContain('data:');
    expect(close).toHaveBeenCalledOnce();
  });
});
describe('MediaApi', () => {
  let api: MediaApi, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RUNTIME_CONFIG, useValue: { apiBasePath: '/api/v1' } },
      ],
    });
    api = TestBed.inject(MediaApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('loads metadata and builds relative asset paths', async () => {
    const result = firstValueFrom(api.images('recipes', 1));
    http.expectOne('/api/v1/recipes/1/images').flush({ data: [image] });
    expect(await result).toEqual([image]);
    expect(api.asset(2)).toBe('/api/v1/media-assets/2');
  });
  it('writes JSON uploads and metadata to owner-specific profile routes', async () => {
    const metadata = { thumbnail: true, title: null, alt: 'Arroz' };
    const upload = api.upload('users', 99, 'AA==', metadata);
    const request = http.expectOne('/api/v1/users/me/images');
    expect(request.request.body).toEqual({ content: 'AA==', ...metadata });
    expect(request.request.headers.get('Content-Type')).toBe('application/json');
    request.flush({ data: image });
    await upload;
    const update = api.update('recipes', 1, 2, metadata);
    const change = http.expectOne('/api/v1/recipes/1/images/2');
    expect(change.request.method).toBe('PUT');
    change.flush({ data: image });
    await update;
    const remove = api.remove('ratings', 3, 2);
    const deletion = http.expectOne('/api/v1/ratings/3/images/2');
    expect(deletion.request.method).toBe('DELETE');
    deletion.flush(null);
    await remove;
  });
  it('prepares anonymous CSRF before requesting PDF and reads state/file separately', async () => {
    const result = api.exportPdf(1);
    http.expectOne('/api/v1/auth/csrf-cookie').flush(null);
    await Promise.resolve();
    const request = http.expectOne('/api/v1/recipes/1/pdf-exports');
    expect(request.request.body).toEqual({});
    request.flush({ data: job });
    expect(await result).toEqual(job);
    const status = api.pdfStatus(1, job.id);
    http.expectOne(`/api/v1/recipes/1/pdf-exports/${job.id}`).flush({ data: { ...job, status: 'ready' } });
    expect((await status).status).toBe('ready');
    const file = api.pdfFile(1, job.id);
    const download = http.expectOne(`/api/v1/recipes/1/pdf-exports/${job.id}/file`);
    expect(download.request.responseType).toBe('blob');
    download.flush(new Blob(['%PDF-test'], { type: 'application/pdf' }));
    expect(await file).toBeInstanceOf(Blob);
  });
  it('rejects a status response that belongs to another export', async () => {
    const result = api.pdfStatus(1, job.id);
    http
      .expectOne(`/api/v1/recipes/1/pdf-exports/${job.id}`)
      .flush({ data: { id: '22222222-2222-4222-8222-222222222222', status: 'ready' } });
    await expect(result).rejects.toThrow('Exportação divergente');
  });
  it.each([
    ['text/html', '<html>'],
    ['application/pdf', ''],
    ['application/pdf', 'not a pdf'],
  ])('rejects a malformed file before download (%s)', async (type, content) => {
    const file = api.pdfFile(1, job.id);
    http.expectOne(`/api/v1/recipes/1/pdf-exports/${job.id}/file`).flush(new Blob([content], { type }));
    await expect(file).rejects.toThrow('Arquivo PDF inválido');
  });
  it.each([true, false])('handles CSRF renewal without replay, success=%s', async (success) => {
    const result = api.remove('recipes', 1, 1);
    const rejected = expect(result).rejects.toMatchObject({ status: 419 });
    http.expectOne('/api/v1/recipes/1/images/1').flush({}, { status: 419, statusText: 'Expired' });
    await Promise.resolve();
    http
      .expectOne('/api/v1/auth/csrf-cookie')
      .flush(null, { status: success ? 204 : 503, statusText: 'Result' });
    await rejected;
  });
  it('propagates validation errors', async () => {
    const result = api.remove('users', 1, 1);
    const rejected = expect(result).rejects.toMatchObject({ status: 422 });
    http.expectOne('/api/v1/users/me/images/1').flush({}, { status: 422, statusText: 'Invalid' });
    await rejected;
  });
});
