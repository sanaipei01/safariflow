import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { User } from '../users/entities/user.entity';
import { StageWatchesService } from './stage-watches.service';

/** Any signed-in user can ask to be told when a matatu reaches a stage. */
@Controller('stage-locations')
@UseGuards(JwtAuthGuard)
export class StageWatchesController {
  constructor(private readonly watches: StageWatchesService) {}

  @Get('watched')
  watched(@CurrentUser() user: User): Promise<number[]> {
    return this.watches.watchedBy(user.id);
  }

  @Put(':id/watch')
  @HttpCode(204)
  watch(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.watches.watch(user.id, id);
  }

  @Delete(':id/watch')
  @HttpCode(204)
  unwatch(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.watches.unwatch(user.id, id);
  }
}