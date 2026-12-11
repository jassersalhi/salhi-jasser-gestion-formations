import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { SessionService } from '../core/data.services';
import { Session } from '../core/models';
import { SessionCardComponent } from '../shared/session-card.component';

@Component({ selector: 'app-home', imports: [RouterLink, SessionCardComponent], template: `
  <section class="home-hero"><div><span class="eyebrow">Google Developer Groups · communauté, code, partage</span><h1>{{ auth.user()?.name ? 'Bienvenue, ' + auth.user()?.name : 'La tech se découvre ensemble.' }}</h1><p>Rejoignez les ateliers, talks et rencontres tech de votre communauté GDG.</p><div class="actions"><a class="btn" routerLink="/sessions">Explorer les sessions</a><a class="btn hero-secondary" routerLink="/calendar">Voir le calendrier</a></div></div><div class="hero-orbit" aria-hidden="true"><span>G</span></div></section>
  <section class="home-stats"><article><strong>{{ upcoming().length }}</strong><span>prochains événements</span></article><article><strong>{{ categories().length }}</strong><span>domaines tech</span></article><article><strong>{{ totalSeats() }}</strong><span>places encore disponibles</span></article></section>
  <section class="home-section"><div class="section-heading"><div><span class="eyebrow">À ne pas manquer</span><h2>Prochains événements</h2></div><a routerLink="/calendar">Tout le calendrier →</a></div>
    @if (upcoming().length) { <div class="grid">@for (session of upcoming().slice(0, 3); track session.id) { <app-session-card [session]="session" [canRegister]="false" /> }</div> }
    @else { <p class="empty">Les prochaines sessions arrivent bientôt. Revenez nous voir !</p> }
  </section>
  <section class="home-bottom"><div><span class="eyebrow">Votre communauté GDG</span><h2>Apprenez. Partagez. Construisez.</h2><p>Suivez un parcours, réservez votre place et retrouvez vos ressources après chaque événement.</p></div><div class="actions"><a class="btn" routerLink="/paths">Découvrir les parcours</a><a class="btn ghost" routerLink="/sessions">Toutes les sessions</a></div></section>` })
export class HomeComponent implements OnInit {
  auth = inject(AuthService); private api = inject(SessionService); sessions = signal<Session[]>([]);
  upcoming = computed(() => this.sessions().filter((session) => session.status !== 'cancelled' && new Date(session.startDate) >= new Date()).sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate)));
  categories = computed(() => [...new Set(this.upcoming().map((session) => session.category))]);
  totalSeats = computed(() => this.upcoming().reduce((sum, session) => sum + session.seatsLeft, 0));
  ngOnInit() { this.api.list().subscribe((sessions) => this.sessions.set(sessions)); }
}
