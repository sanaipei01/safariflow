import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import { Driver } from '../drivers/entities/driver.entity';
import { DriverStatus } from '../drivers/enums/driver-status.enum';
import { Matatu } from '../matatus/entities/matatu.entity';
import { MatatuStatus } from '../matatus/enums/matatu-status.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { Route } from '../routes/entities/route.entity';
import { ListTripsQueryDto } from './dto/list-trips-query.dto';
import { ScheduleTripDto } from './dto/schedule-trip.dto';
import { Trip } from './entities/trip.entity';
import { TripStatus } from './enums/trip-status.enum';

/** Times in messages are written the way people in Nairobi read them. */
const formatWhen = (date: Date): string =>
  new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

/** A trip nobody ended stops counting as running after this long. */
export const TRIP_MAX_HOURS = 12;
const TRIP_MAX_MS = TRIP_MAX_HOURS * 60 * 60_000;
/** A departure this far in the past is still accepted, for a trip about to leave. */
const PAST_TOLERANCE_MS = 5 * 60_000;

const TRIP_RELATIONS: FindOptionsRelations<Trip> = {
  route: { stages: true },
  matatu: { sacco: true },
  driver: { user: true },
};

export interface TripView {
  id: number;
  routeId: number;
  routeName: string;
  routeNumber: string | null;
  /** The first and last stage of the route, and how many it has. */
  from: string;
  to: string;
  stageCount: number;
  vehicle: string | null;
  driverName: string | null;
  status: TripStatus;
  departureAt: Date | null;
  startedAt: Date | null;
  endedAt: Date | null;
}

/** What a passenger may see of a running trip: the vehicle, nothing personal. */
export interface ActiveTrip {
  id: number;
  plate: string;
  capacity: number;
  saccoName: string | null;
  startedAt: Date;
}

const isFresh = (trip: Trip, now: number) =>
  !!trip.startedAt && now - new Date(trip.startedAt).getTime() < TRIP_MAX_MS;

const toView = (trip: Trip): TripView => {
  const stages = [...trip.route.stages].sort((a, b) => a.sequence - b.sequence);
  return {
    id: trip.id,
    routeId: trip.routeId,
    routeName: trip.route.name,
    routeNumber: trip.route.routeNumber,
    from: stages[0]?.name ?? '',
    to: stages[stages.length - 1]?.name ?? '',
    stageCount: stages.length,
    vehicle: trip.matatu?.plateNumber ?? null,
    driverName: trip.driver?.user?.name ?? null,
    status: trip.status,
    departureAt: trip.departureAt,
    startedAt: trip.startedAt,
    endedAt: trip.endedAt,
  };
};

@Injectable()
export class TripsService {
  constructor(
    @InjectRepository(Trip) private readonly trips: Repository<Trip>,
    @InjectRepository(Driver) private readonly drivers: Repository<Driver>,
    @InjectRepository(Matatu) private readonly matatus: Repository<Matatu>,
    @InjectRepository(Route) private readonly routes: Repository<Route>,
    private readonly notifications: NotificationsService,
  ) {}

  async schedule(dto: ScheduleTripDto, now = Date.now()): Promise<TripView> {
    const departureAt = new Date(dto.departureAt);
    if (departureAt.getTime() < now - PAST_TOLERANCE_MS) {
      throw new BadRequestException('The departure time is in the past');
    }
    if (!(await this.routes.existsBy({ id: dto.routeId, isActive: true }))) {
      throw new NotFoundException('That route is not available');
    }
    const driver = await this.drivers.findOneBy({ id: dto.driverId });
    if (!driver) {
      throw new NotFoundException('That driver does not exist');
    }
    if (driver.status !== DriverStatus.APPROVED) {
      throw new BadRequestException('Only approved drivers can be given trips');
    }
    const matatu = await this.matatus.findOneBy({ id: dto.matatuId });
    if (!matatu) {
      throw new NotFoundException('That matatu does not exist');
    }
    if (matatu.status !== MatatuStatus.ACTIVE) {
      throw new BadRequestException('That matatu is not active');
    }
    const trip = await this.trips.save(
      this.trips.create({
        routeId: dto.routeId,
        driverId: driver.id,
        matatuId: matatu.id,
        departureAt,
      }),
    );
    const scheduled = toView(await this.findOne(trip.id));
    await this.notifications.notifyMany(
      [driver.userId],
      'New trip',
      `${scheduled.routeName}, ${formatWhen(departureAt)}, ${scheduled.vehicle}.`,
    );
    return scheduled;
  }

  /** Every trip, latest departure first. */
  async list({ status }: ListTripsQueryDto = {}): Promise<TripView[]> {
    const trips = await this.trips.find({
      where: status ? { status } : {},
      relations: TRIP_RELATIONS,
      order: { departureAt: 'DESC', id: 'DESC' },
    });
    return trips.map(toView);
  }

