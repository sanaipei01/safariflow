import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AppNotification } from '../models/notification.model';
import { NotificationService } from './notification.service';

const URL = `${environment.apiUrl}/notifications`;
const note = (id: number, read = false): AppNotification => ({
  id,
  title: 'Matatu at Githurai',
  message: `Arrived ${id}`,
  read,
  createdAt: '2026-11-25T09:00:00Z',
});

describe('NotificationService', () => {
  let service: NotificationService;
  let http: HttpTestingController;
  const spoken: string[] = [];

  beforeEach(() => {
    spoken.length = 0;
    vi.useFakeTimers();
    vi.stubGlobal('SpeechSynthesisUtterance', function (this: { text: string }, text: string) {
      this.text = text;
    });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak: (utterance: { text: string }) => spoken.push(utterance.text),
        cancel: () => {},
      },
    });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(NotificationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    service.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('counts the unread notifications', async () => {
    service.start();
    await vi.advanceTimersByTimeAsync(0);
    http.expectOne(URL).flush([note(1), note(2, true)]);

    expect(service.unread()).toBe(1);
  });

  it('reads only new notifications aloud, and only when voice is on', async () => {
    service.setVoice(true);
    spoken.length = 0;
    service.start();
    await vi.advanceTimersByTimeAsync(0);
    http.expectOne(URL).flush([note(1)]);
    expect(spoken).toEqual([]);

    await vi.advanceTimersByTimeAsync(15_000);
    http.expectOne(URL).flush([note(2), note(1)]);
    expect(spoken).toEqual(['Arrived 2']);

    service.setVoice(false);
    await vi.advanceTimersByTimeAsync(15_000);
    http.expectOne(URL).flush([note(3), note(2), note(1)]);
    expect(spoken).toEqual(['Arrived 2']);
  });

  it('marks one or all notifications as read', async () => {
    service.items.set([note(1), note(2)]);

    service.markRead(1);
    http.expectOne(`${URL}/1/read`).flush(null);
    expect(service.unread()).toBe(1);

    service.markAllRead();
    http.expectOne(`${URL}/read-all`).flush(null);
    expect(service.unread()).toBe(0);
  });

  it('remembers the voice choice', () => {
    service.setVoice(true);

    expect(localStorage.getItem('safariflow.voice')).toBe('true');
  });
});