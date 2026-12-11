import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; type: 'success' | 'error'; text: string }

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  readonly toasts = signal<Toast[]>([]);

  success(text: string) { this.push('success', text); }
  error(text: string) { this.push('error', text); }
  dismiss(id: number) { this.toasts.update((t) => t.filter((x) => x.id !== id)); }

  private push(type: Toast['type'], text: string) {
    const id = this.nextId++;
    this.toasts.update((t) => [...t, { id, type, text }]);
    setTimeout(() => this.dismiss(id), 4500);
  }
}
