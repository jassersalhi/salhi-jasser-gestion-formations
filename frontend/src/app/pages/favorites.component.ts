import { Component, inject, OnInit, signal } from '@angular/core';
import { SessionCardComponent } from '../shared/session-card.component';
import { CommunityService } from '../core/data.services';
import { Session } from '../core/models';
import { NotificationService } from '../core/notification.service';

@Component({ selector: 'app-favorites', imports: [SessionCardComponent], template: `
  <section class="calendar-hero"><span class="eyebrow">À garder en vue</span><h1>Mes sessions favorites</h1><p>Retrouvez ici les événements que vous souhaitez suivre.</p></section>
  @if (sessions().length) { <div class="grid">@for (session of sessions(); track session.id) { <app-session-card [session]="session" [canRegister]="false" [canFavorite]="true" [favorite]="true" (favoriteClick)="remove(session)" /> }</div> }
  @else { <p class="empty">Aucun favori pour le moment. Ajoutez une session depuis le catalogue.</p> }` })
export class FavoritesComponent implements OnInit {
  private api = inject(CommunityService); private notif = inject(NotificationService); sessions = signal<Session[]>([]);
  ngOnInit() { this.load(); }
  load() { this.api.favorites().subscribe((items) => this.sessions.set(items)); }
  remove(session: Session) { this.api.removeFavorite(session.id).subscribe(() => { this.notif.success('Session retirée des favoris.'); this.load(); }); }
}
