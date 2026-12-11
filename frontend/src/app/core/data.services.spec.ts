import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SessionService } from './data.services';

describe('SessionService', () => {
  let service: SessionService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('GET /api/sessions avec les filtres', () => {
    service.list({ q: 'docker', available: true }).subscribe((r) => expect(r.length).toBe(0));
    const req = http.expectOne((r) => r.url === '/api/sessions');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('q')).toBe('docker');
    expect(req.request.params.get('available')).toBe('true');
    req.flush([]);
  });

  it('POST /api/sessions pour la création', () => {
    const body = { title: 't', description: '', category: 'Web', startDate: 'a', endDate: 'b', location: 'x', capacity: 5, trainerId: 1 };
    service.create(body).subscribe();
    const req = http.expectOne('/api/sessions');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('DELETE /api/sessions/:id', () => {
    service.remove(3).subscribe();
    const req = http.expectOne('/api/sessions/3');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
