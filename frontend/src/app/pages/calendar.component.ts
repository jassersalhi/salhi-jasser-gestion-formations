import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../core/models';
import { SessionService } from '../core/data.services';

@Component({
  selector: 'app-calendar',
  imports: [DatePipe, RouterLink],
  template: `
    <section class="calendar-hero"><span class="eyebrow">Planifiez votre prochain rendez-vous tech</span><h1>Calendrier GDG</h1><p>Ateliers, talks et rencontres de la communauté, réunis au même endroit.</p></section>
    <section class="calendar-panel">
      <div class="calendar-toolbar"><button class="btn ghost" (click)="shiftMonth(-1)" aria-label="Mois précédent">←</button><h2>{{ monthLabel() }}</h2><button class="btn ghost" (click)="shiftMonth(1)" aria-label="Mois suivant">→</button></div>
      <div class="calendar-grid calendar-weekdays">@for (day of weekdays; track day) { <div>{{ day }}</div> }</div>
      <div class="calendar-grid">
        @for (day of calendarDays(); track $index) {
          <button class="calendar-day" [class.outside]="day === null" [class.today]="day === todayDay()" [class.has-events]="day !== null && sessionsForDay(day).length > 0" [disabled]="day === null" (click)="day && selectDay(day)">
            @if (day !== null) { <span>{{ day }}</span>@if (sessionsForDay(day).length) { <i>{{ sessionsForDay(day).length }} session(s)</i> } }
          </button>
        }
      </div>
    </section>
    <section class="calendar-events">
      <h2>{{ selectedLabel() }}</h2>
      @if (selectedSessions().length) {
        @for (session of selectedSessions(); track session.id) {
          <article class="event-row"><div class="event-time">{{ session.startDate | date:'HH:mm' }}<span>{{ session.endDate | date:'HH:mm' }}</span></div><div class="event-color"></div><div class="event-info"><span class="badge">{{ session.category }}</span><h3><a [routerLink]="['/sessions', session.id]">{{ session.title }}</a></h3><p>{{ session.location }} · {{ session.trainer?.name || 'Communauté GDG' }}</p></div><a class="btn small" [routerLink]="['/sessions', session.id]">Voir la session</a></article>
        }
      } @else { <p class="empty">Aucun événement à cette date. Choisissez un autre jour ou explorez <a routerLink="/sessions">le catalogue</a>.</p> }
    </section>`,
})
export class CalendarComponent implements OnInit {
  private api = inject(SessionService);
  private month = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  selectedDay = signal(new Date().getDate());
  sessions = signal<Session[]>([]);
  weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  monthLabel = computed(() => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(this.month()));
  calendarDays = computed(() => {
    const date = this.month();
    const offset = (new Date(date.getFullYear(), date.getMonth(), 1).getDay() + 6) % 7;
    const count = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: count }, (_, i) => i + 1)];
  });
  todayDay = computed(() => {
    const today = new Date();
    return today.getFullYear() === this.month().getFullYear() && today.getMonth() === this.month().getMonth() ? today.getDate() : -1;
  });
  selectedLabel = computed(() => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(this.month().getFullYear(), this.month().getMonth(), this.selectedDay())));
  selectedSessions = computed(() => this.sessionsForDay(this.selectedDay()));

  ngOnInit() { this.api.list().subscribe((sessions) => this.sessions.set(sessions.filter((s) => s.status !== 'cancelled'))); }
  shiftMonth(amount: number) { this.month.update((date) => new Date(date.getFullYear(), date.getMonth() + amount, 1)); this.selectedDay.set(1); }
  selectDay(day: number) { this.selectedDay.set(day); }
  sessionsForDay(day: number) {
    const date = this.month();
    return this.sessions().filter((s) => {
      const start = new Date(s.startDate);
      return start.getFullYear() === date.getFullYear() && start.getMonth() === date.getMonth() && start.getDate() === day;
    }).sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate));
  }
}
