import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { CommunityService } from '../core/data.services';
import { UserNotification } from '../core/models';
import { RouterLink } from '@angular/router';

@Component({ selector: 'app-notifications', imports: [DatePipe, RouterLink], template: `
  <section class="calendar-hero"><span class="eyebrow">Restez au courant</span><h1>Notifications</h1><p>Confirmations, changements de session et places libérées.</p></section>
  @for (item of items(); track item.id) { <article class="notification-row" [class.unread]="!item.isRead"><div><span class="badge">{{ item.type === 'registration-confirmed' ? 'Inscription' : item.type === 'waitlist-promoted' ? 'Place libérée' : item.type === 'session-cancelled' ? 'Annulation' : 'Mise à jour' }}</span><p>{{ item.message }}</p><small>{{ item.createdAt | date:'dd/MM/yyyy HH:mm' }}</small>@if (item.sessionId) { <a class="notification-link" [routerLink]="['/sessions', item.sessionId]">Ouvrir la session →</a> }</div>@if (!item.isRead) { <button class="btn small ghost" (click)="read(item)">Marquer comme lu</button> }</article> } @empty { <p class="empty">Vous êtes à jour : aucune notification.</p> }` })
export class NotificationsComponent implements OnInit {
  private api = inject(CommunityService); items = signal<UserNotification[]>([]);
  ngOnInit() { this.load(); } load() { this.api.notifications().subscribe((items) => this.items.set(items)); }
  read(item: UserNotification) { this.api.markRead(item.id).subscribe(() => this.items.update((items) => items.map((n) => n.id === item.id ? { ...n, isRead: true } : n))); }
}
