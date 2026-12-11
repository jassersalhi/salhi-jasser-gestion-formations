import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Trainer } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { TrainerService } from '../../core/data.services';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';

@Component({
  selector: 'app-admin-trainers',
  imports: [ReactiveFormsModule, ConfirmDialogComponent],
  template: `
    <h1>Formateurs</h1>
    <form class="form card" [formGroup]="form" (ngSubmit)="submit()" style="max-width:none;margin-bottom:20px">
      <h2>{{ editingId() ? 'Modifier le formateur' : 'Ajouter un formateur' }}</h2>
      <div class="row">
        <div><label for="name">Nom</label><input id="name" formControlName="name" /></div>
        <div><label for="email">E-mail</label><input id="email" type="email" formControlName="email" /></div>
      </div>
      <label for="specialty">Spécialité</label><input id="specialty" formControlName="specialty" />
      <label for="bio">Biographie</label><textarea id="bio" rows="2" formControlName="bio"></textarea>
      @if (form.invalid && form.dirty) { <div class="err">Nom, e-mail valide et spécialité sont requis.</div> }
      <p class="actions">
        <button class="btn" type="submit" [disabled]="form.invalid">{{ editingId() ? 'Mettre à jour' : 'Ajouter' }}</button>
        @if (editingId()) { <button class="btn ghost" type="button" (click)="reset()">Annuler</button> }
      </p>
    </form>
    @if (trainers().length === 0) { <p class="empty">Aucun formateur.</p> } @else {
      <table>
        <thead><tr><th>Nom</th><th>E-mail</th><th>Spécialité</th><th>Actions</th></tr></thead>
        <tbody>
          @for (t of trainers(); track t.id) {
            <tr><td>{{ t.name }}</td><td>{{ t.email }}</td><td>{{ t.specialty }}</td>
              <td class="actions"><button class="btn small ghost" (click)="edit(t)">Modifier</button>
                <button class="btn small danger" (click)="toDelete.set(t)">Supprimer</button></td></tr>
          }
        </tbody>
      </table>
    }
    <app-confirm-dialog [open]="!!toDelete()" message="Supprimer ce formateur ?" (confirmed)="doDelete()" (cancelled)="toDelete.set(null)" />`,
})
export class AdminTrainersComponent implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(TrainerService);
  private notif = inject(NotificationService);
  trainers = signal<Trainer[]>([]);
  editingId = signal<number | null>(null);
  toDelete = signal<Trainer | null>(null);
  form = this.fb.nonNullable.group({
    name: ['', Validators.required], email: ['', [Validators.required, Validators.email]],
    specialty: ['', Validators.required], bio: [''],
  });
  ngOnInit() { this.load(); }
  load() { this.api.list().subscribe((t) => this.trainers.set(t)); }
  edit(t: Trainer) { this.editingId.set(t.id); this.form.patchValue(t); }
  reset() { this.editingId.set(null); this.form.reset(); }
  submit() {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const id = this.editingId();
    (id ? this.api.update(id, v) : this.api.create(v)).subscribe(() => {
      this.notif.success(id ? 'Formateur mis à jour' : 'Formateur ajouté'); this.reset(); this.load();
    });
  }
  doDelete() {
    const t = this.toDelete(); this.toDelete.set(null);
    if (t) this.api.remove(t.id).subscribe(() => { this.notif.success('Formateur supprimé'); this.load(); });
  }
}
