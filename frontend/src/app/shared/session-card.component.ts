import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../core/models';
import { SeatIndicatorComponent } from './seat-indicator.component';
import { SeatsLeftPipe } from './seats-left.pipe';

@Component({
  selector: 'app-session-card',
  imports: [DatePipe, RouterLink, SeatIndicatorComponent, SeatsLeftPipe],
  template: `
    <article class="card">
      @if (canFavorite) { <button class="favorite-toggle" [class.selected]="favorite" (click)="favoriteClick.emit(session)" [attr.aria-label]="favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'" [attr.aria-pressed]="favorite">{{ favorite ? '★' : '☆' }}</button> }
      <span class="badge">{{ session.category }}</span>
      <span class="badge badge-dark">{{ levelLabel }}</span>
      <span class="badge">{{ formatLabel }}</span>
      <span class="badge" [class]="'badge ' + session.status">{{ statusLabel }}</span>
      <h3>{{ session.title }}</h3>
      <p class="meta">📅 {{ session.startDate | date: 'dd/MM/yyyy HH:mm' }} · 📍 {{ session.location }}</p>
      @if (session.trainer) { <p class="meta">👤 {{ session.trainer.name }}</p> }
      <app-seat-indicator [capacity]="session.capacity" [registered]="session.registeredCount" />
      <p class="meta"><strong>{{ session | seatsLeft }}</strong></p>
      <div class="actions">
        <a class="btn ghost small" [routerLink]="['/sessions', session.id]">Détails</a>
        @if (canRegister && session.status === 'open') {
          <button class="btn small" (click)="registerClick.emit(session)">S'inscrire</button>
        }
      </div>
    </article>`,
})
export class SessionCardComponent {
  @Input({ required: true }) session!: Session;
  @Input() canRegister = true;
  @Input() canFavorite = false;
  @Input() favorite = false;
  @Output() registerClick = new EventEmitter<Session>();
  @Output() favoriteClick = new EventEmitter<Session>();
  get statusLabel() {
    return { open: 'Ouverte', full: 'Complète', cancelled: 'Annulée' }[this.session.status];
  }
  get levelLabel() { return ({ beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' } as Record<string, string>)[this.session.level ?? 'beginner'] ?? this.session.level; }
  get formatLabel() { return ({ 'in-person': 'Présentiel', online: 'En ligne', hybrid: 'Hybride' } as Record<string, string>)[this.session.format ?? 'in-person']; }
}
