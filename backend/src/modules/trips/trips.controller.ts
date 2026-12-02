import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CoordinatesDto } from '../../common/dto/coordinates.dto';
import { User } from '../users/entities/user.entity';
import { ListTripsQueryDto } from './dto/list-trips-query.dto';
import { ScheduleTripDto } from './dto/schedule-trip.dto';
import { NearbyQueryDto } from './dto/nearby-query.dto';
import { NearbyTrip, TripTrackingService } from './trip-tracking.service';
import { TripsService, TripView } from './trips.service';

@Controller('trips')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TripsController {
  constructor(
    private readonly tripsService: TripsService,
    private readonly tracking: TripTrackingService,
  ) {}

  @Post()
  @Roles(Role.ADMIN, Role.OPERATOR)
  schedule(@Body() dto: ScheduleTripDto): Promise<TripView> {
    return this.tripsService.schedule(dto);
  }

  @Get()
  @Roles(Role.ADMIN, Role.OPERATOR)
  list(@Query() query: ListTripsQueryDto): Promise<TripView[]> {
    return this.tripsService.list(query);
  }

  @Patch(':id/cancel')
  @Roles(Role.ADMIN, Role.OPERATOR)
  cancel(@Param('id', ParseIntPipe) id: number): Promise<TripView> {
    return this.tripsService.cancel(id);
  }

  @Get('mine')
  @Roles(Role.DRIVER)
  mine(@CurrentUser() user: User): Promise<TripView[]> {
    return this.tripsService.mine(user.id);
  }

  /** The matatus running near a place. Everyone signed in may ask. */
  @Get('nearby')
  @Roles(...Object.values(Role))
  nearby(@Query() place: NearbyQueryDto): Promise<NearbyTrip[]> {
    return this.tracking.nearby(place);
  }

  @Patch(':id/start')
  @Roles(Role.DRIVER)
  start(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<TripView> {
    return this.tripsService.start(user.id, id);
  }

  @Patch(':id/end')
  @Roles(Role.DRIVER)
  end(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<TripView> {
    return this.tripsService.end(user.id, id);
  }

  @Patch(':id/position')
  @Roles(Role.DRIVER)
  @HttpCode(204)
  position(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() position: CoordinatesDto,
  ): Promise<void> {
    return this.tracking.updatePosition(user.id, id, position);
  }
}