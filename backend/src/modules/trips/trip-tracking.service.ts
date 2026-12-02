import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Coordinates, distanceMeters } from '../../common/utils/distance';
import { Driver } from '../drivers/entities/driver.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { StageLocation } from '../stage-locations/entities/stage-location.entity';
import { StageLocationsService } from '../stage-locations/stage-locations.service';
import { StageWatchesService } from '../stage-locations/stage-watches.service';
import { Trip } from './entities/trip.entity';
import { TripStatus } from './enums/trip-status.enum';

/** A matatu this close to a stage counts as being at it. */
export const ARRIVAL_METERS = 150;
/** Once at a stage, the matatu only counts as gone beyond this, so GPS jitter does not repeat the alert. */
export const LEAVE_METERS = 300;
/** Passengers see matatus within this distance of them. */
export const NEARBY_METERS = 5000;
/** A position older than this means the driver's phone has stopped sharing. */
export const POSITION_MAX_AGE_MS = 2 * 60_000;

export interface NearbyTrip {
  tripId: number;
  plate: string;
  routeName: string;
  routeNumber: string | null;
  /** The stage the matatu is at, when it is at one. */
  atStage: string | null;
  meters: number;
}

@Injectable()
export class TripTrackingService {
  constructor(
    @InjectRepository(Trip) private readonly trips: Repository<Trip>,
    @InjectRepository(Driver) private readonly drivers: Repository<Driver>,
    private readonly stageLocations: StageLocationsService,
    private readonly watches: StageWatchesService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Saves where a driver's running trip is now, and tells the stage's watchers if it arrived. */
  async updatePosition(
    userId: number,
    tripId: number,
    position: Coordinates,
    now = Date.now(),
  ): Promise<void> {
    const driver = await this.drivers.findOneBy({ userId });
    const trip = driver
      ? await this.trips.findOne({
          where: { id: tripId, driverId: driver.id },
          relations: { route: { stages: true }, matatu: true },
        })
      : null;
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }
    if (trip.status !== TripStatus.ACTIVE) {
      throw new ConflictException(
        'Only a trip in progress shares its position',
      );
    }

    trip.lastLatitude = position.latitude;
    trip.lastLongitude = position.longitude;
    trip.lastSeenAt = new Date(now);

    const stage = await this.stageAt(trip, position);
    if ((stage?.name ?? null) !== trip.atStage) {
      trip.atStage = stage?.name ?? null;
      if (stage) {
        await this.announceArrival(trip, stage);
      }
    }
    await this.trips.save(trip);
  }

  /** The running trips close to a place, nearest first. */
  async nearby(place: Coordinates, now = Date.now()): Promise<NearbyTrip[]> {
    const trips = await this.trips.find({
      where: { status: TripStatus.ACTIVE },
      relations: { route: true, matatu: true },
    });
    return trips
      .flatMap((trip) => {
        const seen = trip.lastSeenAt && new Date(trip.lastSeenAt).getTime();
        if (
          !trip.matatu ||
          trip.lastLatitude === null ||
          trip.lastLongitude === null ||
          !seen ||
          now - seen > POSITION_MAX_AGE_MS
        ) {
          return [];
        }
        const meters = distanceMeters(place, {
          latitude: trip.lastLatitude,
          longitude: trip.lastLongitude,
        });
        return meters > NEARBY_METERS
          ? []
          : [
              {
                tripId: trip.id,
                plate: trip.matatu.plateNumber,
                routeName: trip.route.name,
                routeNumber: trip.route.routeNumber,
                atStage: trip.atStage,
                meters: Math.round(meters),
              },
            ];
      })
      .sort((a, b) => a.meters - b.meters);
  }

  /** The stage of the trip's route that the position is within reach of, if any. */
  private async stageAt(
    trip: Trip,
    position: Coordinates,
  ): Promise<StageLocation | null> {
    const onRoute = new Set(
      trip.route.stages.map((stage) => stage.name.toLowerCase()),
    );
    const onThisRoute = (await this.stageLocations.findAll())
      .filter((stage) => onRoute.has(stage.name.toLowerCase()))
      .map((stage) => ({ stage, meters: distanceMeters(position, stage) }));
    const staying = onThisRoute.find(
      ({ stage, meters }) =>
        stage.name === trip.atStage && meters <= LEAVE_METERS,
    );
    const arriving = onThisRoute
      .filter(({ meters }) => meters <= ARRIVAL_METERS)
      .sort((a, b) => a.meters - b.meters)[0];
    return (staying ?? arriving)?.stage ?? null;
  }

  private async announceArrival(trip: Trip, stage: StageLocation) {
    const line = trip.route.routeNumber ?? trip.route.name;
    await this.notifications.notifyMany(
      await this.watches.watchers(stage.id),
      `Matatu at ${stage.name}`,
      `${trip.matatu?.plateNumber ?? 'A matatu'} on ${line} has arrived at ${stage.name}.`,
    );
  }
}