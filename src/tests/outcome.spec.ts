import { TestBed } from '@angular/core/testing';
import { OutcomeComponent } from '../app/shared/ui/molecules/outcome.component';

describe('resultado de uma ação', () => {
  it.each(['info', 'mail', 'success'])('anuncia o texto completo em %s, sem depender do ícone', (kind) => {
    const fixture = TestBed.createComponent(OutcomeComponent);
    fixture.componentRef.setInput('kind', kind);
    fixture.componentRef.setInput('title', 'Confira sua caixa de entrada');
    fixture.componentRef.setInput('description', 'Depois volte para consultar a confirmação.');
    fixture.detectChanges();
    const status: HTMLElement = fixture.nativeElement.querySelector('[role="status"]');
    expect(status.getAttribute('aria-atomic')).toBe('true');
    expect(status.textContent).toContain('Confira sua caixa de entrada');
    expect(status.textContent).toContain('Depois volte para consultar a confirmação.');
    expect(status.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
