import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
  imports: [FormsModule, RouterLink, ButtonDirective, NoticeComponent, ImageGalleryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="people">
    @if (profile(); as person) {
      <p class="eyebrow">COZINHA DA COMUNIDADE</p>
      <h1>{{ person.name }}</h1>
      <p>{{ person.username }}</p>
      <nat-image-gallery kind="users" [target]="person.id" [editable]="session.account()?.id === person.id" />
      <p>
        <a routerLink="/recipes" [queryParams]="{ author_id: person.id }"
          >Ver receitas de {{ person.name }}</a
        >
      </p>
      @if (session.account() && session.account()?.id !== person.id) {
        <div class="actions">
          <button natButton (click)="follow(true)" [disabled]="busy()">Seguir pessoa</button
          ><button natButton tone="secondary" (click)="follow(false)" [disabled]="busy()">
            Deixar de seguir
          </button>
        </div>
      }
      <div class="actions" aria-label="Relações">
        <button
          natButton
          [tone]="connection === 'followers' ? 'primary' : 'secondary'"
          (click)="selectConnection('followers')"
        >
          Seguidores</button
        ><button
          natButton
          [tone]="connection === 'following' ? 'primary' : 'secondary'"
          (click)="selectConnection('following')"
        >
          Seguindo</button
        ><button
          natButton
          [tone]="connection === 'friends' ? 'primary' : 'secondary'"
          (click)="selectConnection('friends')"
        >
          Amigos
        </button>
        @if (session.account() && session.account()?.id !== person.id) {
          <label
            ><input type="checkbox" [(ngModel)]="mutual" (ngModelChange)="reload()" /> Em comum comigo</label
          >
        }
      </div>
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
      <nat-notice [message]="error()"
        ><button natButton tone="secondary" (click)="reload()">Tentar novamente</button></nat-notice
      >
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
    } @else if (!people().length && !error()) {
      <p>Ainda não há pessoas nesta seleção.</p>
    }
    @if (hasMore()) {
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
  private generation = 0;
  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(takeUntilDestroyed())
      .subscribe(([params, query]) => {
        this.username = params.get('username') ?? '';
        this.query = query.get('q') ?? '';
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
    this.people.set([]);
    this.hasMore.set(false);
    void this.load();
  }
  more(): void {
    if (!this.busy() && this.hasMore()) {
      this.page++;
      void this.load();
    }
  }
  private async load(): Promise<void> {
    const generation = ++this.generation;
    this.busy.set(true);
    this.error.set('');
    try {
      if (this.username) {
        const person = await firstValueFrom(this.api.profile(this.username));
        if (generation !== this.generation) return;
        this.profile.set(person);
        const result = await firstValueFrom(
          this.api.connections(
            person.id,
            this.connection,
            this.page,
            this.mutual ? this.session.account()?.id : undefined,
          ),
        );
        if (generation !== this.generation) return;
        this.people.update((items) => (this.page === 1 ? result.data : [...items, ...result.data]));
        this.hasMore.set(result.data.length === result.per_page);
      } else {
        const result = await firstValueFrom(this.api.people(this.query, this.page));
        if (generation !== this.generation) return;
        this.people.update((items) => (result.meta.page === 1 ? result.data : [...items, ...result.data]));
        this.hasMore.set(result.meta.has_more);
      }
    } catch (error) {
      if (generation === this.generation) this.error.set(toApiProblem(error).message);
    } finally {
      if (generation === this.generation) this.busy.set(false);
    }
  }
  async follow(enabled: boolean): Promise<void> {
    const person = this.profile();
    if (!person || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.follow(person.id, enabled);
      this.message.set(enabled ? 'Você agora segue esta pessoa.' : 'Você deixou de seguir esta pessoa.');
    } catch (error) {
      this.error.set(toApiProblem(error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
