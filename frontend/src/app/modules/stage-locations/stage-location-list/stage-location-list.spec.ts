import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { StageLocationsModule } from '../stage-locations-module';
import { StageLocationList } from './stage-location-list';

const URL = `${environment.apiUrl}/stage-locations`;
const thika = { id: 1, name: 'Thika', latitude: -1.0332, longitude: 37.0693 };

describe('StageLocationList', () => {
  let fixture: ComponentFixture<StageLocationList>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [StageLocationsModule],
      providers: [provideHttpClient(), provideHttpClientTesting(), ConfirmationService],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StageLocationList);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows each stage with its coordinates', async () => {
    http.expectOne(URL).flush([thika]);
    await fixture.whenStable();

    const row = page.querySelector('tbody tr')!;
    expect(row.textContent).toContain('Thika');
    expect(row.textContent).toContain('-1.0332');
    expect(row.textContent).toContain('37.0693');
  });

  it('opens the pop-up filled in with the stage to edit', async () => {
    http.expectOne(URL).flush([thika]);
    await fixture.whenStable();

    const edit = Array.from(page.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Edit'),
    )!;
    edit.click();
    await fixture.whenStable();

    const name = document.body.querySelector('#stage-name') as HTMLInputElement;
    expect(name.value).toBe('Thika');
  });
});