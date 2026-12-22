import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { MediaApi } from '../app/features/media/data-access/media-api';
import { ImageGalleryComponent } from '../app/features/media/presentation/image-gallery.component';
import { PdfExportComponent } from '../app/features/media/presentation/pdf-export.component';
const image = {
  id: 1,
  asset_id: 2,
  position: 1,
  thumbnail: true,
  title: null,
  alt: 'Arroz preparado',
  width: 100,
  height: 100,
};
const job = { id: '11111111-1111-4111-8111-111111111111', status: 'pending' };
describe('media components', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  beforeEach(() => {
    api = {
      images: vi.fn().mockReturnValue(of([image])),
      asset: vi.fn().mockReturnValue('/api/v1/media-assets/2'),
      upload: vi.fn().mockResolvedValue(image),
      update: vi.fn().mockResolvedValue(image),
      remove: vi.fn().mockResolvedValue(undefined),
      exportPdf: vi.fn().mockResolvedValue(job),
      pdfStatus: vi.fn().mockResolvedValue({ ...job, status: 'ready' }),
      pdfFile: vi.fn().mockResolvedValue(new Blob(['%PDF'])),
    };
    TestBed.configureTestingModule({ providers: [{ provide: MediaApi, useValue: api }] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  async function gallery() {
    const fixture = TestBed.createComponent(ImageGalleryComponent);
    fixture.componentRef.setInput('target', 1);
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }
  it('edits metadata and confirms or cancels removal through the gallery', async () => {
    const fixture = await gallery();
    const root: HTMLElement = fixture.nativeElement;
    const click = async (label: string) => {
      Array.from(root.querySelectorAll('button'))
        .find((b) => b.textContent?.trim() === label)!
        .click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await click('Editar imagem');
    expect(root.querySelector('input[type=file]')).toBeNull();
    expect(document.activeElement).toBe(root.querySelector('input[name=title]'));
    await click('Cancelar');
    await click('Remover imagem');
    await click('Cancelar');
    expect(api['remove']).not.toHaveBeenCalled();
    await click('Editar imagem');
    const title = root.querySelector<HTMLInputElement>('input[name=title]')!;
    title.value = '  Arroz  ';
    title.dispatchEvent(new Event('input'));
    await click('Salvar alterações da imagem');
    expect(api['update']).toHaveBeenCalledWith('recipes', 1, 1, {
      title: 'Arroz',
      thumbnail: true,
      alt: image.alt,
    });
    expect(root.querySelector('input[type=file]')).not.toBeNull();
  });
  it('shows a keyboard navigable dialog with wraparound, caption and close', async () => {
    api['images'].mockReturnValue(of([image, { ...image, id: 2, position: 2, title: 'Segunda', alt: null }]));
    const f = await gallery();
    const root: HTMLElement = f.nativeElement;
    const dialog = root.querySelector('dialog')!;
    dialog.showModal = vi.fn();
    dialog.close = vi.fn(() => dialog.dispatchEvent(new Event('close')));
    root.querySelector<HTMLButtonElement>('button.open')!.click();
    f.detectChanges();
    expect(dialog.showModal).toHaveBeenCalledOnce();
    const buttons = dialog.querySelectorAll('button');
    buttons[0].click();
    f.detectChanges();
    expect(dialog.querySelector('img')?.alt).toBe('Segunda');
    buttons[1].click();
    f.detectChanges();
    expect(dialog.querySelector('img')?.alt).toBe(image.alt);
    for (const key of ['ArrowLeft', 'ArrowRight']) {
      dialog.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      f.detectChanges();
      expect(dialog.querySelector('img')?.alt).toBe(key === 'ArrowLeft' ? 'Segunda' : image.alt);
    }
    buttons[2].click();
    f.detectChanges();
    expect(dialog.querySelector('img')).toBeNull();
  });
  it('keeps the local preview while editing and releases each object URL on cancellation or teardown', async () => {
    const create = vi.fn().mockReturnValue('blob:preview');
    const revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      class extends URL {
        static override createObjectURL = create;
        static override revokeObjectURL = revoke;
      },
    );
    const f = await gallery();
    const root: HTMLElement = f.nativeElement;
    const input = root.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', {
      value: [new File(['png'], 'preview.png', { type: 'image/png' })],
    });
    input.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(root.querySelector('img.preview')?.getAttribute('src')).toBe('blob:preview');
    f.componentInstance.clear();
    f.detectChanges();
    expect(revoke).toHaveBeenCalledOnce();
    expect(root.querySelector('img.preview')).toBeNull();
    input.dispatchEvent(new Event('change'));
    f.detectChanges();
    f.destroy();
    expect(revoke).toHaveBeenCalledTimes(2);
  });
  it('retries a failed gallery read without repeating an upload', async () => {
    api['images'].mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    const f = await gallery();
    const retry: HTMLButtonElement = f.nativeElement.querySelector('[role=alert] button');
    expect(retry.textContent).toContain('Tentar carregar imagens');
    retry.click();
    await f.whenStable();
    f.detectChanges();
    expect(f.nativeElement.querySelector('.open img').alt).toBe(image.alt);
    expect(api['upload']).not.toHaveBeenCalled();
  });
  function pdf() {
    const fixture = TestBed.createComponent(PdfExportComponent);
    fixture.componentRef.setInput('recipe', 1);
    return fixture;
  }
  it('renders accessible image metadata and removes broken images from the gallery', async () => {
    const fixture = await gallery();
    expect(fixture.nativeElement.querySelector('img').alt).toBe('Arroz preparado');
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.componentInstance.message()).toContain('não está disponível');
  });
  it('sends selected bytes and alternative text, then updates and removes the selected image through the gallery controls', async () => {
    api['images']!.mockReturnValue(of([{ ...image, thumbnail: false, title: 'Prato', alt: null }]));
    const fixture = await gallery();
    const root: HTMLElement = fixture.nativeElement;
    const click = async (label: string) => {
      const button = Array.from(root.querySelectorAll('button')).find(
        (el) => el.textContent?.trim() === label,
      );
      expect(button?.disabled).toBe(false);
      button!.click();
      await vi.waitFor(() => expect(fixture.componentInstance.busy()).toBe(false));
      fixture.detectChanges();
    };
    expect(root.querySelector('img')?.alt).toBe('Prato');
    await click('Usar como capa');
    expect(api['update']).toHaveBeenCalledWith('recipes', 1, 1, {
      thumbnail: true,
      title: 'Prato',
      alt: null,
    });
    await click('Remover imagem');
    expect(api['remove']).not.toHaveBeenCalled();
    await click('Confirmar remoção');
    expect(api['remove']).toHaveBeenCalledWith('recipes', 1, 1);
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 100, height: 100, close: vi.fn() }),
    );
    const file = { type: 'image/png', size: 2, arrayBuffer: async () => new Uint8Array([1, 2]).buffer };
    const input = root.querySelector('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    const alt = root.querySelector<HTMLInputElement>('input[name=alt]')!;
    alt.value = 'Tigela de arroz';
    alt.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await click('Enviar imagem');
    expect(api['upload']).toHaveBeenCalledWith('recipes', 1, 'AQI=', {
      thumbnail: false,
      title: null,
      alt: 'Tigela de arroz',
    });
    fixture.componentRef.setInput('editable', false);
    fixture.detectChanges();
    expect(root.querySelector('form')).toBeNull();
    expect(root.querySelector('figcaption')).toBeNull();
  });
  it('offers a manual status check and exposes download only after the server reports ready', async () => {
    const fixture = pdf();
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const click = async (label: string) => {
      const button = Array.from(root.querySelectorAll('button')).find(
        (el) => el.textContent?.trim() === label,
      );
      expect(button?.disabled).toBe(false);
      button!.click();
      await vi.waitFor(() => expect(fixture.componentInstance.busy()).toBe(false));
      fixture.detectChanges();
    };
    await click('Preparar PDF');
    expect(root.textContent).toContain('na fila');
    expect(root.textContent).not.toContain('Baixar PDF');
    await click('Consultar andamento');
    expect(api['pdfStatus']).toHaveBeenCalledWith(1, job.id);
    api['pdfFile']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 404 }));
    await click('Baixar PDF');
    expect(api['pdfFile']).toHaveBeenCalledWith(1, job.id);
    expect(root.textContent).toContain('O arquivo não está mais disponível. Prepare um novo PDF.');
    expect(root.textContent).not.toContain('Baixar PDF');
    api['exportPdf']!.mockResolvedValueOnce({ ...job, status: 'failed' });
    await click('Preparar PDF');
    expect(root.querySelector('[role=alert]')?.textContent).toContain('Não foi possível gerar');
    expect(root.textContent).not.toContain('Preparar PDF');
    await click('Consultar andamento');
    expect(api['exportPdf']).toHaveBeenCalledTimes(2);
    expect(root.textContent).toContain('Baixar PDF');
  });
  it('keeps latest gallery results and ignores a late response after destruction', async () => {
    const stale = new Subject<(typeof image)[]>();
    api['images']!.mockReturnValueOnce(stale);
    const fixture = await gallery();
    fixture.componentRef.setInput('target', 2);
    fixture.detectChanges();
    await fixture.whenStable();
    stale.next([{ ...image, id: 9 }]);
    stale.complete();
    await fixture.whenStable();
    expect(fixture.componentInstance.images()[0]?.id).toBe(1);
    const late = new Subject<(typeof image)[]>();
    api['images']!.mockReturnValueOnce(late);
    fixture.componentRef.setInput('target', 3);
    fixture.detectChanges();
    fixture.destroy();
    late.next([]);
    late.complete();
    await Promise.resolve();
    expect(fixture.componentInstance.images()).toHaveLength(0);
  });
  it('presents read failures and safely ignores failures from an old gallery', async () => {
    api['images']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    const fixture = await gallery();
    expect(fixture.componentInstance.message()).not.toBe('');
    const stale = new Subject<never>();
    api['images']!.mockReturnValueOnce(stale);
    fixture.componentRef.setInput('target', 2);
    fixture.detectChanges();
    fixture.componentRef.setInput('target', 3);
    fixture.detectChanges();
    stale.error(new HttpErrorResponse({ status: 404 }));
    await fixture.whenStable();
    expect(fixture.componentInstance.images()).toHaveLength(1);
  });
  it('uploads validated bytes, clears the selection and refreshes metadata', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 10, height: 10, close: vi.fn() }));
    const fixture = await gallery(),
      page = fixture.componentInstance;
    const file = {
      type: 'image/png',
      size: 2,
      arrayBuffer: async () => new Uint8Array([1, 2]).buffer,
    } as File;
    page.select({ target: { files: [file] } } as unknown as Event);
    page.alt = '  Arroz  ';
    await page.upload();
    expect(api['upload']).toHaveBeenCalledWith('recipes', 1, 'AQI=', {
      thumbnail: false,
      title: null,
      alt: 'Arroz',
    });
    expect(page.file).toBeNull();
    expect(page.alt).toBe('');
    page.images.set([]);
    page.select({ target: { files: [file] } } as unknown as Event);
    await page.upload();
    expect(api['upload']).toHaveBeenLastCalledWith('recipes', 1, 'AQI=', {
      thumbnail: true,
      title: null,
      alt: null,
    });
    page.select({ target: { files: null } } as unknown as Event);
    await page.upload();
    expect(api['upload']).toHaveBeenCalledTimes(2);
  });
  it('preserves selection on validation and network failures and blocks duplicate mutations', async () => {
    const fixture = await gallery(),
      page = fixture.componentInstance;
    page.file = { type: 'image/svg+xml', size: 10 } as File;
    await page.upload();
    expect(page.message()).toContain('JPEG');
    expect(page.file).not.toBeNull();
    page.busy.set(true);
    await page.upload();
    await page.remove(1);
    expect(api['remove']).not.toHaveBeenCalled();
    page.busy.set(false);
    api['update']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 419 }));
    await page.cover(image);
    expect(page.message()).not.toBe('');
    await page.cover(image);
    expect(api['update']).toHaveBeenLastCalledWith('recipes', 1, 1, {
      thumbnail: true,
      title: null,
      alt: image.alt,
    });
    await page.remove(1);
    expect(api['remove']).toHaveBeenCalledWith('recipes', 1, 1);
  });
  it('stops PDF polling on a rate limit and only checks again on explicit request', async () => {
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    api['pdfStatus'].mockRejectedValueOnce(new HttpErrorResponse({ status: 429 }));
    const f = pdf(),
      page = f.componentInstance;
    await page.start();
    await page.check();
    document.dispatchEvent(new Event('visibilitychange'));
    await page.check();
    await vi.advanceTimersByTimeAsync(60000);
    expect(api['pdfStatus']).toHaveBeenCalledOnce();
    await page.check();
    expect(page.state()?.status).toBe('ready');
    api['pdfFile'].mockRejectedValueOnce(new HttpErrorResponse({ status: 404 }));
    await page.download();
    expect(page.state()).toBeNull();
    expect(api['exportPdf']).toHaveBeenCalledOnce();
  });
  it('polls PDF progressively, stops at ready and downloads the actual file', async () => {
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    api['pdfStatus']!.mockResolvedValueOnce(job)
      .mockResolvedValueOnce(job)
      .mockResolvedValueOnce({ ...job, status: 'ready' });
    const fixture = pdf(),
      page = fixture.componentInstance;
    await page.check();
    await page.download();
    expect(api['pdfStatus']).not.toHaveBeenCalled();
    await page.start();
    await page.start();
    expect(api['exportPdf']).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1999);
    expect(api['pdfStatus']).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(api['pdfStatus']).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5000);
    expect(api['pdfStatus']).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(10000);
    expect(page.state()?.status).toBe('ready');
    await vi.advanceTimersByTimeAsync(10000);
    expect(api['pdfStatus']).toHaveBeenCalledTimes(3);
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn().mockReturnValue('blob:test'), revokeObjectURL: vi.fn() }),
    );
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await page.download();
    expect(api['pdfFile']).toHaveBeenCalledWith(1, job.id);
    expect(click).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
  });
  it('pauses when hidden, stops automatic waiting after two minutes and allows manual consultation', async () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    api['pdfStatus']!.mockResolvedValue(job);
    const fixture = pdf(),
      page = fixture.componentInstance;
    await page.start();
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(30000);
    expect(api['pdfStatus']).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(100000);
    expect(page.message()).toContain('demorando');
    const count = api['pdfStatus']!.mock.calls.length;
    await vi.advanceTimersByTimeAsync(30000);
    expect(api['pdfStatus']).toHaveBeenCalledTimes(count);
    await page.check();
    expect(api['pdfStatus']).toHaveBeenCalledTimes(count + 1);
    fixture.destroy();
  });
  it('never polls beyond two minutes when the last interval crosses the deadline', async () => {
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    api['pdfStatus']!.mockResolvedValue(job);
    const page = pdf().componentInstance;
    await page.start();
    await vi.advanceTimersByTimeAsync(120000);
    expect(page.message()).toContain('demorando');
    const count = api['pdfStatus']!.mock.calls.length;
    await vi.advanceTimersByTimeAsync(10001);
    expect(api['pdfStatus']).toHaveBeenCalledTimes(count);
    await page.check();
    expect(api['pdfStatus']).toHaveBeenCalledTimes(count + 1);
  });
  it('handles unavailable/expired/failed PDF without inventing retry or percentage', async () => {
    const page = pdf().componentInstance;
    api['exportPdf']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await page.start();
    expect(page.message()).not.toBe('');
    await page.start();
    page.busy.set(true);
    await page.check();
    await page.download();
    page.busy.set(false);
    api['pdfStatus']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
    await page.check();
    expect(page.state()?.status).toBe('pending');
    api['pdfStatus']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 404 }));
    await page.check();
    expect(page.state()).toBeNull();
    expect(page.message()).toContain('novo PDF');
    api['exportPdf']!.mockResolvedValueOnce({ ...job, status: 'failed' });
    await page.start();
    expect(page.state()?.status).toBe('failed');
    await page.download();
    expect(api['pdfFile']).not.toHaveBeenCalled();
    page.state.set({ ...job, status: 'ready' });
    api['pdfFile']!.mockRejectedValueOnce(new HttpErrorResponse({ status: 404 }));
    await page.download();
    expect(page.message()).not.toBe('');
  });
  it('ignores asynchronous PDF creation or consultation after destruction', async () => {
    let resolve!: (value: typeof job) => void;
    api['exportPdf']!.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const fixture = pdf();
    const pending = fixture.componentInstance.start();
    fixture.destroy();
    resolve(job);
    await pending;
    expect(fixture.componentInstance.state()).toBeNull();
    const second = pdf();
    await second.componentInstance.start();
    api['pdfStatus']!.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const checking = second.componentInstance.check();
    second.destroy();
    resolve({ ...job, status: 'ready' });
    await checking;
    expect(second.componentInstance.state()?.status).toBe('pending');
  });
});
