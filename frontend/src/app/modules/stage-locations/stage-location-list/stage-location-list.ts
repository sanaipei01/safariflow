import { Component, OnInit, inject, signal } from '@angular/core';
import { ConfirmationService } from 'primeng/api';
import { StageLocation } from '../../../core/models/stage-location.model';
import { StageLocationService } from '../../../core/services/stage-location.service';
import { deleteConfirmation } from '../../../core/utils/delete-confirmation';
import { getErrorMessage } from '../../../core/utils/http-error';

@Component({
  selector: 'app-stage-location-list',
  standalone: false,
  templateUrl: './stage-location-list.html',
})
export class StageLocationList implements OnInit {
  private readonly stageService = inject(StageLocationService);
  private readonly confirmationService = inject(ConfirmationService);

  protected readonly stages = signal<StageLocation[]>([]);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  /** The add and edit pop-up. `editing` is the stage being changed, or null when adding. */
  protected readonly dialogOpen = signal(false);
  protected readonly editing = signal<StageLocation | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected openAdd(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  protected openEdit(stage: StageLocation): void {
    this.editing.set(stage);
    this.dialogOpen.set(true);
  }

  protected confirmRemove(stage: StageLocation): void {
    this.confirmationService.confirm(
      deleteConfirmation('Delete stage', `Delete the location of ${stage.name}?`, () =>
        this.remove(stage),
      ),
    );
  }

  private remove(stage: StageLocation): void {
    this.stageService.remove(stage.id).subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.errorMessage.set(getErrorMessage(error)),
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.stageService.list().subscribe({
      next: (stages) => {
        this.stages.set(stages);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(getErrorMessage(error));
        this.loading.set(false);
      },
    });
  }
}