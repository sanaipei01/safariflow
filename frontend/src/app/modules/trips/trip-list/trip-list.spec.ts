import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { buildTrip } from '../../../core/testing/trip.fixture';
import { TripsModule } from '../trips-module';
import { TripList } from './trip-list';

const TRIPS_URL = `${environment.apiUrl}/trips`;

describe('TripList', () => {
  let fixture: ComponentFixture<TripList>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TripsModule],
      providers: [provideHttpClient(), provideHttpClientTesting(), ConfirmationService],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TripList);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows each trip with its code, vehicle, driver and status', async () => {
    http.expectOne(TRIPS_URL).flush([buildTrip(), buildTrip({ id: 8, status: 'active' })]);
    await fixture.whenStable();

    const rows = page.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('TR-0007');
    expect(rows[0].textContent).toContain('KDA 123A');
    expect(rows[0].textContent).toContain('Joseph Kamau');
    expect(rows[1].textContent).toContain('In Progress');
  });

  it('offers to cancel only trips that have not started', async () => {
    http.expectOne(TRIPS_URL).flush([buildTrip(), buildTrip({ id: 8, status: 'completed' })]);
    await fixture.whenStable();

    const rows = page.querySelectorAll('tbody tr');
    expect(rows[0].querySelector('button')).not.toBeNull();
    expect(rows[1].querySelector('button')).toBeNull();
  });
});