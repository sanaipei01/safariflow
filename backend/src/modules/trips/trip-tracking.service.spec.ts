import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Driver } from '../drivers/entities/driver.entity';
import { Matatu } from '../matatus/entities/matatu.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { Route } from '../routes/entities/route.entity';
import { StageLocation } from '../stage-locations/entities/stage-location.entity';
import { StageLocationsService } from '../stage-locations/stage-locations.service';
import { StageWatchesService } from '../stage-locations/stage-watches.service';
import { Trip } from './entities/trip.entity';
import { TripStatus } from './enums/trip-status.enum';
import { TripTrackingService } from './trip-tracking.service';

const now = Date.UTC(2026, 10, 25, 12);
const james = { id: 1, userId: 10 } as Driver;

const route = {
  id: 1,
  name: 'Thika Road',
  routeNumber: '237',
  stages: [{ name: 'Nairobi CBD' }, { name: 'Githurai' }, { name: 'Thika' }],
} as Route;
const hiace = { id: 1, plateNumber: 'KDM 482S' } as Matatu;

const githurai = {
  id: 2,
  name: 'Githurai',
  latitude: -1.199,
  longitude: 36.914,
};
const kasarani = {
  id: 9,
  name: 'Kasarani',
  latitude: -1.22,
  longitude: 36.897,
};
const atGithurai = { latitude: -1.1992, longitude: 36.9141 };
const onTheRoad = { latitude: -1.25, longitude: 36.85 };

describe('TripTrackingService', () => {
  let trip: Trip;
  let notified: { userIds: number[]; title: string; message: string }[];
  let service: TripTrackingService;

  beforeEach(() => {
    trip = {
      id: 1,
      driverId: james.id,
      status: TripStatus.ACTIVE,
      route,
      matatu: hiace,
      lastLatitude: null,
      lastLongitude: null,
      lastSeenAt: null,
      atStage: null,
    } as Trip;
    notified = [];

    // Minimal stand-ins for the repositories and the services it works with.
    const tripsRepository = {
      findOne: async ({
        where,
      }: {
        where: { id: number; driverId: number };
      }) =>
        trip.id === where.id && trip.driverId === where.driverId ? trip : null,
      find: async ({ where }: { where: { status: TripStatus } }) =>
        trip.status === where.status ? [trip] : [],
      save: async (saved: Trip) => saved,
    } as unknown as Repository<Trip>;
    const driversRepository = {
      findOneBy: async ({ userId }: { userId: number }) =>
        userId === james.userId ? james : null,
    } as unknown as Repository<Driver>;
    const stageLocations = {
      findAll: async () => [githurai, kasarani] as StageLocation[],
    } as StageLocationsService;
    const watches = {
      watchers: async (stageId: number) =>
        stageId === githurai.id ? [50, 51] : [],
    } as StageWatchesService;
    const notifications = {
      notifyMany: async (userIds: number[], title: string, message: string) => {
        notified.push({ userIds, title, message });
      },
    } as NotificationsService;

    service = new TripTrackingService(
      tripsRepository,
      driversRepository,
      stageLocations,
      watches,
      notifications,
    );
  });

  describe('updatePosition', () => {
    it('remembers where the matatu is and when it was seen', async () => {
      await service.updatePosition(10, 1, onTheRoad, now);

      expect(trip).toMatchObject({ lastLatitude: -1.25, lastLongitude: 36.85 });
      expect(trip.lastSeenAt).toEqual(new Date(now));
      expect(notified).toHaveLength(0);
    });

    it('tells the watchers of a stage when the matatu arrives, once', async () => {
      await service.updatePosition(10, 1, atGithurai, now);
      await service.updatePosition(10, 1, atGithurai, now + 10_000);

      expect(notified).toEqual([
        {
          userIds: [50, 51],
          title: 'Matatu at Githurai',
          message: 'KDM 482S on 237 has arrived at Githurai.',
        },
      ]);
      expect(trip.atStage).toBe('Githurai');
    });

    it('announces the stage again after the matatu has left and come back', async () => {
      await service.updatePosition(10, 1, atGithurai, now);
      await service.updatePosition(10, 1, onTheRoad, now + 60_000);
      await service.updatePosition(10, 1, atGithurai, now + 120_000);

      expect(notified).toHaveLength(2);
    });

    it('does not repeat the alert when the position jitters around the stage', async () => {
      const edge = { latitude: -1.20125, longitude: 36.914 }; // about 250 m away
      await service.updatePosition(10, 1, atGithurai, now);
      await service.updatePosition(10, 1, edge, now + 15_000);
      await service.updatePosition(10, 1, atGithurai, now + 30_000);

      expect(notified).toHaveLength(1);
    });

    it('counts the matatu as gone once it is well away from the stage', async () => {
      const gone = { latitude: -1.2026, longitude: 36.914 }; // about 400 m away
      await service.updatePosition(10, 1, atGithurai, now);
      await service.updatePosition(10, 1, gone, now + 15_000);

      expect(trip.atStage).toBeNull();
    });

    it('ignores stages that are not on the trip route', async () => {
      await service.updatePosition(
        10,
        1,
        { latitude: -1.22, longitude: 36.897 },
        now,
      );

      expect(trip.atStage).toBeNull();
    });

    it("only accepts the position of the driver's own running trip", async () => {
      await expect(
        service.updatePosition(99, 1, onTheRoad, now),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.updatePosition(10, 7, onTheRoad, now),
      ).rejects.toThrow(NotFoundException);
      trip.status = TripStatus.SCHEDULED;
      await expect(
        service.updatePosition(10, 1, onTheRoad, now),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('nearby', () => {
    const passenger = { latitude: -1.2, longitude: 36.91 };

    beforeEach(async () => {
      await service.updatePosition(10, 1, atGithurai, now);
    });

    it('lists a running matatu close to the passenger with its distance', async () => {
      const [found] = await service.nearby(passenger, now + 30_000);

      expect(found).toMatchObject({
        tripId: 1,
        plate: 'KDM 482S',
        routeName: 'Thika Road',
        routeNumber: '237',
        atStage: 'Githurai',
      });
      expect(found.meters).toBeGreaterThan(300);
      expect(found.meters).toBeLessThan(600);
    });

    it('leaves out matatus that are far away', async () => {
      const far = { latitude: -1.0332, longitude: 37.0693 };

      expect(await service.nearby(far, now)).toEqual([]);
    });

    it('leaves out a matatu whose phone stopped sharing', async () => {
      expect(await service.nearby(passenger, now + 5 * 60_000)).toEqual([]);
    });

    it('leaves out trips that are not running', async () => {
      trip.status = TripStatus.COMPLETED;

      expect(await service.nearby(passenger, now)).toEqual([]);
    });
  });
});