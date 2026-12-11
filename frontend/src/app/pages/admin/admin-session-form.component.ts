import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Trainer } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { SessionService, TrainerService } from '../../core/data.services';
import { dateRangeValidator } from '../../core/validators';

const toLocalInput = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

@Component({
  selector: 'app-admin-session-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a routerLink="/admin/sessions">← Retour</a>
    <h1>{{ id() ? 'Modifier la session' : 'Nouvelle session' }}</h1>
    <form class="form card" [formGroup]="form" (ngSubmit)="submit()">
      <label for="title">Titre</label>
      <input id="title" formControlName="title" [class.invalid]="bad('title')" />
      @if (bad('title')) { <div class="err">Titre requis (3 caractères minimum).</div> }
      <label for="description">Description</label>
      <textarea id="description" rows="3" formControlName="description"></textarea>
      <div class="row">
        <div><label for="category">Catégorie</label><input id="category" formControlName="category" [class.invalid]="bad('category')" />
          @if (bad('category')) { <div class="err">Catégorie requise.</div> }</div>
        <div><label for="location">Lieu</label><input id="location" formControlName="location" [class.invalid]="bad('location')" />
          @if (bad('location')) { <div class="err">Lieu requis.</div> }</div>
      </div>
      <div class="row">
        <div><label for="startDate">Début</label><input id="startDate" type="datetime-local" formControlName="startDate" /></div>
        <div><label for="endDate">Fin</label><input id="endDate" type="datetime-local" formControlName="endDate" [class.invalid]="form.hasError('dateRange')" /></div>
      </div>
      @if (form.hasError('dateRange')) { <div class="err">La date de fin doit être postérieure à la date de début.</div> }
      <div class="row">
        <div><label for="capacity">Capacité</label><input id="capacity" type="number" formControlName="capacity" [class.invalid]="bad('capacity')" />
          @if (bad('capacity')) { <div class="err">La capacité doit être au moins 1.</div> }</div>
        <div><label for="trainerId">Formateur</label>
          <select id="trainerId" formControlName="trainerId" [class.invalid]="bad('trainerId')">
            <option [ngValue]="0" disabled>— Choisir —</option>
            @for (t of trainers(); track t.id) { <option [ngValue]="t.id">{{ t.name }}</option> }
          </select></div>
      </div>
      <div class="row"><div><label for="level">Niveau</label><select id="level" formControlName="level"><option value="beginner">Débutant</option><option value="intermediate">Intermédiaire</option><option value="advanced">Avancé</option></select></div>
      <div><label for="format">Format</label><select id="format" formControlName="format"><option value="in-person">Présentiel</option><option value="online">En ligne</option><option value="hybrid">Hybride</option></select></div></div>
      <label for="meetingUrl">Lien visio (session en ligne ou hybride)</label><input id="meetingUrl" type="url" formControlName="meetingUrl" placeholder="https://meet.google.com/..." />
      <label for="resources">Ressources (un lien par ligne)</label><textarea id="resources" rows="3" formControlName="resources"></textarea>
      <label for="gallery">Galerie (URL d’image par ligne)</label><textarea id="gallery" rows="3" formControlName="gallery"></textarea>
      <p><button class="btn" type="submit" [disabled]="form.invalid">Enregistrer</button></p>
    </form>`,
})
export class AdminSessionFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(SessionService);
  private trainerApi = inject(TrainerService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notif = inject(NotificationService);

  id = signal<number | null>(null);
  trainers = signal<Trainer[]>([]);

  form = this.fb.nonNullable.group(
    {
      title: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      category: ['', Validators.required],
      location: ['', Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      capacity: [20, [Validators.required, Validators.min(1)]], // RG4
      trainerId: [0, [Validators.required, Validators.min(1)]],
      level: ['beginner'],
      format: ['in-person'],
      meetingUrl: [''],
      resources: [''],
      gallery: [''],
    },
    { validators: dateRangeValidator }, // RG3
  );

  bad(n: 'title' | 'category' | 'location' | 'capacity' | 'trainerId') { const c = this.form.controls[n]; return c.invalid && (c.dirty || c.touched); }

  ngOnInit() {
    this.trainerApi.list().subscribe((t) => this.trainers.set(t));
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.id.set(Number(id));
      this.api.get(Number(id)).subscribe((s) =>
        this.form.patchValue({ ...s, startDate: toLocalInput(s.startDate), endDate: toLocalInput(s.endDate) }));
    }
  }

  submit() {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const body = { ...v, startDate: new Date(v.startDate).toISOString(), endDate: new Date(v.endDate).toISOString() };
    const req = this.id() ? this.api.update(this.id()!, body) : this.api.create(body);
    req.subscribe(() => { this.notif.success('Session enregistrée'); this.router.navigate(['/admin/sessions']); });
  }
}
