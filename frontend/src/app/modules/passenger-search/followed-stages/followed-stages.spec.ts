import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { StageLocationService } from '../../../core/services/stage-location.service';
import { PassengerSearchModule } from '../passenger-search-module';
import { FollowedStages } from './followed-stages';

const stages = [
  { id: 1, name: 'Thika', latitude: -1.0332, longitude: 37.0693 },
  { id: 2, name: 'Githurai', latitude: -1.199, longitude: 36.914 },
];

describe('FollowedStages', () => {
  const unwatched: number[] = [];

  function render(watched: number[]) {
    unwatched.length = 0;
    TestBed.configureTestingModule({
      imports: [PassengerSearchModule],
      providers: [
        {
          provide: StageLocationService,
          useValue: {
            list: () => of(stages),
            watched: () => of(watched),
            unwatch: (id: number) => {
              unwatched.push(id);
              return of(undefined);
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(FollowedStages);
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  it('lists the stages the passenger follows', () => {
    const { page } = render([2]);

    const chips = Array.from(page.querySelectorAll('.chip')).map((chip) =>
      chip.textContent?.trim(),
    );
    expect(chips).toEqual(['Githurai']);
  });

  it('says how to follow a stage when there are none', () => {
    const { page } = render([]);

    expect(page.textContent).toContain('No stages yet');
  });

  it('stops following a stage', async () => {
    const { fixture, page } = render([1, 2]);

    page.querySelector<HTMLButtonElement>('.chip button')!.click();
    await fixture.whenStable();

    expect(unwatched).toEqual([1]);
    expect(page.querySelectorAll('.chip')).toHaveLength(1);
  });
});