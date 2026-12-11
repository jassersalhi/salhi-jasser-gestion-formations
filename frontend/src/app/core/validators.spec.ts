import { FormControl, FormGroup } from '@angular/forms';
import { dateRangeValidator } from './validators';

describe('dateRangeValidator (RG3)', () => {
  const group = (s: string, e: string) => new FormGroup({ startDate: new FormControl(s), endDate: new FormControl(e) });
  it('refuse une fin antérieure au début', () => expect(dateRangeValidator(group('2027-01-02T10:00', '2027-01-01T10:00'))).toEqual({ dateRange: true }));
  it('refuse des dates égales', () => expect(dateRangeValidator(group('2027-01-01T10:00', '2027-01-01T10:00'))).toEqual({ dateRange: true }));
  it('accepte une fin postérieure', () => expect(dateRangeValidator(group('2027-01-01T10:00', '2027-01-01T12:00'))).toBeNull());
});
