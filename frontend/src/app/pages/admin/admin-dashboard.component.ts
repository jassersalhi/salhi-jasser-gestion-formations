import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardStats } from '../../core/models';
import { SessionService } from '../../core/data.services';
import { SeatIndicatorComponent } from '../../shared/seat-indicator.component';

@Component({
  selector: 'app-admin-dashboard',
  imports: [DatePipe, RouterLink, SeatIndicatorComponent],
  template: `
    <h1>Tableau de bord</h1>
    @if (stats(); as s) {
      <div class="stats">
        <div class="card stat"><b>{{ s.activeSessions }}</b>sessions actives</div>
        <div class="card stat"><b>{{ s.totalRegistrations }}</b>inscriptions confirmées</div>
        <div class="card stat"><b>{{ s.fillRate }} %</b>taux de remplissage</div>
        <div class="card stat"><b>{{ s.fullSessions }}</b>sessions complètes</div>
        <div class="card stat"><b>{{ s.attendanceRate }} %</b>taux de présence</div>
      </div>
      <div class="dashboard-insights"><section class="card"><h2>Inscriptions par sujet</h2>@for (topic of s.topCategories; track topic.category) { <div class="insight-row"><span>{{ topic.category }}</span><strong>{{ topic.registrations }}</strong></div> } @empty { <p class="meta">Pas encore de données.</p> }</section>
        <section class="card"><h2>Évolution des inscriptions</h2><div class="month-bars">@for (month of s.monthlyRegistrations; track month.month) { <div><i [style.height.%]="s.totalRegistrations ? (month.count / s.totalRegistrations) * 100 : 0"></i><strong>{{ month.count }}</strong><span>{{ month.month }}</span></div> }</div></section></div>
      <h2>Prochaines sessions</h2>
      @for (x of s.upcoming; track x.id) {
        <div class="card" style="margin-bottom:10px">
          <strong><a [routerLink]="['/admin/sessions', x.id, 'registrations']">{{ x.title }}</a></strong>
          <span class="meta"> — {{ x.startDate | date: 'dd/MM/yyyy HH:mm' }}</span>
          <app-seat-indicator [capacity]="x.capacity" [registered]="x.registeredCount" />
        </div>
      } @empty { <p class="empty">Aucune session à venir.</p> }
    } @else { <p class="empty">Chargement…</p> }`,
})
export class AdminDashboardComponent implements OnInit {
  private api = inject(SessionService);
  stats = signal<DashboardStats | null>(null);
  ngOnInit() { this.api.stats().subscribe((s) => this.stats.set(s)); }
}
