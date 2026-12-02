import { Component, OnInit, inject, signal } from '@angular/core';
import { ConfirmationService } from 'primeng/api';
import {
  Trip,
  TRIP_STATUS_LABEL,
  TRIP_STATUS_SEVERITY,
  tripCode,
} from '../../../core/models/trip.model';
import { TripService } from '../../../core/services/trip.service';
import { deleteConfirmation } from '../../../core/utils/delete-confirmation';
import { getErrorMessage } from '../../../core/utils/http-error';

@Component({
  selector: 'app-trip-list',
  standalone: false,
  templateUrl: './trip-list.html',
})
export class TripList implements OnInit {
  private readonly tripService = inject(TripService);
  private readonly confirmationService = inject(ConfirmationService);

  protected readonly code = tripCode;
  protected readonly trips = signal<Trip[]>([]);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly dialogOpen = signal(false);

  ngOnInit(): void {
    this.load();
  }

  // the table hands its rows to the template untyped, so the lookups are typed here
  protected label(trip: Trip): string {
    return TRIP_STATUS_LABEL[trip.status];
  }

  protected severity(trip: Trip) {
    return TRIP_STATUS_SEVERITY[trip.status];
  }

  protected openSchedule(): void {
    this.dialogOpen.set(true);
  }

  protected confirmCancel(trip: Trip): void {
    this.confirmationService.confirm({
      ...deleteConfirmation(
        'Cancel trip',
        `Cancel ${tripCode(trip.id)} on ${trip.routeName}?`,
        () => this.cancel(trip),
      ),
      acceptLabel: 'Cancel trip',
      rejectLabel: 'Keep',
    });
  }

  private cancel(trip: Trip): void {
    this.tripService.cancel(trip.id).subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.errorMessage.set(getErrorMessage(error)),
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.tripService.list().subscribe({
      next: (trips) => {
        this.trips.set(trips);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(getErrorMessage(error));
        this.loading.set(false);
      },
    });
  }
}