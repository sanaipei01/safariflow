import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StageLocation } from './entities/stage-location.entity';
import { StageWatch } from './entities/stage-watch.entity';
import { StageLocationsController } from './stage-locations.controller';
import { StageLocationsService } from './stage-locations.service';
import { StageWatchesController } from './stage-watches.controller';
import { StageWatchesService } from './stage-watches.service';

@Module({
  imports: [TypeOrmModule.forFeature([StageLocation, StageWatch])],
  controllers: [StageLocationsController, StageWatchesController],
  providers: [StageLocationsService, StageWatchesService],
  exports: [StageLocationsService, StageWatchesService],
})
export class StageLocationsModule {}