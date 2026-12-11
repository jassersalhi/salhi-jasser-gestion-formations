import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { NotificationService } from './core/notification.service';
import { ReminderService } from './core/reminder.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>
    <header class="nav">
      <a routerLink="/" class="brand"><span class="brand-mark">G</span><span>Google Developer Groups<small>Community workshops</small></span></a>
      <nav>
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Accueil</a>
        <a routerLink="/sessions" routerLinkActive="active">Catalogue</a>
        <a routerLink="/calendar" routerLinkActive="active">Calendrier</a>
        <a routerLink="/paths" routerLinkActive="active">Parcours</a>
        @if (auth.isLoggedIn()) {
          @if (auth.isAdmin()) {
            <a routerLink="/admin/dashboard" routerLinkActive="active">Tableau de bord</a>
            <a routerLink="/admin/sessions" routerLinkActive="active">Sessions</a>
            <a routerLink="/admin/trainers" routerLinkActive="active">Formateurs</a>
          } @else {
            <a routerLink="/my-registrations" routerLinkActive="active">Mes inscriptions</a>
            <a routerLink="/favorites" routerLinkActive="active">Favoris</a>
            <a routerLink="/profile" routerLinkActive="active">Mon profil</a>
          }
          <a routerLink="/notifications" routerLinkActive="active">Notifications</a>
          <span class="user">{{ auth.user()?.name }}</span>
          <button class="btn small ghost" (click)="auth.logout()">Déconnexion</button>
        } @else {
          <a routerLink="/login" routerLinkActive="active">Connexion</a>
          <a routerLink="/register" class="btn small">Créer un compte</a>
        }
      </nav>
    </header>
    <main id="main-content" tabindex="-1"><router-outlet /></main>
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (t of notif.toasts(); track t.id) {
        <div class="toast" [class.error]="t.type === 'error'" (click)="notif.dismiss(t.id)">{{ t.text }}</div>
      }
    </div>`,
})
export class AppComponent {
  private reminders = inject(ReminderService);
  auth = inject(AuthService);
  notif = inject(NotificationService);
}
