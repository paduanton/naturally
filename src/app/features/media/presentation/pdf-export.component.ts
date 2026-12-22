import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { toApiProblem } from '../../../core/api-problem';
import { RetryGate } from '../../../core/retry-gate';
import { MediaApi } from '../data-access/media-api';
import { PdfExport } from '../domain/media';
@Component({
  selector: 'nat-pdf-export',
  imports: [ButtonDirective],
  providers: [RetryGate],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="pdf">
    @if (!state()) {
      <button natButton tone="secondary" (click)="start()" [disabled]="busy() || gate.blocked()">
        {{ busy() ? 'Preparando…' : 'Preparar PDF' }}
      </button>
    }
    @if (state()?.status === 'pending') {
      <p role="status">Seu PDF está na fila. Você pode continuar nesta página.</p>
    }
    @if (state()?.status === 'pending' || state()?.status === 'failed') {
      <button natButton tone="secondary" (click)="check()" [disabled]="busy() || gate.blocked()">
        Consultar andamento
      </button>
    }
    @if (state()?.status === 'ready') {
      <button natButton (click)="download()" [disabled]="busy() || gate.blocked()">Baixar PDF</button>
    }
    @if (state()?.status === 'failed') {
      <p role="alert">Não foi possível gerar este PDF. O reprocessamento depende do serviço.</p>
    }
    @if (message()) {
      <p role="status">{{ message() }}</p>
    }
  </div>`,
  styles: `
    .pdf {
      display: flex;
      gap: 1rem;
      align-items: center;
      flex-wrap: wrap;
    }
    .pdf p {
      flex-basis: 100%;
      margin: 0;
      font-size: 0.9rem;
    }
  `,
})
export class PdfExportComponent {
  readonly gate = inject(RetryGate);
  readonly recipe = input.required<number>();
  private readonly api = inject(MediaApi);
  readonly state = signal<PdfExport | null>(null);
  readonly busy = signal(false);
  readonly message = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;
  private started = 0;
  private attempts = 0;
  private generation = 0;
  constructor() {
    const visibility = () => {
      if (document.hidden) this.cancelTimer();
      else this.schedule();
    };
    document.addEventListener('visibilitychange', visibility);
    inject(DestroyRef).onDestroy(() => {
      this.generation++;
      this.cancelTimer();
      document.removeEventListener('visibilitychange', visibility);
    });
  }
  async start(): Promise<void> {
    if (this.busy() || this.gate.blocked() || this.state()) return;
    this.busy.set(true);
    this.message.set('');
    const generation = ++this.generation;
    try {
      const state = await this.api.exportPdf(this.recipe());
      if (generation !== this.generation) return;
      this.state.set(state);
      this.started = Date.now();
      this.attempts = 0;
      this.schedule();
    } catch (error) {
      const problem = toApiProblem(error);
      this.gate.accept(problem);
      this.message.set(problem.message);
    } finally {
      this.busy.set(false);
    }
  }
  async check(): Promise<void> {
    const state = this.state();
    if (!state || this.busy() || this.gate.blocked()) return;
    this.cancelTimer();
    this.busy.set(true);
    const generation = this.generation;
    try {
      const next = await this.api.pdfStatus(this.recipe(), state.id);
      if (generation !== this.generation) return;
      this.state.set(next);
      this.message.set('');
      this.attempts++;
      this.schedule();
    } catch (error) {
      const problem = toApiProblem(error);
      this.gate.accept(problem);
      this.message.set(
        problem.status === 404
          ? 'Esta exportação não está mais disponível. Prepare um novo PDF.'
          : problem.message,
      );
      if (problem.status === 404) this.state.set(null);
    } finally {
      this.busy.set(false);
    }
  }
  async download(): Promise<void> {
    const state = this.state();
    if (!state || state.status !== 'ready' || this.busy() || this.gate.blocked()) return;
    const generation = this.generation;
    this.message.set('');
    this.busy.set(true);
    try {
      const blob = await this.api.pdfFile(this.recipe(), state.id);
      if (generation !== this.generation) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `naturally-receita-${this.recipe()}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      const problem = toApiProblem(error);
      this.gate.accept(problem);
      if (problem.status === 404) this.state.set(null);
      this.message.set(
        problem.status === 404 ? 'O arquivo não está mais disponível. Prepare um novo PDF.' : problem.message,
      );
    } finally {
      this.busy.set(false);
    }
  }
  private schedule(): void {
    this.cancelTimer();
    if (this.state()?.status !== 'pending' || document.hidden || this.gate.blocked()) return;
    const remaining = 120000 - (Date.now() - this.started);
    if (remaining <= 0) {
      this.message.set('A geração está demorando. Consulte o andamento quando quiser.');
      return;
    }
    const delay = this.attempts === 0 ? 2000 : this.attempts === 1 ? 5000 : 10000;
    this.timer = setTimeout(
      () => {
        if (Date.now() - this.started >= 120000) this.schedule();
        else void this.check();
      },
      Math.min(delay, remaining),
    );
  }
  private cancelTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
  }
}
