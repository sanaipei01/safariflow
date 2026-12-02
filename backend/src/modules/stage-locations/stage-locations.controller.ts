import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateStageLocationDto } from './dto/create-stage-location.dto';
import { UpdateStageLocationDto } from './dto/update-stage-location.dto';
import { StageLocation } from './entities/stage-location.entity';
import { StageLocationsService } from './stage-locations.service';

@Controller('stage-locations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.OPERATOR)
export class StageLocationsController {
  constructor(private readonly service: StageLocationsService) {}

  /** Passengers and drivers read the locations too. */
  @Get()
  @Roles(...Object.values(Role))
  findAll(): Promise<StageLocation[]> {
    return this.service.findAll();
  }

  @Post()
  create(@Body() dto: CreateStageLocationDto): Promise<StageLocation> {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStageLocationDto,
  ): Promise<StageLocation> {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.service.remove(id);
  }
}