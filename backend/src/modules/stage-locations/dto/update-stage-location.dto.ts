import { PartialType } from '@nestjs/mapped-types';
import { CreateStageLocationDto } from './create-stage-location.dto';

export class UpdateStageLocationDto extends PartialType(
  CreateStageLocationDto,
) {}