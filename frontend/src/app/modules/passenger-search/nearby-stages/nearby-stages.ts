import { Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { DomSanitizer } from '@angular/platform-browser';
import { Coordinates, StageLocation } from '../../../core/models/stage-location.model';
import { NearbyTrip } from '../../../core/models/trip.model';
import { GeolocationService } from '../../../core/services/geolocation.service';
import { StageLocationService } from '../../../core/services/stage-location.service';
import { TripService } from '../../../core/services/trip.service';
import {
  directionsUrl,
  distanceMeters,
  formatDistance,
  mapUrl,
} from '../../../core/utils/distance';

const SHOWN = 3;

interface NearbyStage extends StageLocation {
  meters: number;
}

/** The stages closest to where the passenger is, with a map and directions to the nearest. */
@Component({
  selector: 'app-nearby-stages',
  standalone: false,
  templateUrl: './nearby-stages.html',
  styleUrl: './nearby-stages.css',
})
export class NearbyStages {
  private readonly stageService = inject(StageLocationService);
  private readonly geolocation = inject(GeolocationService);
  private readonly tripService = inject(TripService);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly formatDistance = formatDistance;
  /** Walking directions from where the passenger is now (already found) to a stage. */
  protected directionsTo(stage: Coordinates): string | null {
    const me = this.me();
    return me ? directionsUrl(me, stage) : null;
  }
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly nearby = signal<NearbyStage[]>([]);
  protected readonly matatus = signal<NearbyTrip[]>([]);
  private readonly watched = signal<number[]>([]);
  private readonly me = signal<Coordinates | null>(null);

  /** The map is a page of OpenStreetMap built here from numbers only, so it is safe to embed. */
  protected readonly map = computed(() => {
    const me = this.me();
    const nearest = this.nearby()[0];
    return me && nearest
      ? this.sanitizer.bypassSecurityTrustResourceUrl(mapUrl(me, nearest))
      : null;
  });

  protected async find(): Promise<void> {
    this.busy.set(true);
    this.errorMessage.set(null);
    try {
      const me = await this.geolocation.current();
      forkJoin({
        stages: this.stageService.list(),
        watched: this.stageService.watched(),
        matatus: this.tripService.nearby(me),
      }).subscribe({
        next: ({ stages, watched, matatus }) => {
          this.me.set(me);
          this.watched.set(watched);
          this.matatus.set(matatus);
          this.nearby.set(
            stages
              .map((stage) => ({ ...stage, meters: distanceMeters(me, stage) }))
              .sort((a, b) => a.meters - b.meters)
              .slice(0, SHOWN),
          );
          if (!stages.length) {
            this.errorMessage.set('No stage locations have been added yet.');
          }
          this.busy.set(false);
        },
        error: () => this.fail('Could not load the stages. Try again.'),
      });
    } catch {
      this.me.set(null);
      this.fail('Could not get your location. Allow location access and try again.');
    }
  }

  protected isWatched(stage: StageLocation): boolean {
    return this.watched().includes(stage.id);
  }

  /** Asks to be told when a matatu reaches the stage, or stops asking. */
  protected toggleWatch(stage: StageLocation): void {
    const on = !this.isWatched(stage);
    (on ? this.stageService.watch(stage.id) : this.stageService.unwatch(stage.id)).subscribe({
      next: () =>
        this.watched.update((ids) =>
          on ? [...ids, stage.id] : ids.filter((id) => id !== stage.id),
        ),
      error: () => this.errorMessage.set('Could not change that. Try again.'),
    });
  }

  private fail(message: string): void {
    this.errorMessage.set(message);
    this.busy.set(false);
  }
}