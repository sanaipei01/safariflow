import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { TripService } from './trip.service';

const URL = `${environment.apiUrl}/trips`;

describe('TripService', () => {
  let service: TripService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TripService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists trips, optionally by status', () => {
    service.list().subscribe();
    http.expectOne(URL).flush([]);

    service.list('scheduled').subscribe();
    http.expectOne(`${URL}?status=scheduled`).flush([]);
  });

  it('schedules a trip', () => {
    const request = { routeId: 1, driverId: 2, matatuId: 3, departureAt: '2026-11-25T08:00:00Z' };
    service.schedule(request).subscribe();

    const call = http.expectOne(URL);
    expect(call.request.method).toBe('POST');
    expect(call.request.body).toEqual(request);
    call.flush({});
  });

  it('cancels a trip', () => {
    service.cancel(4).subscribe();
    const call = http.expectOne(`${URL}/4/cancel`);
    expect(call.request.method).toBe('PATCH');
    call.flush({});
  });

  it('gets the trips of the signed-in driver', () => {
    service.mine().subscribe();
    http.expectOne(`${URL}/mine`).flush([]);
  });

  it('starts and ends a trip by its id', () => {
    service.start(4).subscribe();
    http.expectOne(`${URL}/4/start`).flush({});

    service.end(4).subscribe();
    http.expectOne(`${URL}/4/end`).flush({});
  });

  it('shares the driver position for a trip', () => {
    service.updatePosition(4, { latitude: -1.2, longitude: 36.9 }).subscribe();

    const call = http.expectOne(`${URL}/4/position`);
    expect(call.request.method).toBe('PATCH');
    expect(call.request.body).toEqual({ latitude: -1.2, longitude: 36.9 });
    call.flush(null);
  });

  it('asks for the matatus near a place', () => {
    service.nearby({ latitude: -1.2, longitude: 36.9 }).subscribe();

    http.expectOne(`${URL}/nearby?latitude=-1.2&longitude=36.9`).flush([]);
  });
});