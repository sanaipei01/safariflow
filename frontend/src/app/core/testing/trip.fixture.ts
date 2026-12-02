import { Trip } from '../models/trip.model';

export function buildTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 7,
    routeId: 1,
    routeName: 'Nairobi - Thika',
    routeNumber: '237',
    from: 'Nairobi CBD',
    to: 'Thika',
    stageCount: 3,
    vehicle: 'KDA 123A',
    driverName: 'Joseph Kamau',
    status: 'scheduled',
    departureAt: '2999-01-01T08:00:00Z',
    startedAt: null,
    endedAt: null,
    ...overrides,
  };
}