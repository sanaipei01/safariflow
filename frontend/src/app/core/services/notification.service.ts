import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { EMPTY, Subscription, catchError, switchMap, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AppNotification } from '../models/notification.model';
import { speak, stopSpeaking } from '../utils/speech';

const POLL_MS = 15_000;
const VOICE_KEY = 'safariflow.voice';

/** The signed-in user's notifications, checked every few seconds while the app is open. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/notifications`;

  readonly items = signal<AppNotification[]>([]);
  readonly unread = computed(() => this.items().filter((item) => !item.read).length);
  readonly voice = signal(this.savedVoice());

  private polling?: Subscription;
  /** Ids already seen, so that only new notifications are read aloud. */
  private seen: Set<number> | null = null;

  start(): void {
    this.polling ??= timer(0, POLL_MS)
      .pipe(
        switchMap(() => this.http.get<AppNotification[]>(this.url).pipe(catchError(() => EMPTY))),
      )
      .subscribe((items) => this.receive(items));
  }

  stop(): void {
    this.polling?.unsubscribe();
    this.polling = undefined;
    this.seen = null;
    this.items.set([]);
    stopSpeaking();
  }

  markRead(id: number): void {
    this.http.patch<void>(`${this.url}/${id}/read`, {}).subscribe(() => {
      this.items.update((items) =>
        items.map((item) => (item.id === id ? { ...item, read: true } : item)),
      );
    });
  }

  markAllRead(): void {
    this.http.patch<void>(`${this.url}/read-all`, {}).subscribe(() => {
      this.items.update((items) => items.map((item) => ({ ...item, read: true })));
    });
  }

  /** Turning it on from a tap also lets the browser start speaking. */
  setVoice(on: boolean): void {
    this.voice.set(on);
    try {
      localStorage.setItem(VOICE_KEY, String(on));
    } catch {
      // the choice then lasts until the page is closed
    }
    if (on) {
      speak('Voice alerts are on');
    } else {
      stopSpeaking();
    }
  }

  private receive(items: AppNotification[]): void {
    const fresh = this.seen ? items.filter((item) => !item.read && !this.seen!.has(item.id)) : [];
    this.seen = new Set(items.map((item) => item.id));
    this.items.set(items);
    // only the newest is read, so several arriving together never queue up
    if (this.voice() && fresh.length) {
      speak(fresh[0].message);
    }
  }

  private savedVoice(): boolean {
    try {
      return localStorage.getItem(VOICE_KEY) === 'true';
    } catch {
      return false;
    }
  }
}