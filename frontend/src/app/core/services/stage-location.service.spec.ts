import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { StageLocationService } from './stage-location.service';

const URL = `${environment.apiUrl}/stage-locations`;
const request = { name: 'Thika', latitude: -1.0332, longitude: 37.0693 };

describe('StageLocationService', () => {
  let service: StageLocationService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StageLocationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists the stage locations', () => {
    service.list().subscribe();
    http.expectOne(URL).flush([]);
  });

  it('creates, updates and removes a stage location', () => {
    service.create(request).subscribe();
    const created = http.expectOne(URL);
    expect(created.request.method).toBe('POST');
    expect(created.request.body).toEqual(request);
    created.flush({});

    service.update(3, request).subscribe();
    expect(http.expectOne(`${URL}/3`).request.method).toBe('PATCH');

    service.remove(3).subscribe();
    expect(http.expectOne(`${URL}/3`).request.method).toBe('DELETE');
  });

  it('watches and unwatches a stage, and lists the watched ones', () => {
    service.watched().subscribe();
    http.expectOne(`${URL}/watched`).flush([1]);

    service.watch(3).subscribe();
    expect(http.expectOne(`${URL}/3/watch`).request.method).toBe('PUT');

    service.unwatch(3).subscribe();
    expect(http.expectOne(`${URL}/3/watch`).request.method).toBe('DELETE');
  });
});