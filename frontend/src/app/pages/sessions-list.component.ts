import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Session } from '../core/models';
import { NotificationService } from '../core/notification.service';
import { CommunityService, RegistrationService, SessionService } from '../core/data.services';
import { SessionCardComponent } from '../shared/session-card.component';

@Component({
  selector: 'app-sessions-list',
  imports: [SessionCardComponent],
  template: `
    <div class="catalog-intro"><span class="eyebrow">Google Developer Groups · Communauté &amp; partage</span><h1>Apprenons et construisons ensemble.</h1><p class="intro-copy">Découvrez les ateliers et rencontres tech proposés par votre communauté GDG.</p></div>
    <div class="filters">
      <input type="search" placeholder="🔎 Rechercher…" [value]="search()" (input)="search.set($any($event.target).value)" />
      <select [value]="category()" (change)="category.set($any($event.target).value)">
        <option value="">Toutes les catégories</option>
        @for (c of categories(); track c) { <option [value]="c">{{ c }}</option> }
      </select>
      <select aria-label="Niveau" [value]="level()" (change)="level.set($any($event.target).value)"><option value="">Tous les niveaux</option><option value="beginner">Débutant</option><option value="intermediate">Intermédiaire</option><option value="advanced">Avancé</option></select>
      <select aria-label="Format" [value]="format()" (change)="format.set($any($event.target).value)"><option value="">Tous les formats</option><option value="in-person">Présentiel</option><option value="online">En ligne</option><option value="hybrid">Hybride</option></select>
      <input aria-label="À partir du" type="date" [value]="fromDate()" (change)="fromDate.set($any($event.target).value)" />
      <label style="margin:0;display:flex;gap:6px;align-items:center">
        <input type="checkbox" [checked]="onlyAvailable()" (change)="onlyAvailable.set($any($event.target).checked)" /> Places disponibles
      </label>
      <span class="meta">{{ filtered().length }} résultat(s)</span>
    </div>
    @if (loading()) {
      <p class="empty">Chargement…</p>
    } @else if (filtered().length === 0) {
      <p class="empty">Aucune session ne correspond à votre recherche.</p>
    } @else {
      <div class="grid">
        @for (s of filtered(); track s.id) {
          <app-session-card [session]="s" [canRegister]="!auth.isAdmin()" [canFavorite]="auth.isLoggedIn() && !auth.isAdmin()" [favorite]="favoriteIds().includes(s.id)" (favoriteClick)="toggleFavorite($event)" (registerClick)="onRegister($event)" />
        }
      </div>
    }`,
})
export class SessionsListComponent implements OnInit {
  private api = inject(SessionService);
  private community = inject(CommunityService);
  private regApi = inject(RegistrationService);
  private router = inject(Router);
  private notif = inject(NotificationService);
  auth = inject(AuthService);

  sessions = signal<Session[]>([]);
  loading = signal(true);
  search = signal('');
  category = signal('');
  onlyAvailable = signal(false);
  favoriteIds = signal<number[]>([]);
  level = signal('');
  format = signal('');
  fromDate = signal('');

  categories = computed(() => [...new Set(this.sessions().map((s) => s.category))].sort());
  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.sessions().filter(
      (s) =>
        (!q || `${s.title} ${s.description}`.toLowerCase().includes(q)) &&
        (!this.category() || s.category === this.category()) &&
        (!this.level() || (s.level ?? 'beginner') === this.level()) &&
        (!this.format() || (s.format ?? 'in-person') === this.format()) &&
        (!this.fromDate() || s.startDate.slice(0, 10) >= this.fromDate()) &&
        (!this.onlyAvailable() || s.status === 'open'),
    );
  });

  ngOnInit() { this.load(); if (this.auth.isLoggedIn() && !this.auth.isAdmin()) this.loadFavorites(); }

  loadFavorites() { this.community.favorites().subscribe((items) => this.favoriteIds.set(items.map((item) => item.id))); }
  toggleFavorite(session: Session) {
    const wasFavorite = this.favoriteIds().includes(session.id);
    const request = wasFavorite ? this.community.removeFavorite(session.id) : this.community.addFavorite(session.id);
    request.subscribe(() => { this.loadFavorites(); this.notif.success(wasFavorite ? 'Retiré des favoris.' : 'Ajouté aux favoris.'); });
  }

  load() {
    this.api.list().subscribe({
      next: (s) => { this.sessions.set(s); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  onRegister(s: Session) {
    if (!this.auth.isLoggedIn()) { this.router.navigate(['/login']); return; }
    this.regApi.register(s.id).subscribe({
      next: () => { this.notif.success(`Inscription confirmée : ${s.title}`); this.load(); },
      error: () => this.load(),
    });
  }
}
