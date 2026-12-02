import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { GeolocationService } from '../../../core/services/geolocation.service';
import { StageLocationService } from '../../../core/services/stage-location.service';
import { TripService } from '../../../core/services/trip.service';
import { PassengerSearchModule } from '../passenger-search-module';
import { NearbyStages } from './nearby-stages';

const stages = [
  { id: 1, name: 'Thika', latitude: -1.0332, longitude: 37.0693 },
  { id: 2, name: 'Nairobi CBD', latitude: -1.2864, longitude: 36.8172 },
  { id: 3, name: 'Githurai', latitude: -1.199, longitude: 36.914 },
];

const running = [
  {
    tripId: 1,
    plate: 'KDM 482S',
    routeName: 'Thika Road',
    routeNumber: '237',
    atStage: 'Githurai',
    meters: 460,
  },
];

describe('NearbyStages', () => {
  const watchCalls: number[] = [];
  let fixture: ComponentFixture<NearbyStages>;
  let page: HTMLElement;
  let position: () => Promise<{ latitude: number; longitude: number }>;

  beforeEach(() => {
    watchCalls.length = 0;
    position = async () => ({ latitude: -1.2, longitude: 36.91 });
    TestBed.configureTestingModule({
      imports: [PassengerSearchModule],
      providers: [
        { provide: GeolocationService, useValue: { current: () => position() } },
        {
          provide: StageLocationService,
          useValue: {
            list: () => of(stages),
            watched: () => of([3]),
            watch: (id: number) => {
              watchCalls.push(id);
              return of(undefined);
            },
            unwatch: () => of(undefined),
          },
        },
        { provide: TripService, useValue: { nearby: () => of(running) } },
      ],
    });
    fixture = TestBed.createComponent(NearbyStages);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  const findButton = () => page.querySelector('button') as HTMLButtonElement;

  it('lists the closest stage first, with its distance and a map', async () => {
    findButton().click();
    await fixture.whenStable();

    const names = Array.from(page.querySelectorAll('.item:has(.pi-map-marker) strong')).map(
      (n) => n.textContent,
    );
    expect(names).toEqual(['Githurai', 'Nairobi CBD', 'Thika']);
    expect(page.querySelector('.item small')?.textContent).toContain('m away');
    expect(page.querySelector('iframe')).not.toBeNull();
    expect(page.querySelector('a')?.getAttribute('href')).toContain('google.com/maps/dir');
  });

  it('says so when the location cannot be had', async () => {
    position = async () => {
      throw new Error('denied');
    };
    findButton().click();
    await fixture.whenStable();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('your location');
    expect(page.querySelector('iframe')).toBeNull();
  });

  it('sends every Directions link from the passenger to that stage on foot', async () => {
    findButton().click();
    await fixture.whenStable();

    const links = Array.from(
      page.querySelectorAll<HTMLAnchorElement>('a[href*="google.com/maps/dir"]'),
    );
    const nearestFirst = [stages[2], stages[1], stages[0]];
    expect(links.length).toBe(3);
    links.forEach((link, i) => {
      const href = link.getAttribute('href') ?? '';
      expect(href).toContain('origin=-1.2,36.91');
      expect(href).toContain(
        `destination=${nearestFirst[i].latitude},${nearestFirst[i].longitude}`,
      );
      expect(href).toContain('travelmode=walking');
    });
  });

  it('stops offering directions when the location is lost on refresh', async () => {
    findButton().click();
    await fixture.whenStable();
    position = async () => {
      throw new Error('denied');
    };
    (page.querySelector('p-button button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(page.querySelector('a[href*="google.com/maps/dir"]')).toBeNull();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('your location');
  });

  it('shows the matatus running near the passenger', async () => {
    findButton().click();
    await fixture.whenStable();

    expect(page.textContent).toContain('KDM 482S');
    expect(page.textContent).toContain('at Githurai');
  });

  it('asks to be told when a matatu reaches a stage', async () => {
    findButton().click();
    await fixture.whenStable();

    const bells = page.querySelectorAll<HTMLButtonElement>('.bell');
    expect(bells[0].getAttribute('aria-pressed')).toBe('true');
    expect(bells[1].getAttribute('aria-pressed')).toBe('false');

    bells[1].click();
    await fixture.whenStable();

    expect(watchCalls).toEqual([2]);
    expect(page.querySelectorAll('.bell')[1].getAttribute('aria-pressed')).toBe('true');
  });
});