import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { Subscription, finalize, timer } from 'rxjs';
import { Driver } from '../../../core/models/driver.model';
import { Trip } from '../../../core/models/trip.model';
import { DriverService } from '../../../core/services/driver.service';
import { GeolocationService } from '../../../core/services/geolocation.service';
import { TripService } from '../../../core/services/trip.service';
import { getErrorMessage } from '../../../core/utils/http-error';

/** How often the phone tells the server where the matatu is. */
const SHARE_EVERY_MS = 15_000;

const isToday = (iso: string | null): boolean =>
  !!iso && new Date(iso).toDateString() === new Date().toDateString();

@Component({
  selector: 'app-driver-home',
  standalone: false,
  templateUrl: './driver-home.html',
  styleUrl: './driver-home.css',
})
export class DriverHome implements OnInit {
  private readonly driverService = inject(DriverService);
  private readonly tripService = inject(TripService);
  private readonly geolocation = inject(GeolocationService);

  protected readonly driver = signal<Driver | null>(null);
  protected readonly trips = signal<Trip[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly sharingError = signal<string | null>(null);
  private sharing?: Subscription;

  protected readonly running = computed(() => this.trips().find((t) => t.status === 'active'));
  /** What the driver does next: the trip on the road, or else the earliest one still to start. */
  protected readonly next = computed(
    () =>
      this.running() ??
      this.trips()
        .filter((trip) => trip.status === 'scheduled')
        .sort((a, b) => (a.departureAt ?? '').localeCompare(b.departureAt ?? ''))[0],
  );
  protected readonly tripsToday = computed(
    () =>
      this.trips().filter((trip) => trip.status !== 'cancelled' && isToday(trip.departureAt))
        .length,
  );
  protected readonly firstName = computed(() => this.driver()?.user.name.split(' ')[0] ?? '');

  constructor() {
    // share the position for as long as a trip is running
    effect(() => this.share(this.running()));
    inject(DestroyRef).onDestroy(() => this.sharing?.unsubscribe());
  }

  ngOnInit(): void {
    this.driverService.getMine().subscribe({
      next: (driver) => {
        this.driver.set(driver);
        if (driver.status === 'approved') {
          this.loadTrips();
        } else {
          this.loading.set(false);
        }
      },
      error: (error: unknown) => {
        // a driver who has not registered yet has no registration, which is not an error
        if (!(error instanceof HttpErrorResponse && error.status === 404)) {
          this.errorMessage.set(getErrorMessage(error));
        }
        this.loading.set(false);
      },
    });
  }

  protected start(trip: Trip): void {
    this.run(this.tripService.start(trip.id));
  }

  protected end(trip: Trip): void {
    this.run(this.tripService.end(trip.id));
  }

  private share(trip: Trip | undefined): void {
    this.sharing?.unsubscribe();
    this.sharing = undefined;
    this.sharingError.set(null);
    if (!trip) {
      return;
    }
    this.sharing = timer(0, SHARE_EVERY_MS).subscribe(async () => {
      try {
        const position = await this.geolocation.current();
        this.tripService.updatePosition(trip.id, position).subscribe({
          error: (error: unknown) => this.sharingError.set(getErrorMessage(error)),
        });
        this.sharingError.set(null);
      } catch {
        this.sharingError.set('Allow location access so passengers can see your matatu.');
      }
    });
  }

  private run(request: ReturnType<TripService['start']>): void {
    this.busy.set(true);
    this.errorMessage.set(null);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => this.loadTrips(),
      error: (error: unknown) => this.errorMessage.set(getErrorMessage(error)),
    });
  }

  private loadTrips(): void {
    this.tripService
      .mine()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (trips) => this.trips.set(trips),
        error: (error: unknown) => this.errorMessage.set(getErrorMessage(error)),
      });
  }
}