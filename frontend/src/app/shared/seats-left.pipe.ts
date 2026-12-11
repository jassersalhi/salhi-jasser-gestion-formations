import { Pipe, PipeTransform } from '@angular/core';

/** Pipe personnalisé : {{ session | seatsLeft }} → « 3 places restantes » / « Complet » */
@Pipe({ name: 'seatsLeft' })
export class SeatsLeftPipe implements PipeTransform {
  transform(s: { capacity: number; registeredCount: number }): string {
    const left = Math.max(0, s.capacity - s.registeredCount);
    if (left === 0) return 'Complet';
    return left === 1 ? '1 place restante' : `${left} places restantes`;
  }
}
