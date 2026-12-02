import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Driver } from '../../drivers/entities/driver.entity';
import { Matatu } from '../../matatus/entities/matatu.entity';
import { Route } from '../../routes/entities/route.entity';
import { TripStatus } from '../enums/trip-status.enum';

/**
 * A run of one matatu along one route with one driver. An operator schedules
 * it, the driver starts and ends it. The vehicle and the departure time are
 * only empty on the first trips, which drivers started live.
 */
@Entity('trips')
export class Trip {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  driverId: number;

  @ManyToOne(() => Driver, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'driverId' })
  driver: Driver;

  @Column({ type: 'int', nullable: true })
  matatuId: number | null;

  @ManyToOne(() => Matatu, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'matatuId' })
  matatu: Matatu | null;

  @Column()
  routeId: number;

  @ManyToOne(() => Route, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'routeId' })
  route: Route;

  @Column({
    type: 'simple-enum',
    enum: TripStatus,
    default: TripStatus.SCHEDULED,
  })
  status: TripStatus;

  @Column({ type: 'datetime', nullable: true })
  departureAt: Date | null;

  @Column({ type: 'datetime', nullable: true })
  startedAt: Date | null;

  @Column({ type: 'datetime', nullable: true })
  endedAt: Date | null;

  /** Where the matatu was last seen, shared by the driver's phone while the trip runs. */
  @Column({ type: 'float', nullable: true })
  lastLatitude: number | null;

  @Column({ type: 'float', nullable: true })
  lastLongitude: number | null;

  @Column({ type: 'datetime', nullable: true })
  lastSeenAt: Date | null;

  /** The stage the matatu is at right now, so each arrival is announced only once. */
  @Column({ type: 'varchar', nullable: true })
  atStage: string | null;

  @CreateDateColumn()
  createdAt: Date;
}