  /** A driver's own trips, earliest departure first. */
  async mine(userId: number): Promise<TripView[]> {
    const driver = await this.drivers.findOneBy({ userId });
    if (!driver) {
      return [];
    }
    const trips = await this.trips.find({
      where: { driverId: driver.id },
      relations: TRIP_RELATIONS,
      order: { departureAt: 'ASC', id: 'ASC' },
    });
    return trips.map(toView);
  }

  async start(
    userId: number,
    tripId: number,
    now = Date.now(),
  ): Promise<TripView> {
    const trip = await this.ownTrip(userId, tripId);
    this.requireStatus(trip, TripStatus.SCHEDULED);
    if (await this.runningTrip(trip.driverId, now)) {
      throw new ConflictException(
        'You already have a trip in progress. End it first',
      );
    }
    trip.status = TripStatus.ACTIVE;
    trip.startedAt = new Date(now);
    return toView(await this.trips.save(trip));
  }

  async end(
    userId: number,
    tripId: number,
    now = Date.now(),
  ): Promise<TripView> {
    const trip = await this.ownTrip(userId, tripId);
    this.requireStatus(trip, TripStatus.ACTIVE);
    return toView(await this.finish(trip, new Date(now)));
  }

  async cancel(tripId: number): Promise<TripView> {
    const trip = await this.findOne(tripId);
    this.requireStatus(trip, TripStatus.SCHEDULED);
    trip.status = TripStatus.CANCELLED;
    const cancelled = toView(await this.trips.save(trip));
    await this.notifications.notifyMany(
      [trip.driver.userId],
      'Trip cancelled',
      `${cancelled.routeName} on ${formatWhen(trip.departureAt ?? new Date())} was cancelled.`,
    );
    return cancelled;
  }

  /** How many trips have been started on each route. */
  async startedCounts(): Promise<Map<number, number>> {
    const counts = new Map<number, number>();
    for (const { routeId, startedAt } of await this.trips.find({
      select: { routeId: true, startedAt: true },
    })) {
      if (startedAt) {
        counts.set(routeId, (counts.get(routeId) ?? 0) + 1);
      }
    }
    return counts;
  }

  /** The trips running now on each of the given routes. */
  async activeOnRoutes(
    routeIds: number[],
    now = Date.now(),
  ): Promise<Map<number, ActiveTrip[]>> {
    const running = new Map<number, ActiveTrip[]>();
    const trips = await this.trips.find({
      where: { status: TripStatus.ACTIVE },
      relations: { matatu: { sacco: true } },
      order: { startedAt: 'ASC' },
    });
    for (const trip of trips) {
      if (
        !trip.matatu ||
        !trip.startedAt ||
        !routeIds.includes(trip.routeId) ||
        !isFresh(trip, now)
      ) {
        continue;
      }
      running.set(trip.routeId, [
        ...(running.get(trip.routeId) ?? []),
        {
          id: trip.id,
          plate: trip.matatu.plateNumber,
          capacity: trip.matatu.capacity,
          saccoName: trip.matatu.sacco?.name ?? null,
          startedAt: trip.startedAt,
        },
      ]);
    }
    return running;
  }

  /** A driver can only see and change their own trips. */
  private async ownTrip(userId: number, tripId: number): Promise<Trip> {
    const driver = await this.drivers.findOneBy({ userId });
    const trip = driver && (await this.findOne(tripId).catch(() => null));
    if (!trip || trip.driverId !== driver.id) {
      throw new NotFoundException('Trip not found');
    }
    return trip;
  }

  private requireStatus(trip: Trip, expected: TripStatus): void {
    if (trip.status !== expected) {
      throw new ConflictException(`This trip is already ${trip.status}`);
    }
  }

  /** The driver's running trip. Any older one that was never ended is closed. */
  private async runningTrip(
    driverId: number,
    now: number,
  ): Promise<Trip | null> {
    const open = await this.trips.find({
      where: { driverId, status: TripStatus.ACTIVE },
    });
    const running = open.find((trip) => isFresh(trip, now)) ?? null;
    for (const trip of open.filter((item) => item !== running)) {
      await this.finish(
        trip,
        new Date(new Date(trip.startedAt ?? now).getTime() + TRIP_MAX_MS),
      );
    }
    return running;
  }

  private finish(trip: Trip, endedAt: Date): Promise<Trip> {
    trip.status = TripStatus.COMPLETED;
    trip.endedAt = endedAt;
    return this.trips.save(trip);
  }

  private async findOne(id: number): Promise<Trip> {
    const trip = await this.trips.findOne({
      where: { id },
      relations: TRIP_RELATIONS,
    });
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }
    return trip;
  }
}