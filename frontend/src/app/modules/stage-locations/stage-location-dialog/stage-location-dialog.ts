import { Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { StageLocation } from '../../../core/models/stage-location.model';
import { GeolocationService } from '../../../core/services/geolocation.service';
import { StageLocationService } from '../../../core/services/stage-location.service';
import { getErrorMessage } from '../../../core/utils/http-error';

/** The pop-up for adding a stage location, or for editing the one passed in. */
@Component({
  selector: 'app-stage-location-dialog',
  standalone: false,
  templateUrl: './stage-location-dialog.html',
})
export class StageLocationDialog {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly stageService = inject(StageLocationService);
  private readonly geolocation = inject(GeolocationService);

  readonly visible = model(false);
  readonly stage = input<StageLocation | null>(null);
  readonly saved = output<void>();

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    latitude: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(-90),
      Validators.max(90),
    ]),
    longitude: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(-180),
      Validators.max(180),
    ]),
  });

  constructor() {
    // each time the pop-up opens: an empty form, or the stage to edit
    effect(() => {
      if (this.visible()) {
        untracked(() => this.prepare());
      }
    });
  }

  /** Fills in the coordinates of where the admin is standing, for adding a stage on site. */
  protected async useMyLocation(): Promise<void> {
    try {
      const { latitude, longitude } = await this.geolocation.current();
      this.form.patchValue({ latitude, longitude });
      this.errorMessage.set(null);
    } catch {
      this.errorMessage.set('Could not get your location. Allow location access and try again.');
    }
  }

  protected close(): void {
    this.visible.set(false);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, latitude, longitude } = this.form.getRawValue();
    const request = { name: name.trim(), latitude: latitude!, longitude: longitude! };
    const stage = this.stage();
    const save$ = stage
      ? this.stageService.update(stage.id, request)
      : this.stageService.create(request);

    this.saving.set(true);
    this.errorMessage.set(null);
    save$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.visible.set(false);
        this.saved.emit();
      },
      error: (error: unknown) => this.errorMessage.set(getErrorMessage(error)),
    });
  }

  private prepare(): void {
    this.errorMessage.set(null);
    const stage = this.stage();
    this.form.reset({
      name: stage?.name ?? '',
      latitude: stage?.latitude ?? null,
      longitude: stage?.longitude ?? null,
    });
  }
}