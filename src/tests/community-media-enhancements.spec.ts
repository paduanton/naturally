import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { CommunityApi } from '../app/features/community/data-access/community-api';
import { RecipeCommunityComponent } from '../app/features/community/presentation/recipe-community.component';
import { SessionStore } from '../app/features/identity/application/session-store';
import { MediaApi } from '../app/features/media/data-access/media-api';

const unavailable = throwError(() => new HttpErrorResponse({ status: 503 }));
const comment = {
  id: 8,
  author_id: 2,
  description: 'Uma delícia!',
  parent_id: null,
  created_at: '2026-12-01T00:00:00Z',
};
const comments = { data: [comment], meta: { page: 1, has_more: true, per_page: 1 } };
const rating = { id: 9, author_id: 2, value: 4, made_it: true, description: 'Muito bom.' };
const ratings = { data: [rating], page: 1, per_page: 1 };

function click<T>(fixture: ComponentFixture<T>, text: string) {
  const root: HTMLElement = fixture.nativeElement;
  const button = Array.from(root.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);
  expect(button?.disabled).toBe(false);
  button!.click();
  fixture.detectChanges();
}

describe('discussão por receita', () => {
  const api = {
    comments: vi.fn(),
    ratings: vi.fn(),
    comment: vi.fn(),
    rate: vi.fn(),
  };
  const account = signal({ id: 2 });
  beforeEach(() => {
    vi.clearAllMocks();
    account.set({ id: 2 });
    api.comments.mockReturnValue(of(comments));
    api.ratings.mockReturnValue(of(ratings));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionStore, useValue: { account } },
        { provide: CommunityApi, useValue: api },
        { provide: MediaApi, useValue: { images: () => of([]) } },
      ],
    });
  });
  async function discussion() {
    const fixture = TestBed.createComponent(RecipeCommunityComponent);
    fixture.componentRef.setInput('recipe', 1);
    fixture.componentRef.setInput('author', 3);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('mantém comentários quando as avaliações falham e recupera apenas a seção afetada', async () => {
    api.ratings.mockReturnValueOnce(unavailable);
    const f = await discussion();
    expect(f.nativeElement.textContent).toContain('Uma delícia!');
    expect(f.nativeElement.textContent).not.toContain('ainda não recebeu');
    click(f, 'Tentar carregar avaliações');
    await f.whenStable();
    expect(f.nativeElement.textContent).toContain('Muito bom.');
    expect(api.comments).toHaveBeenCalledTimes(1);
  });
  it('preserva a lista ao repetir uma página com erro enquanto avaliações carregam', async () => {
    const pending = new Subject<typeof ratings>();
    api.ratings.mockReturnValueOnce(pending);
    const f = await discussion();
    expect(f.nativeElement.textContent).toContain('Buscando avaliações');
    api.comments.mockReturnValueOnce(unavailable).mockReturnValueOnce(
      of({
        data: [comment, { ...comment, id: 12, description: 'Novo' }],
        meta: { page: 2, per_page: 2, has_more: false },
      }),
    );
    click(f, 'Carregar mais comentários');
    expect(f.nativeElement.textContent).toContain('Uma delícia!');
    click(f, 'Tentar carregar comentários');
    expect(api.comments).toHaveBeenLastCalledWith(1, 2);
    expect(f.nativeElement.textContent).toContain('Novo');
    expect(f.componentInstance.comments()).toHaveLength(2);
    pending.next(ratings);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Muito bom.');
  });
  it('cancela leituras e evita aplicar o resultado de uma escrita à próxima receita', async () => {
    const slow = new Subject<typeof comments>();
    api.comments.mockReturnValueOnce(slow);
    const f = await discussion();
    const page = f.componentInstance;
    expect(f.nativeElement.textContent).toContain('Buscando comentários');
    expect(f.nativeElement.textContent).not.toContain('Seja a primeira');
    page.description = 'Meu texto';
    let complete!: () => void;
    api.comment.mockReturnValueOnce(new Promise<void>((resolve) => (complete = resolve)));
    const write = page.comment();
    f.componentRef.setInput('recipe', 2);
    f.detectChanges();
    expect(slow.observed).toBe(false);
    expect(page.description).toBe('');
    page.description = 'Novo rascunho';
    complete();
    await write;
    expect(page.description).toBe('Novo rascunho');
    expect(page.message()).toBe('');
    account.set({ id: 5 });
    f.detectChanges();
    expect(page.description).toBe('');
  });
  it('revalida apenas a lista que mudou e permite recuperar avaliações paginadas', async () => {
    const f = await discussion();
    await f.componentInstance.rate();
    expect(api.comments).toHaveBeenCalledTimes(1);
    api.ratings.mockReturnValueOnce(unavailable).mockReturnValueOnce(of({ ...ratings, page: 2, data: [] }));
    click(f, 'Ver mais avaliações');
    click(f, 'Tentar carregar avaliações');
    expect(api.ratings).toHaveBeenLastCalledWith(1, 2);
    expect(f.componentInstance.ratingsMore()).toBe(false);
  });
});
