import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Session } from '../core/models';
import { SessionCardComponent } from './session-card.component';

const session: Session = {
  id: 1, title: 'Atelier Angular', description: 'desc', category: 'Web', startDate: '2027-01-15T14:00:00Z', endDate: '2027-01-15T17:00:00Z',
  location: 'B12', capacity: 10, status: 'open', trainerId: 1, registeredCount: 4, seatsLeft: 6,
};

describe('SessionCardComponent', () => {
  let fixture: ComponentFixture<SessionCardComponent>;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SessionCardComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(SessionCardComponent);
    fixture.componentRef.setInput('session', session);
    fixture.detectChanges();
  });

  it('affiche le titre et les places restantes', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Atelier Angular');
    expect(text).toContain('6 places restantes');
  });

  it('émet registerClick au clic sur « S\'inscrire » (@Output)', () => {
    let emitted: Session | undefined;
    fixture.componentInstance.registerClick.subscribe((s) => (emitted = s));
    fixture.nativeElement.querySelector('button').click();
    expect(emitted?.id).toBe(1);
  });

  it('masque le bouton si la session est complète', () => {
    fixture.componentRef.setInput('session', { ...session, status: 'full' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
