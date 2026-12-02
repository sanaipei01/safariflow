import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { StageLocation } from '../../../core/models/stage-location.model';
import { StageLocationService } from '../../../core/services/stage-location.service';

/** The stages a passenger asked to be told about, each with a way to stop. */
@Component({
  selector: 'app-followed-stages',
  standalone: false,
  templateUrl: './followed-stages.html',
  styleUrl: './followed-stages.css',
})
export class FollowedStages implements OnInit {
  private readonly stageService = inject(StageLocationService);

  private readonly stages = signal<StageLocation[]>([]);
  private readonly watched = signal<number[]>([]);
  protected readonly followed = computed(() =>
    this.stages().filter((stage) => this.watched().includes(stage.id)),
  );

  ngOnInit(): void {
    forkJoin({ stages: this.stageService.list(), watched: this.stageService.watched() }).subscribe(
      ({ stages, watched }) => {
        this.stages.set(stages);
        this.watched.set(watched);
      },
    );
  }

  protected stop(stage: StageLocation): void {
    this.stageService.unwatch(stage.id).subscribe(() => {
      this.watched.update((ids) => ids.filter((id) => id !== stage.id));
    });
  }
}