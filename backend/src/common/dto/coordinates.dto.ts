import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

/** A place on the map. `@Type` lets it also be read from a query string. */
export class CoordinatesDto {
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;
}