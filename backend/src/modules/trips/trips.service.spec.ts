import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { Driver } from '../drivers/entities/driver.entity';
import { DriverStatus } from '../drivers/enums/driver-status.enum';
import { Matatu } from '../matatus/entities/matatu.entity';
import { MatatuStatus } from '../matatus/enums/matatu-status.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { Route } from '../routes/entities/route.entity';
import { Trip } from './entities/trip.entity';
import { TripStatus } from './enums/trip-status.enum';
import { TRIP_MAX_HOURS, TripsService } from './trips.service';

const HOUR = 60 * 60_000;
const now = Date.UTC(2026, 10, 24, 12);

const james = {
  id: 1,
  userId: 10,
  status: DriverStatus.APPROVED,
  user: { name: 'James Mwangi' },
} as Driver;
const grace = {
  id: 2,
  userId: 20,
  status: DriverStatus.APPROVED,
  user: { name: 'Grace Achieng' },
} as Driver;
const pending = { id: 3, userId: 30, status: DriverStatus.PENDING } as Driver;

const thikaRoad = {
  id: 1,
  name: 'Thika Road',
  routeNumber: '237',
  isActive: true,
  stages: [
    { name: 'Githurai', sequence: 2 },
    { name: 'Nairobi CBD', sequence: 1 },
    { name: 'Thika', sequence: 3 },
  ],
} as Route;
const closedRoute = {
  id: 2,
  name: 'Old Route',
  routeNumber: null,
  isActive: false,
  stages: [],
} as Route;

const hiace = {
  id: 1,
  plateNumber: 'KDM 482S',
  capacity: 14,
  status: MatatuStatus.ACTIVE,
  sacco: { name: 'Super Metro' },
} as Matatu;
const resting = {
  id: 2,
  plateNumber: 'KAA 111A',
  capacity: 14,
  status: MatatuStatus.MAINTENANCE,
} as Matatu;

type Condition = Record<string, unknown>;

