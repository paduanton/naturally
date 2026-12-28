import { ComponentFixture, DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { CommunityApi } from '../app/features/community/data-access/community-api';
import { PeoplePage } from '../app/features/community/presentation/people.page';
import { CollectionsPage } from '../app/features/community/presentation/collections.page';
import { ReportPage } from '../app/features/community/presentation/report.page';
import { RecipeCommunityComponent } from '../app/features/community/presentation/recipe-community.component';
import { RecipeApi } from '../app/features/recipes/data-access/recipe-api';
import { SessionStore } from '../app/features/identity/application/session-store';
import { MediaApi } from '../app/features/media/data-access/media-api';

const person = { id: 2, name: 'Ana', username: 'anacozinha' };
const comment = {
  id: 1,
  author_id: 3,
  parent_id: null,
  description: 'Muito bom!',
  created_at: '2026-12-01T12:00:00Z',
};
const rating = { id: 1, author_id: 3, value: 4, made_it: true, description: 'Preparei com a família.' };
const recipe = {
  id: 1,
  title: 'Arroz caseiro',
  description: 'Receita caseira.',
  cooking_time_seconds: 60,
  yields: '2.00',
  meal_type: 'lunch',
  author: person,
};
async function settle<T extends { busy: () => boolean }>(fixture: ComponentFixture<T>) {
  fixture.detectChanges();
  await fixture.whenStable();
  await vi.waitFor(() => expect(fixture.componentInstance.busy()).toBe(false));
  fixture.detectChanges();
}
function button<T>(fixture: ComponentFixture<T>, label: string): HTMLButtonElement {
  const found = Array.from(
    fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
  ).find((item) => item.textContent?.trim() === label);
  if (!found) throw new Error(`Button not found: ${label}`);
  return found;
}
function fill<T>(fixture: ComponentFixture<T>, selector: string, value: string) {
  const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
describe('community DOM interactions', () => {
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let account: ReturnType<typeof signal<{ id: number } | null>>;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({}));
    account = signal<{ id: number } | null>({ id: 3 });
    api = {
      people: vi
        .fn()
        .mockReturnValue(of({ data: [person], meta: { page: 1, per_page: 20, has_more: true } })),
      profile: vi.fn().mockReturnValue(of(person)),
      connections: vi.fn().mockReturnValue(of({ data: [person], page: 1, per_page: 1 })),
      follow: vi.fn().mockResolvedValue(undefined),
      favorites: vi.fn().mockReturnValue(of({ data: [1], page: 1, per_page: 1 })),
      rankings: vi.fn().mockReturnValue(of({ data: [], page: 1, per_page: 12 })),
      report: vi.fn().mockResolvedValue(undefined),
      comments: vi
        .fn()
        .mockReturnValue(of({ data: [comment], meta: { page: 1, per_page: 20, has_more: true } })),
      ratings: vi.fn().mockReturnValue(of({ data: [rating], page: 1, per_page: 1 })),
      relation: vi.fn().mockResolvedValue(undefined),
      rate: vi.fn().mockResolvedValue(undefined),
      removeRating: vi.fn().mockResolvedValue(undefined),
      comment: vi.fn().mockResolvedValue(undefined),
      removeComment: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: params, queryParamMap: of(convertToParamMap({})) } },
        { provide: CommunityApi, useValue: api },
        { provide: RecipeApi, useValue: { detail: () => of(recipe) } },
        { provide: SessionStore, useValue: { account } },
        { provide: MediaApi, useValue: { images: () => of([]) } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => vi.restoreAllMocks());
  it('searches and paginates the directory through native controls, then recovers a failed read', async () => {
    const fixture = TestBed.createComponent(PeoplePage);
    await settle(fixture);
    fill(fixture, 'input[type=search]', 'Ana');
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true }));
    await settle(fixture);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { q: 'Ana' } }),
    );
    api['people']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    button(fixture, 'Ver mais pessoas').click();
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('indisponível');
    button(fixture, 'Tentar novamente').click();
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('Ana');
  });
  it('selects each connection, mutual relationships and follows/unfollows using the profile controls', async () => {
    params.next(convertToParamMap({ username: 'anacozinha' }));
    const fixture = TestBed.createComponent(PeoplePage);
    await settle(fixture);
    for (const [label, connection] of [
      ['Seguindo', 'following'],
      ['Amigos', 'friends'],
      ['Seguidores', 'followers'],
    ]) {
      button(fixture, label!).click();
      await settle(fixture);
      expect(api['connections']).toHaveBeenLastCalledWith(2, connection, 1, undefined);
    }
    fixture.nativeElement.querySelector('input[type=checkbox]').click();
    await settle(fixture);
    expect(api['connections']).toHaveBeenLastCalledWith(2, 'followers', 1, 3);
    button(fixture, 'Seguir pessoa').click();
    await settle(fixture);
    expect(api['follow']).toHaveBeenLastCalledWith(2, true);
    button(fixture, 'Deixar de seguir').click();
    await settle(fixture);
    expect(api['follow']).toHaveBeenLastCalledWith(2, false);
    account.set(null);
    await settle(fixture);
    expect(fixture.nativeElement.textContent).not.toContain('Seguir pessoa');
    account.set({ id: 2 });
    await settle(fixture);
    expect(fixture.nativeElement.textContent).not.toContain('Em comum comigo');
  });
  it('paginates favorites and retries failures without mixing collections', async () => {
    const fixture = TestBed.createComponent(CollectionsPage);
    await settle(fixture);
    api['favorites']!.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    button(fixture, 'Ver mais receitas').click();
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('indisponível');
    button(fixture, 'Tentar novamente').click();
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('nat-recipe-card')).not.toBeNull();
    params.next(convertToParamMap({ ranking: 'likes' }));
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('Ainda não há receitas');
  });
  it('submits visitor feedback with its actual form controls', async () => {
    account.set(null);
    const fixture = TestBed.createComponent(ReportPage);
    await settle(fixture);
    for (const [key, value] of Object.entries({
      title: 'Sugestão',
      description: 'Uma sugestão para melhorar a busca.',
      reporter_name: 'Pessoa',
      email: 'pessoa@example.test',
    }))
      fill(fixture, `[formControlName=${key}]`, value);
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true }));
    await settle(fixture);
    expect(api['report']).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Sugestão', reporter_name: 'Pessoa' }),
    );
    expect(fixture.nativeElement.textContent).toContain('recebida');
  });
  it('clears private favorites on logout and loads only the new account collection after switching', async () => {
    const fixture = TestBed.createComponent(CollectionsPage);
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('Arroz caseiro');
    account.set(null);
    await settle(fixture);
    expect(fixture.nativeElement.textContent).not.toContain('Arroz caseiro');
    expect(api['favorites']).toHaveBeenCalledOnce();
    api['favorites']!.mockReturnValueOnce(of({ data: [], page: 1, per_page: 12 }));
    account.set({ id: 9 });
    await settle(fixture);
    expect(api['favorites']).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).not.toContain('Arroz caseiro');
    params.next(convertToParamMap({ ranking: 'likes' }));
    await settle(fixture);
    account.set(null);
    await settle(fixture);
    expect(api['rankings']).toHaveBeenCalledOnce();
  });
  it('submits reviews and comments, edits/replies/cancels, and removes explicit relationships through DOM actions', async () => {
    const fixture = TestBed.createComponent(RecipeCommunityComponent);
    fixture.componentRef.setInput('recipe', 1);
    fixture.componentRef.setInput('author', 2);
    await settle(fixture);
    for (const [label, kind, enabled] of [
      ['Curtir receita', 'likes', true],
      ['Salvar nos favoritos', 'favorites', true],
      ['Remover minha curtida', 'likes', false],
      ['Remover dos favoritos', 'favorites', false],
    ] as const) {
      button(fixture, label).click();
      await settle(fixture);
      expect(api['relation']).toHaveBeenLastCalledWith(kind, 1, enabled);
    }
    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    select.selectedIndex = 2;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.nativeElement.querySelector('input[name=madeIt]').click();
    fill(fixture, 'textarea[name=review]', ' Ficou bom ');
    button(fixture, 'Salvar minha avaliação').click();
    await settle(fixture);
    expect(api['rate']).toHaveBeenLastCalledWith(1, 3, true, 'Ficou bom');
    button(fixture, 'Remover minha avaliação').click();
    await settle(fixture);
    expect(api['removeRating']).toHaveBeenCalledWith(1);
    button(fixture, 'Responder').click();
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('Responder comentário #1');
    fill(fixture, 'textarea[name=description]', 'Resposta');
    await settle(fixture);
    button(fixture, 'Comentar').click();
    await settle(fixture);
    expect(api['comment']).toHaveBeenLastCalledWith(1, 'Resposta', 1, undefined);
    button(fixture, 'Editar').click();
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('textarea[name=description]').value).toBe('Muito bom!');
    button(fixture, 'Cancelar').click();
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('textarea[name=description]').value).toBe('');
    button(fixture, 'Editar').click();
    await settle(fixture);
    fill(fixture, 'textarea[name=description]', 'Ajustado');
    await settle(fixture);
    button(fixture, 'Salvar comentário').click();
    await settle(fixture);
    expect(api['comment']).toHaveBeenLastCalledWith(1, 'Ajustado', null, 1);
    button(fixture, 'Excluir').click();
    await settle(fixture);
    expect(api['removeComment']).toHaveBeenCalledWith(1, 1);
    api['comments']!.mockReturnValueOnce(
      of({ data: [{ ...comment, id: 2, parent_id: 1 }], meta: { page: 2, per_page: 20, has_more: false } }),
    );
    button(fixture, 'Carregar mais comentários').click();
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('Resposta ao comentário #1');
    api['ratings']!.mockReturnValueOnce(
      of({
        data: [{ ...rating, id: 2, author_id: 5, made_it: false, description: null }],
        page: 2,
        per_page: 20,
      }),
    );
    button(fixture, 'Ver mais avaliações').click();
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('Pessoa #5');
    account.set(null);
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('Entre na sua conta');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
});
