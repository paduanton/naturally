import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { RecipePreparationComponent } from '../app/features/recipes/presentation/recipe-preparation.component';
import { RecipeEditorPage } from '../app/features/recipes/presentation/recipe-editor.page';
import { RecipeDirectoryPage } from '../app/features/recipes/presentation/recipe-directory.page';
import { RecipeApi } from '../app/features/recipes/data-access/recipe-api';
import { SessionStore } from '../app/features/identity/application/session-store';

describe('preparation checklist', () => {
  it('marks ingredients and steps independently, supports easier reading and clears the list for a different recipe', () => {
    const fixture = TestBed.createComponent(RecipePreparationComponent);
    const recipe = {
      ingredients: [{ measure: '1 kg', description: 'Arroz' }],
      instructions: [{ description: 'Cozinhe.' }],
    };
    fixture.componentRef.setInput('recipe', recipe);
    fixture.detectChanges();
    const view: HTMLElement = fixture.nativeElement;
    const items = view.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    items[0].click();
    items[1].click();
    fixture.detectChanges();
    expect(view.querySelector('progress')?.value).toBe(2);
    expect(view.textContent).toContain('Tudo pronto');
    items[0].click();
    fixture.detectChanges();
    expect(view.querySelector('progress')?.value).toBe(1);
    expect(items[1].checked).toBe(true);
    const reading = view.querySelector<HTMLButtonElement>('[aria-pressed]')!;
    reading.click();
    fixture.detectChanges();
    expect(reading.getAttribute('aria-pressed')).toBe('true');
    view.querySelector<HTMLButtonElement>('.reset')!.click();
    fixture.detectChanges();
    expect(items[1].checked).toBe(false);
    items[0].click();
    fixture.componentRef.setInput('recipe', { ...recipe, instructions: [] });
    fixture.detectChanges();
    expect(view.querySelector('progress')?.value).toBe(0);
    expect(view.textContent).toContain('ainda não foi adicionado');
    fixture.componentRef.setInput('recipe', { ingredients: [], instructions: [] });
    fixture.detectChanges();
    expect(view.querySelector('progress')).toBeNull();
  });
});

describe('recipe editing and discovery', () => {
  const api = {
    list: vi.fn(),
    detail: vi.fn(),
    options: vi.fn(),
    create: vi.fn(),
    ingredients: vi.fn(),
    instructions: vi.fn(),
    tags: vi.fn(),
  };
  let route: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  beforeEach(() => {
    route = new BehaviorSubject(convertToParamMap({}));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: RecipeApi, useValue: api },
        { provide: SessionStore, useValue: { account: () => ({ id: 2 }) } },
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: route, snapshot: { paramMap: convertToParamMap({}) } },
        },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    api.options.mockReturnValue(of(['other']));
    api.list.mockReturnValue(of({ data: [], meta: { page: 1, has_more: false } }));
    api.create.mockResolvedValue({ id: 12 });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });
  it('moves both collections, previews without posting and submits exactly the displayed order', async () => {
    const fixture = TestBed.createComponent(RecipeEditorPage);
    const page = fixture.componentInstance;
    const view: HTMLElement = fixture.nativeElement;
    const click = (label: string) => {
      view.querySelector<HTMLButtonElement>('[aria-label="' + label + '"]')!.click();
      fixture.detectChanges();
    };
    fixture.detectChanges();
    const closing = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    expect(closing()).toBe(true);
    page.addIngredient();
    page.addInstruction();
    page.form.patchValue({
      title: 'Sopa',
      description: 'Para o jantar.',
      minutes: 90,
      ingredients: [
        { measure: '1', description: 'Cebola' },
        { measure: '2', description: 'Batatas' },
      ],
      instructions: [{ description: 'Cozinhar' }, { description: 'Cortar' }],
    });
    fixture.detectChanges();
    expect(closing()).toBe(false);
    click('Subir ingrediente 1');
    click('Descer passo 2');
    expect(page.ingredients.at(0).value.description).toBe('Cebola');
    expect(page.instructions.at(1).value.description).toBe('Cortar');
    click('Descer ingrediente 1');
    click('Subir passo 2');
    expect(page.ingredients.at(0).value.description).toBe('Batatas');
    expect(page.instructions.at(0).value.description).toBe('Cortar');
    const first = view.querySelector<HTMLInputElement>('.ingredient input[formControlName=description]')!;
    expect(first.value).toBe('Batatas');
    first.value = 'Batatas pequenas';
    first.dispatchEvent(new Event('input', { bubbles: true }));
    const dialog = view.querySelector('dialog')!;
    dialog.showModal = vi.fn();
    dialog.close = vi.fn();
    view.querySelector<HTMLButtonElement>('[aria-haspopup=dialog]')!.click();
    fixture.detectChanges();
    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(dialog.textContent).toContain('1 h 30 min');
    expect(dialog.querySelector('li')?.textContent).toContain('Batatas pequenas');
    expect(api.create).not.toHaveBeenCalled();
    dialog.querySelector('button')!.click();
    expect(dialog.close).toHaveBeenCalledOnce();
    dialog.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(dialog.querySelector('li')).toBeNull();
    await page.save();
    expect(api.ingredients).toHaveBeenCalledWith(12, [
      { measure: '2', description: 'Batatas pequenas' },
      { measure: '1', description: 'Cebola' },
    ]);
    expect(api.instructions).toHaveBeenCalledWith(12, [
      { description: 'Cortar' },
      { description: 'Cozinhar' },
    ]);
    expect(closing()).toBe(true);
  });
  it('does not allow a failed load to overwrite an existing recipe', async () => {
    TestBed.inject(ActivatedRoute).snapshot.paramMap.get = () => '5';
    api.detail.mockReturnValue(throwError(() => new Error('loading error')));
    const fixture = TestBed.createComponent(RecipeEditorPage);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[type=submit]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Tentar carregar a receita');
    await fixture.componentInstance.save();
    expect(api.create).not.toHaveBeenCalled();
  });
  it('displays active URL filters and allows clearing one or all while preserving tag and author during search', () => {
    route.next(
      convertToParamMap({
        q: 'alho',
        category: 'other',
        meal_type: 'other',
        sort: 'title',
        author_id: '9',
        tag: 'rápido',
      }),
    );
    const fixture = TestBed.createComponent(RecipeDirectoryPage);
    fixture.detectChanges();
    const view: HTMLElement = fixture.nativeElement;
    const navigate = TestBed.inject(Router).navigate;
    expect(view.querySelectorAll('.chips button').length).toBe(7);
    expect(view.textContent).toContain('#rápido');
    void fixture.componentInstance.search();
    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: expect.objectContaining({ tag: 'rápido', author_id: 9 }) }),
    );
    view.querySelector<HTMLButtonElement>('[aria-label="Remover filtro #rápido"]')!.click();
    expect(navigate).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ queryParams: expect.objectContaining({ tag: null, author_id: 9 }) }),
    );
    view.querySelector<HTMLButtonElement>('.chips .clear')!.click();
    expect(navigate).toHaveBeenLastCalledWith([], expect.objectContaining({ queryParams: {} }));
    route.next(convertToParamMap({}));
    fixture.detectChanges();
    expect(view.querySelector('.chips')).toBeNull();
  });
});
