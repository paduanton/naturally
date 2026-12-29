import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { appendPage } from '../../../core/append-page';
import { RECIPES_ONLY } from '../../../core/runtime-config';
import { RetryGate } from '../../../core/retry-gate';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, firstValueFrom } from 'rxjs';
import { CommunityApi } from '../data-access/community-api';
import { Person } from '../domain/community';
import { SessionStore } from '../../identity/application/session-store';
import { toApiProblem } from '../../../core/api-problem';
import { ButtonDirective } from '../../../shared/ui/atoms/button.directive';
import { NoticeComponent } from '../../../shared/ui/molecules/notice.component';
import { ImageGalleryComponent } from '../../media/presentation/image-gallery.component';
@Component({
  selector: 'nat-people-page',
  providers: [RetryGate],
  imports: [FormsModule, RouterLink, ButtonDirective, NoticeComponent, ImageGalleryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="people">
    @if (profile(); as person) {
      <p class="eyebrow">COZINHA DA COMUNIDADE</p>
      <h1>{{ person.name }}</h1>
      <p>{{ person.username }}</p>
      @if (!recipesOnly) {
        <nat-image-gallery
          kind="users"
          [target]="person.id"
          [editable]="session.account()?.id === person.id"
        />
      }
      <p>
        <a routerLink="/recipes" [queryParams]="{ author_id: person.id }"
          >Ver receitas de {{ person.name }}</a
        >
      </p>
      @if (!recipesOnly) {
        @if (session.account() && session.account()?.id !== person.id) {
          <div class="actions">
            <button natButton (click)="follow(true)" [disabled]="busy() || gate.blocked() || readFailed()">
              Seguir pessoa</button
            ><button
              natButton
              tone="secondary"
              (click)="follow(false)"
              [disabled]="busy() || gate.blocked() || readFailed()"
            >
              Deixar de seguir
            </button>
          </div>
        }
        <div class="actions" role="group" aria-label="Relações">
          <button
            natButton
            [tone]="connection === 'followers' ? 'primary' : 'secondary'"
            [attr.aria-pressed]="connection === 'followers'"
            (click)="selectConnection('followers')"
          >
            Seguidores</button
          ><button
            natButton
            [tone]="connection === 'following' ? 'primary' : 'secondary'"
            [attr.aria-pressed]="connection === 'following'"
            (click)="selectConnection('following')"
          >
            Seguindo</button
          ><button
            natButton
            [tone]="connection === 'friends' ? 'primary' : 'secondary'"
            [attr.aria-pressed]="connection === 'friends'"
            (click)="selectConnection('friends')"
          >
            Amigos
          </button>
          @if (session.account() && session.account()?.id !== person.id) {
            <label
              ><input type="checkbox" [(ngModel)]="mutual" (ngModelChange)="reload()" /> Em comum
              comigo</label
            >
          }
        </div>
      }
    } @else if (!username) {
      <p class="eyebrow">BOAS RECEITAS COMEÇAM COM PESSOAS</p>
      <h1>Conheça outras cozinhas</h1>
      <form (ngSubmit)="search()">
        <label
          >Buscar pessoas<input
            type="search"
            [(ngModel)]="query"
            name="query"
            maxlength="100"
            placeholder="Nome ou usuário" /></label
        ><button natButton>Buscar</button>
      </form>
    }
    @if (message()) {
      <p role="status">{{ message() }}</p>
    }
    @if (error()) {
      <nat-notice [message]="error()">
        @if (readFailed()) {
          <button natButton tone="secondary" [disabled]="gate.blocked()" (click)="retry()">
            Tentar novamente
          </button>
        }
      </nat-notice>
    }
    <ul class="cards">
      @for (person of people(); track person.id) {
        <li>
          <a [routerLink]="['/people', person.username]"
            ><strong>{{ person.name }}</strong
            ><span>{{ person.username }}</span></a
          >
        </li>
      }
    </ul>
    @if (busy()) {
      <p role="status">Buscando pessoas…</p>
    } @else if (!people().length && !error() && !(recipesOnly && username)) {
      <p>Ainda não há pessoas nesta seleção.</p>
    }
    @if (hasMore() && !readFailed()) {
      <button natButton tone="secondary" (click)="more()" [disabled]="busy()">Ver mais pessoas</button>
    }
  </section>`,
  styles: `
    .people {
      max-width: 900px;
      margin: auto;
    }
    h1 {
      font: clamp(2rem, 4vw, 3rem) var(--font-editorial);
    }
    form {
      display: flex;
      align-items: end;
      gap: 1rem;
      max-width: 650px;
    }
    label {
      display: grid;
      gap: 0.5rem;
      flex: 1;
    }
    .actions {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
      margin: 1.5rem 0;
    }
    .actions label {
      display: flex;
      align-items: center;
      flex: auto;
    }
    .actions input {
      width: auto;
    }
    .cards {
      list-style: none;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
    }
    .cards a {
      overflow-wrap: anywhere;
      display: grid;
      padding: 1.5rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 1rem;
      text-decoration: none;
    }
    .cards span {
      font-size: 0.85rem;
      color: var(--text-muted);
    }
    @media (max-width: 650px) {
      .cards {
        grid-template-columns: 1fr;
      }
      form {
        flex-direction: column;
        align-items: stretch;
      }
    }
  `,
})
export class PeoplePage {
  readonly recipesOnly = inject(RECIPES_ONLY);
  readonly gate = inject(RetryGate);
  readonly readFailed = signal(false);
  private readonly api = inject(CommunityApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly session = inject(SessionStore);
  readonly profile = signal<Person | null>(null);
  readonly people = signal<Person[]>([]);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly hasMore = signal(false);
  username = '';
  query = '';
  connection: 'followers' | 'following' | 'friends' = 'followers';
  mutual = false;
  private page = 1;
  private submitted = '';
  private generation = 0;
  constructor() {
    let owner = this.session.account()?.id;
    effect(() => {
      const next = this.session.account()?.id;
      if (owner === next) return;
      owner = next;
      untracked(() => {
        this.mutual = false;
        this.reload();
      });
    });
    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(takeUntilDestroyed())
      .subscribe(([params, query]) => {
        this.username = params.get('username') ?? '';
        this.query = query.get('q') ?? '';
        this.submitted = this.query;
        this.mutual = false;
        this.connection = 'followers';
        this.profile.set(null);
        this.reload();
      });
  }
  search() {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.query },
      replaceUrl: true,
    });
  }
  selectConnection(value: 'followers' | 'following' | 'friends'): void {
    this.connection = value;
    this.reload();
  }
  reload(): void {
    this.page = 1;
    this.message.set('');
    this.people.set([]);
    this.hasMore.set(false);
    void this.load();
  }
  more(): void {
    if (!this.busy() && this.hasMore() && !this.readFailed()) void this.load();
  }
  retry(): void {
    if (this.readFailed() && !this.gate.blocked()) void this.load();
  }
  private async load(): Promise<void> {
    const generation = ++this.generation;
    this.readFailed.set(false);
    this.busy.set(true);
    this.error.set('');
    try {
      if (this.username) {
        const person = this.profile() ?? (await firstValueFrom(this.api.profile(this.username)));
        if (generation !== this.generation) return;
        this.profile.set(person);
        if (this.recipesOnly) return;
        const result = await firstValueFrom(
          this.api.connections(
            person.id,
            this.connection,
            this.page,
            this.mutual ? this.session.account()?.id : undefined,
          ),
        );
        if (generation !== this.generation) return;
        this.people.update((items) => appendPage(items, result.data));
        this.hasMore.set(result.data.length === result.per_page);
      } else {
        const result = await firstValueFrom(this.api.people(this.submitted, this.page));
        if (generation !== this.generation) return;
        this.people.update((items) => appendPage(items, result.data));
        this.hasMore.set(result.meta.has_more);
      }
      this.page++;
    } catch (error) {
      if (generation !== this.generation) return;
      const problem = toApiProblem(error);
      this.readFailed.set(true);
      this.gate.accept(problem);
      this.error.set(problem.message);
    } finally {
      if (generation === this.generation) this.busy.set(false);
    }
  }
  async follow(enabled: boolean): Promise<void> {
    const person = this.profile();
    if (!person || this.busy() || this.gate.blocked() || this.readFailed()) return;
    const generation = this.generation;
    this.busy.set(true);
    this.message.set('');
    this.error.set('');
    try {
      await this.api.follow(person.id, enabled);
      if (generation !== this.generation) return;
      this.message.set(enabled ? 'Você agora segue esta pessoa.' : 'Você deixou de seguir esta pessoa.');
    } catch (error) {
      if (generation !== this.generation) return;
      const problem = toApiProblem(error);
      this.gate.accept(problem);
      this.error.set(problem.message);
    } finally {
      if (generation === this.generation) this.busy.set(false);
    }
  }
}
