export type TripStatus = 'scheduled' | 'active' | 'completed' | 'cancelled';

export const TRIP_STATUS_LABEL: Record<TripStatus, string> = {
  scheduled: 'Scheduled',
  active: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const TRIP_STATUS_SEVERITY: Record<TripStatus, 'info' | 'success' | 'secondary' | 'danger'> =
  {
    scheduled: 'info',
    active: 'success',
    completed: 'secondary',
    cancelled: 'danger',
  };

export interface Trip {
  id: number;
  routeId: number;
  routeName: string;
  routeNumber: string | null;
  from: string;
  to: string;
  stageCount: number;
  vehicle: string | null;
  driverName: string | null;
  status: TripStatus;
  departureAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
}

export interface ScheduleTripRequest {
  routeId: number;
  driverId: number;
  matatuId: number;
  departureAt: string;
}

/** The trip's code as admins see it, for example TR-0007. */
export const tripCode = (id: number): string => `TR-${String(id).padStart(4, '0')}`;

/** A running matatu close to the passenger. */
export interface NearbyTrip {
  tripId: number;
  plate: string;
  routeName: string;
  routeNumber: string | null;
  atStage: string | null;
  meters: number;
}