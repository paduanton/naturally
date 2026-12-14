import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { bootstrapApplication } from '@angular/platform-browser';
import { startApplication } from '../app/bootstrap';
import { SessionStore } from '../app/features/identity/application/session-store';
import { ShellComponent } from '../app/shell.component';

describe('application initialization', () => {
  const bootstrap = vi.fn<typeof bootstrapApplication>();
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '<nat-root></nat-root>';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ apiBasePath: '/api/v1', version: 'test', socialProviders: [] }),
      }),
    );
    bootstrap.mockReset().mockResolvedValue({} as Awaited<ReturnType<typeof bootstrapApplication>>);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  it('loads public configuration and restores session before finishing initialization', async () => {
    const restore = vi.fn().mockResolvedValue({ status: 'guest' });
    bootstrap.mockImplementationOnce(async (_component, config) => {
      TestBed.configureTestingModule({
        providers: [...config!.providers!, { provide: SessionStore, useValue: { restore } }],
      });
      const initialization = TestBed.inject(ApplicationInitStatus);
      await initialization.donePromise;
      return {} as Awaited<ReturnType<typeof bootstrapApplication>>;
    });
    await startApplication(bootstrap);
    expect(bootstrap).toHaveBeenCalledWith(ShellComponent, expect.anything());
    expect(restore).toHaveBeenCalledOnce();
  });
  it('provides a safe accessible failure screen for invalid config and bootstrap errors', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error('private detail'));
    await startApplication(bootstrap);
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('recarregue');
    expect(document.body.textContent).not.toContain('private detail');
    bootstrap.mockRejectedValueOnce(new Error('private detail'));
    await startApplication(bootstrap);
    expect(document.body.textContent).toContain('Não foi possível');
  });
  it('does not throw again if the root is missing', async () => {
    document.body.innerHTML = '';
    vi.mocked(fetch).mockRejectedValueOnce(new Error());
    await expect(startApplication()).resolves.toBeUndefined();
  });
  it('the browser entry point loads configuration and safely reports startup failure', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'));
    await import('../main');
    await vi.waitFor(() =>
      expect(document.querySelector('[role="alert"]')?.textContent).toContain('recarregue'),
    );
    expect(fetch).toHaveBeenCalledOnce();
  });
});
