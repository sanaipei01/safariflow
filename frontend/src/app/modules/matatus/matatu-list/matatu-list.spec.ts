import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FormGroupDirective } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { Matatu } from '../models/matatu.model';
import { MatatuForm } from '../matatu-form/matatu-form';
import { MatatusModule } from '../matatus-module';
import { MatatuList } from './matatu-list';

const sacco = { id: 1, name: 'Super Metro', registrationNumber: 'SAC/001', phone: null };

const matatu: Matatu = {
  id: 1,
  plateNumber: 'KDA 123A',
  capacity: 33,
  status: 'active',
  saccoId: 1,
  sacco,
};

describe('MatatuList', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatatusModule],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ConfirmationService,
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function flushSaccos(): void {
    http.match(`${environment.apiUrl}/saccos`).forEach((request) => request.flush([sacco]));
  }

  async function render(matatus: Matatu[]): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(MatatuList);
    fixture.detectChanges();
    flushSaccos();
    http.expectOne(`${environment.apiUrl}/matatus`).flush(matatus);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows each matatu with its SACCO and status', async () => {
    const page = await render([matatu]);

    expect(page.textContent).toContain('KDA 123A');
    expect(page.textContent).toContain('Super Metro');
    expect(page.textContent).toContain('33 seats');
    expect(page.querySelector('.p-tag')?.textContent).toContain('Active');
  });

  it('tells the user when there are no matatus', async () => {
    const page = await render([]);

    expect(page.textContent).toContain('No matatus found.');
  });

  it('opens the add form as a dialog and can cancel without saving', async () => {
    const fixture = TestBed.createComponent(MatatuList);
    fixture.detectChanges();
    flushSaccos();
    http.expectOne(`${environment.apiUrl}/matatus`).flush([]);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const addButton = Array.from(page.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Add matatu'),
    );
    addButton?.click();
    fixture.detectChanges();

    const form = fixture.debugElement.query(By.directive(MatatuForm))
      .componentInstance as MatatuForm;
    expect(form.visible()).toBe(true);
    expect(page.querySelector('[role="dialog"]')).not.toBeNull();

    const cancelButton = Array.from(page.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Cancel'),
    );
    cancelButton?.click();
    fixture.detectChanges();

    expect(form.visible()).toBe(false);
    expect(page.textContent).not.toContain('Enter a Kenyan plate number');
    http.expectNone(
      (request) => request.url === `${environment.apiUrl}/matatus` && request.method === 'POST',
    );
  });

  it('closes the add dialog only after saving, then refreshes the list', async () => {
    const fixture = TestBed.createComponent(MatatuList);
    fixture.detectChanges();
    flushSaccos();
    http.expectOne(`${environment.apiUrl}/matatus`).flush([]);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    Array.from(page.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Add matatu'))
      ?.click();
    fixture.detectChanges();

    const form = fixture.debugElement.query(By.directive(MatatuForm))
      .componentInstance as MatatuForm;
    const formGroup = fixture.debugElement
      .query(By.directive(FormGroupDirective))
      .injector.get(FormGroupDirective).control;
    formGroup.patchValue({ plateNumber: 'KDA 123A', saccoId: 1 });
    fixture.detectChanges();

    Array.from(page.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Save matatu'))
      ?.click();
    fixture.detectChanges();
    expect(form.visible()).toBe(true);

    const request = http.expectOne(`${environment.apiUrl}/matatus`);
    expect(request.request.method).toBe('POST');
    request.flush(matatu);
    http.expectOne(`${environment.apiUrl}/matatus`).flush([matatu]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(form.visible()).toBe(false);
    expect(page.textContent).toContain('Matatu saved successfully.');
    expect(page.textContent).toContain('KDA 123A');
  });
});
