import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api';
import { DashboardStats, FeedbackSummary, LearningPath, Registration, Session, SessionInput, Trainer, TrainerInput, User, UserNotification, WaitlistEntry } from './models';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private http = inject(HttpClient);
  private url = `${API_URL}/sessions`;
  list(filters: { q?: string; category?: string; available?: boolean; level?: string; format?: string } = {}) {
    let params = new HttpParams();
    if (filters.q) params = params.set('q', filters.q);
    if (filters.category) params = params.set('category', filters.category);
    if (filters.available) params = params.set('available', 'true');
    if (filters.level) params = params.set('level', filters.level);
    if (filters.format) params = params.set('format', filters.format);
    return this.http.get<Session[]>(this.url, { params });
  }
  get(id: number) { return this.http.get<Session>(`${this.url}/${id}`); }
  create(s: SessionInput) { return this.http.post<Session>(this.url, s); }
  update(id: number, s: SessionInput) { return this.http.put<Session>(`${this.url}/${id}`, s); }
  cancel(id: number) { return this.http.patch<Session>(`${this.url}/${id}/cancel`, {}); }
  remove(id: number) { return this.http.delete<void>(`${this.url}/${id}`); }
  stats() { return this.http.get<DashboardStats>(`${API_URL}/dashboard`); }
  feedback(id: number) { return this.http.get<FeedbackSummary>(`${this.url}/${id}/feedback`); }
  addFeedback(id: number, rating: number, comment: string) { return this.http.post(`${this.url}/${id}/feedback`, { rating, comment }); }
}

@Injectable({ providedIn: 'root' })
export class TrainerService {
  private http = inject(HttpClient);
  private url = `${API_URL}/trainers`;
  list() { return this.http.get<Trainer[]>(this.url); }
  get(id: number) { return this.http.get<Trainer>(`${this.url}/${id}`); }
  create(t: TrainerInput) { return this.http.post<Trainer>(this.url, t); }
  update(id: number, t: TrainerInput) { return this.http.put<Trainer>(`${this.url}/${id}`, t); }
  remove(id: number) { return this.http.delete<void>(`${this.url}/${id}`); }
}

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private http = inject(HttpClient);
  register(sessionId: number) { return this.http.post<Registration>(`${API_URL}/sessions/${sessionId}/registrations`, {}); }
  mine() { return this.http.get<Registration[]>(`${API_URL}/registrations/me`); }
  forSession(sessionId: number) { return this.http.get<Registration[]>(`${API_URL}/sessions/${sessionId}/registrations`); }
  cancel(id: number) { return this.http.delete(`${API_URL}/registrations/${id}`); }
  joinWaitlist(sessionId: number) { return this.http.post<WaitlistEntry>(`${API_URL}/sessions/${sessionId}/waitlist`, {}); }
  myWaitlist() { return this.http.get<WaitlistEntry[]>(`${API_URL}/waitlist/me`); }
  leaveWaitlist(id: number) { return this.http.delete(`${API_URL}/waitlist/${id}`); }
  remove(id: number) { return this.http.delete(`${API_URL}/registrations/${id}`, { params: { hard: true } }); }
  setAttendance(id: number, attendance: 'pending' | 'present' | 'absent') { return this.http.patch(`${API_URL}/registrations/${id}/attendance`, { attendance }); }
  checkIn(code: string) { return this.http.patch(`${API_URL}/attendance/${encodeURIComponent(code)}`, {}); }
}

@Injectable({ providedIn: 'root' })
export class CommunityService {
  private http = inject(HttpClient);
  profile() { return this.http.get<User>(`${API_URL}/profile/me`); }
  updateProfile(profile: Pick<User, 'name' | 'interests' | 'skills'>) { return this.http.patch<User>(`${API_URL}/profile/me`, profile); }
  favorites() { return this.http.get<Session[]>(`${API_URL}/favorites/me`); }
  addFavorite(sessionId: number) { return this.http.post(`${API_URL}/sessions/${sessionId}/favorite`, {}); }
  removeFavorite(sessionId: number) { return this.http.delete(`${API_URL}/favorites/${sessionId}`); }
  paths() { return this.http.get<LearningPath[]>(`${API_URL}/paths`); }
  createPath(path: { title: string; description: string; sessionIds: number[] }) { return this.http.post<LearningPath>(`${API_URL}/paths`, path); }
  notifications() { return this.http.get<UserNotification[]>(`${API_URL}/notifications/me`); }
  markRead(id: number) { return this.http.patch(`${API_URL}/notifications/${id}/read`, {}); }
}
