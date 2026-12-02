import { Component, effect, inject, model, output, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { Driver } from '../../../core/models/driver.model';
import { DriverService } from '../../../core/services/driver.service';
import { TripService } from '../../../core/services/trip.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { Matatu } from '../../matatus/models/matatu.model';
import { MatatuService } from '../../matatus/services/matatu.service';
import { MatatuRoute } from '../../routes/models/matatu-route.model';
import { RouteService } from '../../routes/services/route.service';

/** The pop-up for scheduling a trip: a route, a driver, their vehicle and when it leaves. */
@Component({
  selector: 'app-trip-form-dialog',
  standalone: false,
  templateUrl: './trip-form-dialog.html',
})
export class TripFormDialog {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly tripService = inject(TripService);
  private readonly routeService = inject(RouteService);
  private readonly driverService = inject(DriverService);
  private readonly matatuService = inject(MatatuService);

  readonly visible = model(false);
  readonly saved = output<void>();

  protected readonly today = new Date();
  protected readonly routes = signal<MatatuRoute[]>([]);
  protected readonly drivers = signal<Driver[]>([]);
  protected readonly matatus = signal<Matatu[]>([]);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    routeId: this.formBuilder.control<number | null>(null, Validators.required),
    driverId: this.formBuilder.control<number | null>(null, Validators.required),
    matatuId: this.formBuilder.control<number | null>(null, Validators.required),
    departureAt: this.formBuilder.control<Date | null>(null, Validators.required),
  });

  constructor() {
    // each time the pop-up opens: fresh choices and an empty form
    effect(() => {
      if (this.visible()) {
        untracked(() => this.prepare());
      }
    });
  }

  /** The driver's own vehicle is chosen for them, and can still be changed. */
  protected pickDriver(driverId: number): void {
    const plate = this.drivers().find((driver) => driver.id === driverId)?.vehiclePlate;
    const matatu = this.matatus().find((item) => item.plateNumber === plate);
    this.form.controls.matatuId.setValue(matatu?.id ?? null);
  }

  protected close(): void {
    this.visible.set(false);
  }

  protected submit(): void {
    const { routeId, driverId, matatuId, departureAt } = this.form.getRawValue();
    if (this.form.invalid || !routeId || !driverId || !matatuId || !departureAt) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.tripService
      .schedule({ routeId, driverId, matatuId, departureAt: departureAt.toISOString() })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.visible.set(false);
          this.saved.emit();
        },
        error: (error: unknown) => this.errorMessage.set(getErrorMessage(error)),
      });
  }

  private prepare(): void {
    this.errorMessage.set(null);
    this.form.reset();
    forkJoin({
      routes: this.routeService.list(),
      drivers: this.driverService.list('approved'),
      matatus: this.matatuService.list({ status: 'active' }),
    }).subscribe({
      next: ({ routes, drivers, matatus }) => {
        this.routes.set(routes.filter((route) => route.isActive));
        this.drivers.set(drivers);
        this.matatus.set(matatus);
      },
      error: (error: unknown) => this.errorMessage.set(getErrorMessage(error)),
    });
  }
}