describe('TripsService', () => {
  let trips: Trip[];
  let notified: { userIds: number[]; title: string; message: string }[];
  let service: TripsService;

  const matches = (item: object, condition: Condition) =>
    Object.entries(condition).every(
      ([field, value]) => (item as Condition)[field] === value,
    );

  const byId = <T extends { id: number }>(items: T[], id: unknown) =>
    items.find((item) => item.id === id);

  function addTrip(overrides: Partial<Trip> = {}): Trip {
    const trip = {
      id: trips.length + 1,
      driverId: james.id,
      matatuId: hiace.id,
      routeId: thikaRoad.id,
      status: TripStatus.SCHEDULED,
      departureAt: new Date(now + HOUR),
      startedAt: null,
      endedAt: null,
      ...overrides,
    } as Trip;
    trips.push(trip);
    return trip;
  }

  const dto = {
    routeId: thikaRoad.id,
    driverId: james.id,
    matatuId: hiace.id,
    departureAt: new Date(now + HOUR).toISOString(),
  };

  beforeEach(() => {
    trips = [];
    notified = [];

    // Minimal in-memory stand-ins for the TypeORM repositories.
    const withRelations = (trip: Trip) =>
      Object.assign(trip, {
        route: byId([thikaRoad, closedRoute], trip.routeId),
        matatu: byId([hiace, resting], trip.matatuId) ?? null,
        driver: byId([james, grace, pending], trip.driverId),
      });
    const tripsRepository = {
      create: (data: Partial<Trip>) => ({
        status: TripStatus.SCHEDULED,
        departureAt: null,
        startedAt: null,
        endedAt: null,
        ...data,
      }),
      save: async (trip: Trip) => {
        if (!trip.id) {
          trip.id = trips.length + 1;
        }
        if (!trips.includes(trip)) {
          trips.push(trip);
        }
        return trip;
      },
      find: async ({ where = {} }: { where?: Condition } = {}) =>
        trips.filter((trip) => matches(trip, where)).map(withRelations),
      findOne: async ({ where }: { where: Condition }) => {
        const trip = trips.find((item) => matches(item, where));
        return trip ? withRelations(trip) : null;
      },
    };
    const findOneBy = (items: object[]) => async (condition: Condition) =>
      items.find((item) => matches(item, condition)) ?? null;

    service = new TripsService(
      tripsRepository as unknown as Repository<Trip>,
      {
        findOneBy: findOneBy([james, grace, pending]),
      } as unknown as Repository<Driver>,
      {
        findOneBy: findOneBy([hiace, resting]),
      } as unknown as Repository<Matatu>,
      {
        existsBy: async (condition: Condition) =>
          [thikaRoad, closedRoute].some((route) => matches(route, condition)),
      } as unknown as Repository<Route>,
      {
        notifyMany: async (
          userIds: number[],
          title: string,
          message: string,
        ) => {
          notified.push({ userIds, title, message });
        },
      } as NotificationsService,
    );
  });

  describe('schedule', () => {
    it('schedules a trip with its route, driver, vehicle and departure', async () => {
      const trip = await service.schedule(dto, now);

      expect(trip).toMatchObject({
        status: TripStatus.SCHEDULED,
        routeName: 'Thika Road',
        routeNumber: '237',
        from: 'Nairobi CBD',
        to: 'Thika',
        stageCount: 3,
        vehicle: 'KDM 482S',
        driverName: 'James Mwangi',
        departureAt: new Date(now + HOUR),
      });
      expect(trips).toHaveLength(1);
    });

    it('tells the driver about the new trip', async () => {
      await service.schedule(dto, now);

      expect(notified).toHaveLength(1);
      expect(notified[0].userIds).toEqual([james.userId]);
      expect(notified[0].title).toBe('New trip');
      expect(notified[0].message).toContain('Thika Road');
      expect(notified[0].message).toContain('KDM 482S');
    });

    it('does not schedule a departure that has already passed', async () => {
      const past = new Date(now - HOUR).toISOString();

      await expect(
        service.schedule({ ...dto, departureAt: past }, now),
      ).rejects.toThrow(BadRequestException);
    });

    it('only uses routes, drivers and vehicles that can run', async () => {
      await expect(
        service.schedule({ ...dto, routeId: closedRoute.id }, now),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.schedule({ ...dto, driverId: 99 }, now),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.schedule({ ...dto, driverId: pending.id }, now),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.schedule({ ...dto, matatuId: 99 }, now),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.schedule({ ...dto, matatuId: resting.id }, now),
      ).rejects.toThrow(BadRequestException);
      expect(trips).toHaveLength(0);
    });
  });

  describe('list and mine', () => {
    it('lists every trip, or only those with a status', async () => {
      addTrip();
      addTrip({ status: TripStatus.CANCELLED });

      expect(await service.list()).toHaveLength(2);
      expect(await service.list({ status: TripStatus.CANCELLED })).toHaveLength(
        1,
      );
    });

    it('lists only the trips of the driver asking', async () => {
      addTrip();
      addTrip({ driverId: grace.id });

      const mine = await service.mine(james.userId);

      expect(mine).toHaveLength(1);
      expect(mine[0].driverName).toBe('James Mwangi');
      expect(await service.mine(999)).toEqual([]);
    });
  });

  describe('start', () => {
    it('starts the driver’s scheduled trip', async () => {
      const trip = addTrip();

      const started = await service.start(james.userId, trip.id, now);

      expect(started.status).toBe(TripStatus.ACTIVE);
      expect(started.startedAt).toEqual(new Date(now));
    });

    it('cannot start a trip that belongs to another driver or does not exist', async () => {
      const trip = addTrip({ driverId: grace.id });

      await expect(service.start(james.userId, trip.id, now)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.start(james.userId, 99, now)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('cannot start a trip that is not waiting to start', async () => {
      const trip = addTrip({ status: TripStatus.CANCELLED });

      await expect(service.start(james.userId, trip.id, now)).rejects.toThrow(
        ConflictException,
      );
    });

    it('allows one running trip at a time', async () => {
      addTrip({ status: TripStatus.ACTIVE, startedAt: new Date(now - HOUR) });
      const next = addTrip();

      await expect(service.start(james.userId, next.id, now)).rejects.toThrow(
        ConflictException,
      );
    });

    it(`closes a trip left running for ${TRIP_MAX_HOURS} hours so the next one can start`, async () => {
      const forgotten = addTrip({
        status: TripStatus.ACTIVE,
        startedAt: new Date(now - TRIP_MAX_HOURS * HOUR - 1),
      });
      const next = addTrip();

      await service.start(james.userId, next.id, now);

      expect(forgotten.status).toBe(TripStatus.COMPLETED);
      expect(next.status).toBe(TripStatus.ACTIVE);
    });
  });

  describe('end', () => {
    it('ends a running trip and records when', async () => {
      const trip = addTrip({
        status: TripStatus.ACTIVE,
        startedAt: new Date(now - HOUR),
      });

      const ended = await service.end(james.userId, trip.id, now);

      expect(ended.status).toBe(TripStatus.COMPLETED);
      expect(ended.endedAt).toEqual(new Date(now));
    });

    it('cannot end a trip that has not started', async () => {
      const trip = addTrip();

      await expect(service.end(james.userId, trip.id, now)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('cancel', () => {
    it('cancels a scheduled trip', async () => {
      const trip = addTrip();

      expect((await service.cancel(trip.id)).status).toBe(TripStatus.CANCELLED);
    });

    it('tells the driver the trip was cancelled', async () => {
      const trip = addTrip();

      await service.cancel(trip.id);

      expect(notified).toEqual([
        {
          userIds: [james.userId],
          title: 'Trip cancelled',
          message: expect.stringContaining('Thika Road') as string,
        },
      ]);
    });

    it('cannot cancel a trip that is already on the road or does not exist', async () => {
      const running = addTrip({ status: TripStatus.ACTIVE });

      await expect(service.cancel(running.id)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.cancel(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('for passengers', () => {
    it('lists the trips running now on each route with the vehicle only', async () => {
      addTrip({ status: TripStatus.ACTIVE, startedAt: new Date(now - HOUR) });
      addTrip({
        routeId: closedRoute.id,
        status: TripStatus.ACTIVE,
        startedAt: new Date(now),
      });
      addTrip();
      addTrip({
        status: TripStatus.COMPLETED,
        startedAt: new Date(now - HOUR),
      });
      addTrip({
        status: TripStatus.ACTIVE,
        startedAt: new Date(now - 13 * HOUR),
      });
      addTrip({
        status: TripStatus.ACTIVE,
        startedAt: new Date(now),
        matatuId: null,
      });

      const running = await service.activeOnRoutes([thikaRoad.id], now);

      expect([...running.keys()]).toEqual([thikaRoad.id]);
      expect(running.get(thikaRoad.id)).toEqual([
        {
          id: 1,
          plate: 'KDM 482S',
          capacity: 14,
          saccoName: 'Super Metro',
          startedAt: new Date(now - HOUR),
        },
      ]);
    });

    it('counts the trips that were started on each route', async () => {
      addTrip({ status: TripStatus.ACTIVE, startedAt: new Date(now) });
      addTrip({
        status: TripStatus.COMPLETED,
        startedAt: new Date(now - HOUR),
      });
      addTrip();

      const counts = await service.startedCounts();

      expect(counts.get(thikaRoad.id)).toBe(2);
    });
  });
});