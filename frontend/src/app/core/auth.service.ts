import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { API_URL } from './api';
import { AuthResponse, User } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private _token = signal<string | null>(localStorage.getItem('fc_token'));
  private _user = signal<User | null>(this.readUser());

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token());
  readonly isAdmin = computed(() => this._user()?.role === 'admin');

  login(email: string, password: string) {
    return this.http.post<AuthResponse>(`${API_URL}/auth/login`, { email, password }).pipe(tap((r) => this.store(r)));
  }

  register(name: string, email: string, password: string) {
    return this.http.post<AuthResponse>(`${API_URL}/auth/register`, { name, email, password }).pipe(tap((r) => this.store(r)));
  }

  logout() {
    localStorage.removeItem('fc_token');
    localStorage.removeItem('fc_user');
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/sessions']);
  }

  updateUser(user: User) {
    localStorage.setItem('fc_user', JSON.stringify(user));
    this._user.set(user);
  }

  private store(r: AuthResponse) {
    localStorage.setItem('fc_token', r.token);
    localStorage.setItem('fc_user', JSON.stringify(r.user));
    this._token.set(r.token);
    this._user.set(r.user);
  }

  private readUser(): User | null {
    try { return JSON.parse(localStorage.getItem('fc_user') ?? 'null'); } catch { return null; }
  }
}
