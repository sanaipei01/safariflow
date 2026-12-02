import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { Driver } from '../../../core/models/driver.model';
import { DriverService } from '../../../core/services/driver.service';
import { getErrorMessage } from '../../../core/utils/http-error';

@Component({
  selector: 'app-driver-vehicle',
  standalone: false,
  templateUrl: './driver-vehicle.html',
  styleUrl: './driver-vehicle.css',
})
export class DriverVehicle implements OnInit {
  private readonly driverService = inject(DriverService);

  protected readonly driver = signal<Driver | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.driverService
      .getMine()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (driver) => this.driver.set(driver),
        error: (error: unknown) => {
          if (!(error instanceof HttpErrorResponse && error.status === 404)) {
            this.errorMessage.set(getErrorMessage(error));
          }
        },
      });
  }
}