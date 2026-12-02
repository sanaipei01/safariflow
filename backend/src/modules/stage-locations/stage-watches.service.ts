import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StageLocation } from './entities/stage-location.entity';
import { StageWatch } from './entities/stage-watch.entity';

@Injectable()
export class StageWatchesService {
  constructor(
    @InjectRepository(StageWatch)
    private readonly watches: Repository<StageWatch>,
    @InjectRepository(StageLocation)
    private readonly stages: Repository<StageLocation>,
  ) {}

  /** Starts watching a stage. Watching it twice is fine. */
  async watch(userId: number, stageLocationId: number): Promise<void> {
    if (!(await this.stages.existsBy({ id: stageLocationId }))) {
      throw new NotFoundException('Stage not found');
    }
    if (!(await this.watches.existsBy({ userId, stageLocationId }))) {
      await this.watches.save(this.watches.create({ userId, stageLocationId }));
    }
  }

  async unwatch(userId: number, stageLocationId: number): Promise<void> {
    await this.watches.delete({ userId, stageLocationId });
  }

  /** The ids of the stages a user is watching. */
  async watchedBy(userId: number): Promise<number[]> {
    const watches = await this.watches.find({ where: { userId } });
    return watches.map((watch) => watch.stageLocationId);
  }

  /** The users to tell when a matatu reaches a stage. */
  async watchers(stageLocationId: number): Promise<number[]> {
    const watches = await this.watches.find({ where: { stageLocationId } });
    return watches.map((watch) => watch.userId);
  }
}