import { Component, OnInit, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import {
  TRIP_STATUS_LABEL,
  TRIP_STATUS_SEVERITY,
  Trip,
  tripCode,
} from '../../../core/models/trip.model';
import { TripService } from '../../../core/services/trip.service';
import { getErrorMessage } from '../../../core/utils/http-error';

@Component({
  selector: 'app-driver-trips',
  standalone: false,
  templateUrl: './driver-trips.html',
  styleUrl: './driver-trips.css',
})
export class DriverTrips implements OnInit {
  private readonly tripService = inject(TripService);

  protected readonly code = tripCode;
  protected readonly statusLabel = TRIP_STATUS_LABEL;
  protected readonly statusSeverity = TRIP_STATUS_SEVERITY;
  protected readonly trips = signal<Trip[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.tripService
      .mine()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (trips) => this.trips.set(trips),
        error: (error: unknown) => this.errorMessage.set(getErrorMessage(error)),
      });
  }
}