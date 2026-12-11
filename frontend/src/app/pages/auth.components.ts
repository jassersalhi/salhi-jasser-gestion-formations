import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { NotificationService } from '../core/notification.service';
import { passwordMatchValidator } from '../core/validators';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>Connexion</h1>
    <form class="form card" [formGroup]="form" (ngSubmit)="submit()">
      <label for="email">E-mail</label>
      <input id="email" type="email" formControlName="email" [class.invalid]="invalid('email')" />
      @if (invalid('email')) { <div class="err">E-mail valide requis.</div> }
      <label for="password">Mot de passe</label>
      <input id="password" type="password" formControlName="password" [class.invalid]="invalid('password')" />
      @if (invalid('password')) { <div class="err">Mot de passe requis.</div> }
      <p><button class="btn" type="submit" [disabled]="form.invalid">Se connecter</button></p>
      <p class="meta">Pas de compte ? <a routerLink="/register">Créer un compte</a></p>
    </form>`,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  form = this.fb.nonNullable.group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });
  invalid(n: 'email' | 'password') { const c = this.form.controls[n]; return c.invalid && (c.dirty || c.touched); }
  submit() {
    if (this.form.invalid) return;
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe(() => this.router.navigate(['/']));
  }
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>Créer un compte</h1>
    <form class="form card" [formGroup]="form" (ngSubmit)="submit()">
      <label for="name">Nom</label>
      <input id="name" formControlName="name" [class.invalid]="invalid('name')" />
      @if (invalid('name')) { <div class="err">Nom requis (2 caractères minimum).</div> }
      <label for="email">E-mail</label>
      <input id="email" type="email" formControlName="email" [class.invalid]="invalid('email')" />
      @if (invalid('email')) { <div class="err">E-mail valide requis.</div> }
      <label for="password">Mot de passe</label>
      <input id="password" type="password" formControlName="password" [class.invalid]="invalid('password')" />
      @if (invalid('password')) { <div class="err">6 caractères minimum.</div> }
      <label for="confirm">Confirmer le mot de passe</label>
      <input id="confirm" type="password" formControlName="confirm" />
      @if (form.hasError('passwordMismatch') && form.controls.confirm.dirty) { <div class="err">Les mots de passe ne correspondent pas.</div> }
      <p><button class="btn" type="submit" [disabled]="form.invalid">Créer mon compte</button></p>
      <p class="meta">Déjà inscrit ? <a routerLink="/login">Se connecter</a></p>
    </form>`,
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private notif = inject(NotificationService);
  form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirm: ['', Validators.required],
    },
    { validators: passwordMatchValidator },
  );
  invalid(n: 'name' | 'email' | 'password') { const c = this.form.controls[n]; return c.invalid && (c.dirty || c.touched); }
  submit() {
    if (this.form.invalid) return;
    const { name, email, password } = this.form.getRawValue();
    this.auth.register(name, email, password).subscribe(() => { this.notif.success('Compte créé, bienvenue !'); this.router.navigate(['/sessions']); });
  }
}
