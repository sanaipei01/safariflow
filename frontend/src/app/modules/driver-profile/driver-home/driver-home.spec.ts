import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { GeolocationService } from '../../../core/services/geolocation.service';
import { buildDriver } from '../../../core/testing/driver.fixture';
import { buildTrip } from '../../../core/testing/trip.fixture';
import { DriverProfileModule } from '../driver-profile-module';
import { DriverHome } from './driver-home';

const ME_URL = `${environment.apiUrl}/drivers/me`;
const MINE_URL = `${environment.apiUrl}/trips/mine`;

describe('DriverHome', () => {
  let fixture: ComponentFixture<DriverHome>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DriverProfileModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: GeolocationService,
          useValue: { current: async () => ({ latitude: -1.2, longitude: 36.9 }) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DriverHome);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const button = (label: string) =>
    Array.from(page.querySelectorAll('button')).find(
      (item) => item.textContent?.trim() === label,
    ) as HTMLButtonElement;

  it('shows the vehicle and the next scheduled trip', async () => {
    http.expectOne(ME_URL).flush(buildDriver({ status: 'approved', vehiclePlate: 'KDA 123A' }));
    http.expectOne(MINE_URL).flush([buildTrip()]);
    await fixture.whenStable();

    expect(page.textContent).toContain('KDA 123A');
    expect(page.textContent).toContain('Available');
    expect(page.textContent).toContain('Nairobi CBD → Thika');
    expect(button('Start trip')).toBeTruthy();
  });

  it('starts the trip and then offers to end it', async () => {
    http.expectOne(ME_URL).flush(buildDriver({ status: 'approved' }));
    http.expectOne(MINE_URL).flush([buildTrip()]);
    await fixture.whenStable();

    button('Start trip').click();
    http.expectOne(`${environment.apiUrl}/trips/7/start`).flush(buildTrip({ status: 'active' }));
    http
      .expectOne(MINE_URL)
      .flush([buildTrip({ status: 'active', startedAt: '2026-11-24T08:00:00Z' })]);
    await fixture.whenStable();

    expect(page.textContent).toContain('On trip');
    expect(button('End trip')).toBeTruthy();
  });

  it('sends a driver who is not approved to the profile', async () => {
    http.expectOne(ME_URL).flush(buildDriver({ status: 'pending' }));
    await fixture.whenStable();

    expect(page.textContent).toContain('waiting for review');
    expect(page.querySelector('a')?.getAttribute('href')).toBe('/driver/profile');
  });

  it('shares the position of a trip in progress', async () => {
    http.expectOne(ME_URL).flush(buildDriver({ status: 'approved' }));
    http
      .expectOne(MINE_URL)
      .flush([buildTrip({ status: 'active', startedAt: '2026-11-25T08:00:00Z' })]);
    await fixture.whenStable();
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 20));

    const call = http.expectOne(`${environment.apiUrl}/trips/7/position`);
    expect(call.request.body).toEqual({ latitude: -1.2, longitude: 36.9 });
    call.flush(null);
    expect(page.textContent).toContain('Sharing your location');
  });
});