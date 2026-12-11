import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { CommunityService } from '../core/data.services';
import { NotificationService } from '../core/notification.service';
import { User } from '../core/models';

@Component({ selector: 'app-profile', imports: [FormsModule], template: `
  <section class="calendar-hero"><span class="eyebrow">Votre espace membre</span><h1>Mon profil GDG</h1><p>Présentez vos centres d’intérêt et vos compétences à la communauté.</p></section>
  @if (profile(); as p) {
    <form class="form card profile-form" (ngSubmit)="save()"><label for="name">Nom</label><input id="name" name="name" [(ngModel)]="p.name" required />
      <label for="interests">Centres d’intérêt</label><textarea id="interests" name="interests" rows="3" [(ngModel)]="p.interests" placeholder="Cloud, Android, IA..."></textarea>
      <label for="skills">Compétences</label><textarea id="skills" name="skills" rows="3" [(ngModel)]="p.skills" placeholder="Technologies et sujets que vous connaissez"></textarea>
      <p><button class="btn" [disabled]="saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer mon profil' }}</button></p>
    </form>
  } @else { <p class="empty">Chargement du profil…</p> }` })
export class ProfileComponent implements OnInit {
  private api = inject(CommunityService); private auth = inject(AuthService); private notif = inject(NotificationService);
  profile = signal<User | null>(null); saving = signal(false);
  ngOnInit() { this.api.profile().subscribe((user) => this.profile.set(user)); }
  save() { const p = this.profile(); if (!p) return; this.saving.set(true); this.api.updateProfile({ name: p.name, interests: p.interests, skills: p.skills }).subscribe({ next: (user) => { this.profile.set(user); this.auth.updateUser(user); this.notif.success('Profil mis à jour.'); this.saving.set(false); }, error: () => this.saving.set(false) }); }
}
