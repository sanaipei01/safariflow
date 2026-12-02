import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { buildTrip } from '../../../core/testing/trip.fixture';
import { DriverProfileModule } from '../driver-profile-module';
import { DriverTrips } from './driver-trips';

describe('DriverTrips', () => {
  it('lists the driver trips with their status', async () => {
    TestBed.configureTestingModule({
      imports: [DriverProfileModule],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DriverTrips);
    fixture.detectChanges();

    http.expectOne(`${environment.apiUrl}/trips/mine`).flush([buildTrip()]);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('TR-0007');
    expect(page.textContent).toContain('Scheduled');
    http.verify();
  });
});