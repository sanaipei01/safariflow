import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { StageLocation } from './entities/stage-location.entity';
import { StageLocationsService } from './stage-locations.service';

const buildStage = (overrides: Partial<StageLocation> = {}): StageLocation => ({
  id: 1,
  name: 'Nairobi CBD',
  latitude: -1.2864,
  longitude: 36.8172,
  ...overrides,
});

describe('StageLocationsService', () => {
  let stages: StageLocation[];
  let service: StageLocationsService;

  beforeEach(() => {
    stages = [buildStage()];

    // A minimal in-memory stand-in for the TypeORM repository.
    const repository = {
      find: async () => [...stages],
      findOneBy: async ({ id }: { id: number }) =>
        stages.find((stage) => stage.id === id) ?? null,
      create: (data: Partial<StageLocation>) => data as StageLocation,
      save: async (stage: StageLocation) => {
        if (!stage.id) {
          stage.id = stages.length + 1;
          stages.push(stage);
        }
        return stage;
      },
      remove: async (stage: StageLocation) => {
        stages = stages.filter((item) => item.id !== stage.id);
      },
    } as unknown as Repository<StageLocation>;

    service = new StageLocationsService(repository);
  });

  it('saves a new stage location', async () => {
    const created = await service.create({
      name: 'Thika',
      latitude: -1.0332,
      longitude: 37.0693,
    });

    expect(created.id).toBe(2);
    expect(stages).toHaveLength(2);
  });

  it('does not accept a stage name twice, whatever the capital letters', async () => {
    await expect(
      service.create({ name: 'nairobi cbd', latitude: 0, longitude: 0 }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('moves a stage to a new place', async () => {
    const updated = await service.update(1, {
      latitude: -1.29,
      longitude: 36.82,
    });

    expect(updated.latitude).toBe(-1.29);
    expect(updated.name).toBe('Nairobi CBD');
  });

  it('lets a stage keep its own name when it is updated', async () => {
    await expect(
      service.update(1, { name: 'Nairobi CBD' }),
    ).resolves.toBeDefined();
  });

  it('says so when the stage does not exist', async () => {
    await expect(service.update(9, {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.remove(9)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('removes a stage location', async () => {
    await service.remove(1);

    expect(stages).toHaveLength(0);
  });

  it('lists the stages by name', async () => {
    expect(await service.findAll()).toHaveLength(1);
  });
});