import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Registration, WaitlistEntry } from '../core/models';
import { NotificationService } from '../core/notification.service';
import { RegistrationService } from '../core/data.services';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { ReminderService } from '../core/reminder.service';

@Component({
  selector: 'app-my-registrations',
  imports: [DatePipe, RouterLink, ConfirmDialogComponent],
  template: `
    <h1>Mes inscriptions</h1>
    @if (regs().length === 0) {
      <p class="empty">Vous n'avez aucune inscription. <a routerLink="/sessions">Parcourir le catalogue</a></p>
    } @else {
      <table>
        <thead><tr><th>Session</th><th>Date</th><th>Lieu</th><th>Statut</th><th>Rappel</th><th></th></tr></thead>
        <tbody>
          @for (r of regs(); track r.id) {
            <tr>
              <td><a [routerLink]="['/sessions', r.sessionId]">{{ r.session?.title }}</a>@if (r.status === 'confirmed' && r.checkInCode) { <div class="checkin-qr-block"><img class="checkin-qr" [src]="qrUrl(r.checkInCode)" alt="QR code de présence à montrer à l’accueil" /><a class="btn small ghost" [href]="qrDownloadUrl(r.checkInCode)" [attr.download]="'qr-presence-session-' + r.sessionId + '.png'">Télécharger le QR code</a></div> }</td>
              <td>{{ r.session?.startDate | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td>{{ r.session?.location }}</td>
              <td><span class="badge" [class]="'badge ' + r.status">{{ r.status === 'confirmed' ? 'Confirmée' : 'Annulée' }}</span></td>
              <td>@if (r.status === 'confirmed' && r.session) { <button class="btn small ghost" (click)="reminders.toggle(r)">{{ reminders.isScheduled(r.id) ? 'Désactiver' : 'Rappel 24 h' }}</button> }</td>
              <td>@if (r.status === 'confirmed') { <button class="btn small danger" (click)="toCancel.set(r)">Annuler</button> }</td>
            </tr>
          }
        </tbody>
      </table>
    }
    <section class="waitlist-section"><div><span class="eyebrow">Une place peut se libérer</span><h2>Ma liste d’attente</h2></div>
      @if (waitlist().length) {
        @for (entry of waitlist(); track entry.id) {
          <article class="waitlist-row"><div><span class="badge waitlisted">En attente</span><strong>{{ entry.session.title }}</strong><p>{{ entry.session.startDate | date:'dd/MM/yyyy · HH:mm' }} · {{ entry.session.location }}</p></div><button class="btn small ghost" (click)="leaveWaitlist(entry.id)">Quitter la liste</button></article>
        }
      } @else { <p class="meta">Vous n’êtes sur aucune liste d’attente.</p> }
    </section>
    <app-confirm-dialog [open]="!!toCancel()" message="Annuler cette inscription et libérer votre place ?" (confirmed)="doCancel()" (cancelled)="toCancel.set(null)" />`,
})
export class MyRegistrationsComponent implements OnInit {
  private api = inject(RegistrationService);
  private notif = inject(NotificationService);
  reminders = inject(ReminderService);
  regs = signal<Registration[]>([]);
  waitlist = signal<WaitlistEntry[]>([]);
  toCancel = signal<Registration | null>(null);
  ngOnInit() { this.load(); }
  load() {
    this.api.mine().subscribe((r) => this.regs.set(r));
    this.api.myWaitlist().subscribe((entries) => this.waitlist.set(entries));
  }
  qrUrl(code: string) { return `https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(code)}`; }
  qrDownloadUrl(code: string) { return `https://api.qrserver.com/v1/create-qr-code/?size=256x256&download=1&data=${encodeURIComponent(code)}`; }
  leaveWaitlist(id: number) {
    this.api.leaveWaitlist(id).subscribe({ next: () => { this.notif.success('Vous avez quitté la liste d’attente.'); this.load(); } });
  }
  doCancel() {
    const r = this.toCancel();
    this.toCancel.set(null);
    if (r) {
      this.reminders.clear(r.id);
      this.api.cancel(r.id).subscribe(() => { this.notif.success('Inscription annulée'); this.load(); });
    }
  }
}
