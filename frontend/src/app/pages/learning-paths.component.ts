import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CommunityService, SessionService } from '../core/data.services';
import { LearningPath, Session } from '../core/models';
import { NotificationService } from '../core/notification.service';

@Component({ selector: 'app-learning-paths', imports: [FormsModule, DatePipe, RouterLink], template: `
  <section class="calendar-hero"><span class="eyebrow">Apprendre par étapes</span><h1>Parcours GDG</h1><p>Des ateliers complémentaires pour progresser sur un thème tech.</p></section>
  @if (auth.isAdmin()) { <form class="card path-form" (ngSubmit)="create()"><h2>Créer un parcours</h2><label for="path-title">Nom du parcours</label><input id="path-title" name="title" [(ngModel)]="title" required minlength="3" /><label for="path-description">Description</label><textarea id="path-description" name="description" [(ngModel)]="description"></textarea><label>Sessions à inclure</label><div class="path-options">@for (s of sessions(); track s.id) { <label><input type="checkbox" [checked]="selected().includes(s.id)" (change)="toggle(s.id)" /> {{ s.title }}</label> }</div><button class="btn" [disabled]="!title.trim() || !selected().length">Publier le parcours</button></form> }
  <div class="path-list">@for (path of paths(); track path.id) { <article class="card path-card"><span class="badge">{{ path.sessions.length }} étapes</span><h2>{{ path.title }}</h2><p>{{ path.description }}</p><ol>@for (item of path.sessions; track item.id) { <li><a [routerLink]="['/sessions', item.sessionId]">{{ item.session.title }}</a><span>{{ item.session.category }} · {{ item.session.startDate | date:'dd/MM/yyyy' }}</span></li> }</ol></article> } @empty { <p class="empty">Aucun parcours publié pour l’instant.</p> }</div>` })
export class LearningPathsComponent implements OnInit {
  private api = inject(CommunityService); private sessionApi = inject(SessionService); private notif = inject(NotificationService);
  auth = inject(AuthService); paths = signal<LearningPath[]>([]); sessions = signal<Session[]>([]); selected = signal<number[]>([]); title = ''; description = '';
  ngOnInit() { this.load(); this.sessionApi.list().subscribe((sessions) => this.sessions.set(sessions)); }
  load() { this.api.paths().subscribe((paths) => this.paths.set(paths)); }
  toggle(id: number) { this.selected.update((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]); }
  create() { this.api.createPath({ title: this.title, description: this.description, sessionIds: this.selected() }).subscribe(() => { this.title = ''; this.description = ''; this.selected.set([]); this.notif.success('Parcours publié.'); this.load(); }); }
}
