import { SeatsLeftPipe } from './seats-left.pipe';

describe('SeatsLeftPipe', () => {
  const pipe = new SeatsLeftPipe();
  it('affiche "Complet" quand il ne reste aucune place', () => expect(pipe.transform({ capacity: 5, registeredCount: 5 })).toBe('Complet'));
  it('gère le singulier', () => expect(pipe.transform({ capacity: 5, registeredCount: 4 })).toBe('1 place restante'));
  it('gère le pluriel', () => expect(pipe.transform({ capacity: 30, registeredCount: 10 })).toBe('20 places restantes'));
});
