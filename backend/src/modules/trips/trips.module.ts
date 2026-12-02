import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Driver } from '../drivers/entities/driver.entity';
import { Matatu } from '../matatus/entities/matatu.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { Route } from '../routes/entities/route.entity';
import { StageLocationsModule } from '../stage-locations/stage-locations.module';
import { Trip } from './entities/trip.entity';
import { TripTrackingService } from './trip-tracking.service';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Trip, Driver, Matatu, Route]),
    NotificationsModule,
    StageLocationsModule,
  ],
  controllers: [TripsController],
  providers: [TripsService, TripTrackingService],
  exports: [TripsService],
})
export class TripsModule {}