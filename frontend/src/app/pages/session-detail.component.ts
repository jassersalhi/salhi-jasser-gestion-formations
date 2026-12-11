import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Registration, Session } from '../core/models';
import { NotificationService } from '../core/notification.service';
import { RegistrationService, SessionService } from '../core/data.services';
import { SeatIndicatorComponent } from '../shared/seat-indicator.component';
import { SeatsLeftPipe } from '../shared/seats-left.pipe';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { FormsModule } from '@angular/forms';
import { FeedbackSummary } from '../core/models';

@Component({
  selector: 'app-session-detail',
  imports: [DatePipe, RouterLink, SeatIndicatorComponent, SeatsLeftPipe, ConfirmDialogComponent, FormsModule],
  template: `
    <a routerLink="/sessions">← Retour au catalogue</a>
    @if (session(); as s) {
      <div class="card" style="margin-top:12px">
        <span class="badge">{{ s.category }}</span> <span class="badge" [class]="'badge ' + s.status">{{ s.status }}</span>
        <h1>{{ s.title }}</h1>
        <p class="meta">{{ levelLabel(s.level) }} · {{ formatLabel(s.format) }}</p>
        @if (s.meetingUrl) { <p><a class="btn ghost" [href]="s.meetingUrl" target="_blank" rel="noopener">Rejoindre la visioconférence</a></p> }
        <p><a class="btn small ghost" [href]="calendarUrl(s)" target="_blank" rel="noopener">Ajouter à Google Calendar</a></p>
        @if (resourceLinks(s.resources).length) { <section class="session-links"><h2>Ressources</h2>@for (url of resourceLinks(s.resources); track url) { <a [href]="url" target="_blank" rel="noopener">{{ url }}</a> }</section> }
        @if (resourceLinks(s.gallery).length) { <section class="session-gallery"><h2>Galerie</h2>@for (url of resourceLinks(s.gallery); track url) { <a [href]="url" target="_blank" rel="noopener"><img [src]="url" alt="Photo de la session" loading="lazy" /></a> }</section> }
        <p>{{ s.description }}</p>
        <p class="meta">📅 Du {{ s.startDate | date: 'dd/MM/yyyy HH:mm' }} au {{ s.endDate | date: 'dd/MM/yyyy HH:mm' }}</p>
        <p class="meta">📍 {{ s.location }}</p>
        @if (s.trainer) {
          <p class="meta">👤 <strong>{{ s.trainer.name }}</strong> — {{ s.trainer.specialty }}</p>
          <p class="meta">{{ s.trainer.bio }}</p>
        }
        <app-seat-indicator [capacity]="s.capacity" [registered]="s.registeredCount" />
        <p><strong>{{ s | seatsLeft }}</strong></p>
        @if (s.status === 'cancelled') {
          <p class="err">Cette session a été annulée.</p>
        } @else if (auth.isAdmin()) {
          <a class="btn ghost" [routerLink]="['/admin/sessions', s.id, 'registrations']">Voir les inscrits</a>
        } @else {
          @if (myRegistration(); as registration) {
            <p class="badge confirmed">Vous êtes inscrit·e à cette session</p>
            <button class="btn danger" [disabled]="busy()" (click)="toCancel.set(registration)">Annuler mon inscription</button>
          } @else if (s.status === 'full') {
            @if (myWaitlistEntry(); as entry) {
              <p class="badge waitlisted">Vous êtes sur la liste d’attente</p>
              <button class="btn ghost" [disabled]="busy()" (click)="leaveWaitlist(entry.id)">Quitter la liste d’attente</button>
            } @else {
              <p class="err">Session complète : rejoignez la liste d’attente pour obtenir la prochaine place.</p>
              <button class="btn" [disabled]="busy()" (click)="joinWaitlist()">Rejoindre la liste d’attente</button>
            }
          } @else {
            <button class="btn" [disabled]="busy()" (click)="register()">S'inscrire à cette session</button>
          }
        }
      </div>
      <app-confirm-dialog [open]="!!toCancel()" message="Annuler votre inscription et libérer votre place ?" (confirmed)="cancelRegistration()" (cancelled)="toCancel.set(null)" />
      <section class="feedback-panel"><h2>Avis de la communauté</h2>
        @if (feedback(); as summary) { <p class="rating-summary">★ {{ summary.average || '—' }} <span>{{ summary.count }} avis</span></p>
          @for (item of summary.items; track $index) { <article class="feedback-item"><strong>{{ item.name }}</strong><span>{{ '★'.repeat(item.rating) }}</span><p>{{ item.comment }}</p></article> }
        }
        @if (canReview()) { <form class="feedback-form" (ngSubmit)="submitFeedback()"><label for="rating">Votre note</label><select id="rating" [value]="rating()" (change)="rating.set(+$any($event.target).value)"><option [value]="5">5 étoiles</option><option [value]="4">4 étoiles</option><option [value]="3">3 étoiles</option><option [value]="2">2 étoiles</option><option [value]="1">1 étoile</option></select><label for="comment">Votre commentaire</label><textarea id="comment" rows="3" [value]="comment()" (input)="comment.set($any($event.target).value)"></textarea><button class="btn">Publier mon avis</button></form> }
      </section>
    } @else if (loading()) {
      <p class="empty">Chargement…</p>
    } @else {
      <p class="empty">Session introuvable.</p>
    }`,
})
export class SessionDetailComponent implements OnInit {
  private api = inject(SessionService);
  private regApi = inject(RegistrationService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notif = inject(NotificationService);
  feedback = signal<FeedbackSummary | null>(null);
  rating = signal(5);
  comment = signal('');
  auth = inject(AuthService);

  session = signal<Session | null>(null);
  loading = signal(true);
  busy = signal(false);
  registration = signal<Registration | null>(null);
  waitlist = signal<import('../core/models').WaitlistEntry[]>([]);
  toCancel = signal<Registration | null>(null);
  myRegistration = computed(() => this.registration()?.status === 'confirmed' ? this.registration() : null);
  myWaitlistEntry = computed(() => this.waitlist().find((entry) => entry.sessionId === this.id()) ?? null);
  private id = computed(() => Number(this.route.snapshot.paramMap.get('id')));

  ngOnInit() { this.load(); this.loadRegistration(); this.loadFeedback(); }

  loadFeedback() { this.api.feedback(this.id()).subscribe((summary) => this.feedback.set(summary)); }
  canReview() { const reg = this.registration(); const session = this.session(); return !!reg && reg.status === 'confirmed' && !!session && new Date(session.endDate) < new Date(); }
  submitFeedback() { this.api.addFeedback(this.id(), this.rating(), this.comment()).subscribe({ next: () => { this.notif.success('Merci pour votre avis.'); this.comment.set(''); this.loadFeedback(); } }); }
  resourceLinks(value?: string) { return (value ?? '').split(/\r?\n/).map((url) => url.trim()).filter(Boolean); }
  levelLabel(level?: string) { return ({ beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' } as Record<string, string>)[level ?? 'beginner'] ?? level; }
  formatLabel(format?: string) { return ({ 'in-person': 'Présentiel', online: 'En ligne', hybrid: 'Hybride' } as Record<string, string>)[format ?? 'in-person']; }
  calendarUrl(s: Session) { const dates = `${s.startDate.replace(/[-:]/g, '').replace(/\.\d{3}/, '')}/${s.endDate.replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`; return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(s.title)}&dates=${dates}&details=${encodeURIComponent(s.description)}&location=${encodeURIComponent(s.location)}`; }

  loadRegistration() {
    if (!this.auth.isLoggedIn() || this.auth.isAdmin()) return;
    this.regApi.mine().subscribe({
      next: (registrations) => this.registration.set(registrations.find((r) => r.sessionId === this.id()) ?? null),
    });
    this.regApi.myWaitlist().subscribe({ next: (entries) => this.waitlist.set(entries) });
  }

  load() {
    this.api.get(this.id()).subscribe({
      next: (s) => { this.session.set(s); this.loading.set(false); this.loadRegistration(); },
      error: () => this.loading.set(false),
    });
  }

  register() {
    if (!this.auth.isLoggedIn()) { this.router.navigate(['/login']); return; }
    this.busy.set(true);
    this.regApi.register(this.id()).subscribe({
      next: () => { this.notif.success('Inscription confirmée !'); this.busy.set(false); this.load(); },
      error: () => { this.busy.set(false); this.load(); },
    });
  }

  cancelRegistration() {
    const registration = this.toCancel();
    this.toCancel.set(null);
    if (!registration) return;
    this.busy.set(true);
    this.regApi.cancel(registration.id).subscribe({
      next: () => {
        this.notif.success('Inscription annulée. Votre place est libérée.');
        this.registration.set(null);
        this.busy.set(false);
        this.load();
      },
      error: () => { this.busy.set(false); this.loadRegistration(); },
    });
  }

  joinWaitlist() {
    if (!this.auth.isLoggedIn()) { this.router.navigate(['/login']); return; }
    this.busy.set(true);
    this.regApi.joinWaitlist(this.id()).subscribe({
      next: () => { this.notif.success('Vous avez rejoint la liste d’attente.'); this.busy.set(false); this.loadRegistration(); },
      error: () => this.busy.set(false),
    });
  }

  leaveWaitlist(id: number) {
    this.busy.set(true);
    this.regApi.leaveWaitlist(id).subscribe({
      next: () => { this.notif.success('Vous avez quitté la liste d’attente.'); this.busy.set(false); this.loadRegistration(); },
      error: () => this.busy.set(false),
    });
  }
}
