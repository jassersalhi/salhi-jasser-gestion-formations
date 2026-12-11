import { Injectable, signal } from '@angular/core';
import { Registration } from './models';
import { NotificationService } from './notification.service';

interface Reminder { registrationId: number; title: string; startDate: string; fireAt: number }
const STORAGE_KEY = 'gdg-session-reminders';

@Injectable({ providedIn: 'root' })
export class ReminderService {
  private items: Reminder[] = this.restore();
  scheduledIds = signal(this.items.map((item) => item.registrationId));

  constructor(private notifications: NotificationService) {
    this.check();
    window.setInterval(() => this.check(), 30_000);
  }

  isScheduled(id: number) { return this.scheduledIds().includes(id); }

  clear(id: number) {
    this.items = this.items.filter((item) => item.registrationId !== id);
    this.persist();
  }

  toggle(registration: Registration) {
    if (this.isScheduled(registration.id)) {
      this.clear(registration.id);
      this.notifications.success('Rappel désactivé.');
      return;
    }
    if (!registration.session) return;
    const start = new Date(registration.session.startDate).getTime();
    if (start <= Date.now()) {
      this.notifications.error('Cette session a déjà commencé.');
      return;
    }
    this.items.push({
      registrationId: registration.id,
      title: registration.session.title,
      startDate: registration.session.startDate,
      fireAt: Math.max(Date.now(), start - 24 * 60 * 60 * 1000),
    });
    this.persist();
    if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
    this.notifications.success('Rappel prévu 24 h avant la session (site ouvert).');
    this.check();
  }

  private check() {
    const now = Date.now();
    const due = this.items.filter((item) => item.fireAt <= now && new Date(item.startDate).getTime() > now);
    for (const item of due) {
      this.notifications.success(`Rappel : « ${item.title} » commence dans moins de 24 h.`);
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Rappel GDG', { body: `${item.title} commence bientôt.` });
      }
    }
    if (due.length) {
      const sent = new Set(due.map((item) => item.registrationId));
      this.items = this.items.filter((item) => !sent.has(item.registrationId));
      this.persist();
    }
  }

  private restore(): Reminder[] {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Reminder[]; }
    catch { return []; }
  }

  private persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
    this.scheduledIds.set(this.items.map((item) => item.registrationId));
  }
}
