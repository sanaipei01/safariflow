import { IsEnum, IsOptional } from 'class-validator';
import { TripStatus } from '../enums/trip-status.enum';

export class ListTripsQueryDto {
  @IsOptional()
  @IsEnum(TripStatus)
  status?: TripStatus;
}