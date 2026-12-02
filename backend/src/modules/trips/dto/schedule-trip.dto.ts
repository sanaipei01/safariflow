import { IsISO8601, IsInt, IsPositive } from 'class-validator';

export class ScheduleTripDto {
  @IsInt()
  @IsPositive()
  routeId: number;

  @IsInt()
  @IsPositive()
  driverId: number;

  @IsInt()
  @IsPositive()
  matatuId: number;

  @IsISO8601()
  departureAt: string;
}