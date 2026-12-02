import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppNotification } from '../../core/models/notification.model';
import { NotificationService } from '../../core/services/notification.service';
import { SharedModule } from '../shared-module';
import { NotificationList } from './notification-list';

describe('NotificationList', () => {
  const items = signal<AppNotification[]>([]);
  const service = {
    items,
    unread: () => items().filter((item) => !item.read).length,
    voice: signal(false),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    setVoice: vi.fn(),
  };

  function render() {
    TestBed.configureTestingModule({
      imports: [SharedModule],
      providers: [{ provide: NotificationService, useValue: service }],
    });
    const fixture = TestBed.createComponent(NotificationList);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('says when there is nothing yet', () => {
    items.set([]);

    expect(render().textContent).toContain('Nothing yet');
  });

  it('lists notifications and marks one as read when tapped', () => {
    items.set([
      {
        id: 4,
        title: 'Matatu at Thika',
        message: 'KDM 482S arrived',
        read: false,
        createdAt: '2026-11-25T09:00:00Z',
      },
    ]);
    const page = render();

    const item = page.querySelector('.item') as HTMLButtonElement;
    expect(item.textContent).toContain('KDM 482S arrived');
    expect(item.classList).toContain('unread');

    item.click();
    expect(service.markRead).toHaveBeenCalledWith(4);
  });

  it('turns voice alerts on and off', () => {
    items.set([]);
    const page = render();

    const box = page.querySelector('input[type=checkbox]') as HTMLInputElement;
    box.checked = true;
    box.dispatchEvent(new Event('change'));

    expect(service.setVoice).toHaveBeenCalledWith(true);
  });
});