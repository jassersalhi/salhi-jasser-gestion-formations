import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { SessionService } from '../../core/data.services';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { SeatsLeftPipe } from '../../shared/seats-left.pipe';

@Component({
  selector: 'app-admin-sessions',
  imports: [DatePipe, RouterLink, ConfirmDialogComponent, SeatsLeftPipe],
  template: `
    <div class="toolbar"><h1 style="margin:0">Gestion des sessions</h1><a class="btn" routerLink="/admin/sessions/new">+ Nouvelle session</a></div>
    @if (sessions().length === 0) { <p class="empty">Aucune session.</p> } @else {
      <table>
        <thead><tr><th>Titre</th><th>Début</th><th>Places</th><th>Statut</th><th>Actions</th></tr></thead>
        <tbody>
          @for (s of sessions(); track s.id) {
            <tr>
              <td>{{ s.title }}</td>
              <td>{{ s.startDate | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td>{{ s | seatsLeft }}</td>
              <td><span class="badge" [class]="'badge ' + s.status">{{ s.status }}</span></td>
              <td class="actions">
                <a class="btn small ghost" [routerLink]="['/admin/sessions', s.id, 'registrations']">Inscrits</a>
                <a class="btn small ghost" [routerLink]="['/admin/sessions', s.id, 'edit']">Modifier</a>
                @if (s.status !== 'cancelled') { <button class="btn small warn" (click)="toCancel.set(s)">Annuler</button> }
                <button class="btn small danger" (click)="toDelete.set(s)">Supprimer</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }
    <app-confirm-dialog [open]="!!toCancel()" message="Marquer cette session comme annulée ?" (confirmed)="doCancel()" (cancelled)="toCancel.set(null)" />
    <app-confirm-dialog [open]="!!toDelete()" message="Supprimer définitivement cette session et ses inscriptions ?" (confirmed)="doDelete()" (cancelled)="toDelete.set(null)" />`,
})
export class AdminSessionsComponent implements OnInit {
  private api = inject(SessionService);
  private notif = inject(NotificationService);
  sessions = signal<Session[]>([]);
  toCancel = signal<Session | null>(null);
  toDelete = signal<Session | null>(null);
  ngOnInit() { this.load(); }
  load() { this.api.list().subscribe((s) => this.sessions.set(s)); }
  doCancel() {
    const s = this.toCancel(); this.toCancel.set(null);
    if (s) this.api.cancel(s.id).subscribe(() => { this.notif.success('Session annulée'); this.load(); });
  }
  doDelete() {
    const s = this.toDelete(); this.toDelete.set(null);
    if (s) this.api.remove(s.id).subscribe(() => { this.notif.success('Session supprimée'); this.load(); });
  }
}
