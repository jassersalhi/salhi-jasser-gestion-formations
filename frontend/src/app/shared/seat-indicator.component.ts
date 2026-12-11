import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-seat-indicator',
  template: `
    <div class="bar" [class.warn]="percent >= 70 && percent < 100" [class.full]="percent >= 100"><span [style.width.%]="percent"></span></div>
    <div class="meta">{{ registered }} / {{ capacity }} inscrits ({{ percent }} %)</div>`,
})
export class SeatIndicatorComponent {
  @Input({ required: true }) capacity!: number;
  @Input({ required: true }) registered!: number;
  get percent() { return this.capacity > 0 ? Math.min(100, Math.round((100 * this.registered) / this.capacity)) : 0; }
}
