export enum TripStatus {
  SCHEDULED = 'scheduled',
  /** On the road: the driver has started it and not ended it yet. */
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}