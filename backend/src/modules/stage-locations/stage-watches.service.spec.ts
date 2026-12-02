import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { StageLocation } from './entities/stage-location.entity';
import { StageWatch } from './entities/stage-watch.entity';
import { StageWatchesService } from './stage-watches.service';

type Condition = Partial<StageWatch>;

describe('StageWatchesService', () => {
  let watches: StageWatch[];
  let service: StageWatchesService;

  const matches = (watch: StageWatch, condition: Condition) =>
    Object.entries(condition).every(
      ([key, value]) => watch[key as keyof StageWatch] === value,
    );

  beforeEach(() => {
    watches = [];

    // Minimal in-memory stand-ins for the two TypeORM repositories.
    const watchesRepository = {
      existsBy: async (condition: Condition) =>
        watches.some((watch) => matches(watch, condition)),
      create: (data: Condition) => data as StageWatch,
      save: async (watch: StageWatch) => {
        watches.push(watch);
        return watch;
      },
      delete: async (condition: Condition) => {
        watches = watches.filter((watch) => !matches(watch, condition));
      },
      find: async ({ where }: { where: Condition }) =>
        watches.filter((watch) => matches(watch, where)),
    } as unknown as Repository<StageWatch>;
    const stagesRepository = {
      existsBy: async ({ id }: { id: number }) => id === 1 || id === 2,
    } as unknown as Repository<StageLocation>;

    service = new StageWatchesService(watchesRepository, stagesRepository);
  });

  it('watches a stage once, however many times it is asked', async () => {
    await service.watch(10, 1);
    await service.watch(10, 1);

    expect(watches).toHaveLength(1);
  });

  it('does not watch a stage that does not exist', async () => {
    await expect(service.watch(10, 99)).rejects.toThrow(NotFoundException);
  });

  it('stops watching a stage', async () => {
    await service.watch(10, 1);
    await service.unwatch(10, 1);

    expect(await service.watchedBy(10)).toEqual([]);
  });

  it('knows which stages a user watches and who watches a stage', async () => {
    await service.watch(10, 1);
    await service.watch(10, 2);
    await service.watch(20, 1);

    expect(await service.watchedBy(10)).toEqual([1, 2]);
    expect(await service.watchers(1)).toEqual([10, 20]);
  });
});