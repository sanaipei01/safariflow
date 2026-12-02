import { Repository } from 'typeorm';
import { Route } from '../routes/entities/route.entity';
import { Stage } from '../routes/entities/stage.entity';
import { ActiveTrip, TripsService } from '../trips/trips.service';
import { matchRoutes, RouteSearchService } from './route-search.service';

function buildRoute(
  id: number,
  name: string,
  stages: string[],
  extra: Partial<Route> = {},
): Route {
  return {
    id,
    name,
    routeNumber: null,
    fare: null,
    isActive: true,
    ...extra,
    stages: stages.map((stage, index) => ({
      name: stage,
      sequence: index + 1,
    })) as Stage[],
  } as Route;
}

const thika = buildRoute(1, 'Thika Road', ['CBD', 'Githurai', 'Thika'], {
  routeNumber: '237',
  fare: 100,
});
const express = buildRoute(2, 'Thika Express', ['CBD', 'Thika']);
const westlands = buildRoute(3, 'Westlands', ['CBD', 'Westlands']);

describe('matchRoutes', () => {
  it('returns the stops between the two stages, shortest ride first', () => {
    const matches = matchRoutes([thika, express, westlands], 'CBD', 'Thika');

    expect(matches.map((match) => match.routeName)).toEqual([
      'Thika Express',
      'Thika Road',
    ]);
    expect(matches[1].stops).toEqual(['CBD', 'Githurai', 'Thika']);
  });

  it('carries the route number and fare', () => {
    const [match] = matchRoutes([thika], 'CBD', 'Thika');

    expect(match).toMatchObject({ routeNumber: '237', fare: 100 });
  });

  it('also matches the way back, with the stops in reverse', () => {
    const [match] = matchRoutes([thika], 'Thika', 'CBD');

    expect(match).toMatchObject({
      routeName: 'Thika Road',
      routeNumber: '237',
      fare: 100,
    });
    expect(match.stops).toEqual(['Thika', 'Githurai', 'CBD']);
  });

  it('reverses only the stops between the two stages', () => {
    const [match] = matchRoutes([thika], 'Thika', 'Githurai');

    expect(match.stops).toEqual(['Thika', 'Githurai']);
  });

  it('ignores capital letters and finds stages in the middle of a route', () => {
    const matches = matchRoutes([thika], 'githurai', 'THIKA');

    expect(matches[0].stops).toEqual(['Githurai', 'Thika']);
  });

  it('finds nothing when a stage is not on the route', () => {
    expect(matchRoutes([thika], 'CBD', 'Westlands')).toEqual([]);
  });
});

const kdaTrip: ActiveTrip = {
  id: 7,
  plate: 'KDA 123A',
  capacity: 14,
  saccoName: null,
  startedAt: new Date('2026-11-24T09:00:00Z'),
};

describe('RouteSearchService', () => {
  let routes: Route[];
  let query: unknown;
  const service = new RouteSearchService(
    {
      find: async (options: unknown) => {
        query = options;
        return routes;
      },
    } as unknown as Repository<Route>,
    {
      activeOnRoutes: async () => new Map([[1, [kdaTrip]]]),
      startedCounts: async () =>
        new Map([
          [1, 4],
          [3, 9],
        ]),
    } as unknown as TripsService,
  );

  beforeEach(() => {
    routes = [thika, westlands];
    query = null;
  });

  it('lists each stage once, in alphabetical order', async () => {
    routes = [thika, express];

    expect(await service.stages()).toEqual(['CBD', 'Githurai', 'Thika']);
  });

  it('only looks at active routes', async () => {
    await service.search('CBD', 'Thika');

    expect(query).toMatchObject({ where: { isActive: true } });
  });

  it('adds the matatus running on each route found', async () => {
    routes = [thika, westlands];

    const [found] = await service.search('CBD', 'Thika');

    expect(found.routeName).toBe('Thika Road');
    expect(found.trips).toEqual([kdaTrip]);
  });

  it('gives an empty list for a route with nothing running', async () => {
    routes = [express];

    const [found] = await service.search('CBD', 'Thika');

    expect(found.trips).toEqual([]);
  });

  it('ranks the popular routes by trips started, then by name', async () => {
    routes = [thika, express, westlands];

    const popular = await service.popular();

    expect(popular.map((route) => route.routeName)).toEqual([
      'Westlands',
      'Thika Road',
      'Thika Express',
    ]);
    expect(popular[1]).toMatchObject({
      routeNumber: '237',
      fare: 100,
      stops: ['CBD', 'Githurai', 'Thika'],
    });
  });

  it('lists only as many popular routes as asked for', async () => {
    routes = [thika, express, westlands];

    expect(await service.popular(2)).toHaveLength(2);
  });

  it('refuses a search from a stage to itself', async () => {
    await expect(service.search('CBD', 'cbd')).rejects.toThrow(
      'Choose two different stages',
    );
  });
});