import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (open) {
      <div class="overlay" (click)="cancelled.emit()">
        <div class="dialog" (click)="$event.stopPropagation()">
          <h3>Confirmation</h3>
          <p>{{ message }}</p>
          <div class="actions">
            <button class="btn ghost" (click)="cancelled.emit()">Annuler</button>
            <button class="btn danger" (click)="confirmed.emit()">Confirmer</button>
          </div>
        </div>
      </div>
    }`,
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() message = 'Êtes-vous sûr ?';
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
