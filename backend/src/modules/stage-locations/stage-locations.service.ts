import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateStageLocationDto } from './dto/create-stage-location.dto';
import { UpdateStageLocationDto } from './dto/update-stage-location.dto';
import { StageLocation } from './entities/stage-location.entity';

@Injectable()
export class StageLocationsService {
  constructor(
    @InjectRepository(StageLocation)
    private readonly repository: Repository<StageLocation>,
  ) {}

  async create(dto: CreateStageLocationDto): Promise<StageLocation> {
    await this.assertNameIsFree(dto.name);
    return this.repository.save(this.repository.create(dto));
  }

  findAll(): Promise<StageLocation[]> {
    return this.repository.find({ order: { name: 'ASC' } });
  }

  async update(
    id: number,
    dto: UpdateStageLocationDto,
  ): Promise<StageLocation> {
    const stage = await this.findOne(id);
    if (dto.name) {
      await this.assertNameIsFree(dto.name, id);
    }
    return this.repository.save(Object.assign(stage, dto));
  }

  async remove(id: number): Promise<void> {
    await this.repository.remove(await this.findOne(id));
  }

  private async findOne(id: number): Promise<StageLocation> {
    const stage = await this.repository.findOneBy({ id });
    if (!stage) {
      throw new NotFoundException('Stage not found');
    }
    return stage;
  }

  /** Stage names are matched without regard to capital letters. */
  private async assertNameIsFree(
    name: string,
    ignoreId?: number,
  ): Promise<void> {
    const clash = (await this.repository.find()).find(
      (stage) =>
        stage.name.toLowerCase() === name.toLowerCase() &&
        stage.id !== ignoreId,
    );
    if (clash) {
      throw new ConflictException('This stage already has a location');
    }
  }
}