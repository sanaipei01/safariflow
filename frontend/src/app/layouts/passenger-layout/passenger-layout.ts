import { Component, DestroyRef, inject } from '@angular/core';
import { IsActiveMatchOptions } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-passenger-layout',
  standalone: false,
  templateUrl: './passenger-layout.html',
  styleUrl: './passenger-layout.css',
})
export class PassengerLayout {
  protected readonly auth = inject(AuthService);
  protected readonly unread = inject(NotificationService).unread;

  constructor() {
    const notifications = inject(NotificationService);
    notifications.start();
    inject(DestroyRef).onDestroy(() => notifications.stop());
  }

  // the Find Matatu tab stays lit when the address carries the chosen stages
  protected readonly activeOptions: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };

  protected readonly tabs = [
    { label: 'Home', url: '/passenger', icon: 'pi-home' },
    { label: 'Find Matatu', url: '/passenger/find', icon: 'pi-search' },
    { label: 'Notifications', url: '/passenger/notifications', icon: 'pi-bell' },
    { label: 'Profile', url: '/passenger/profile', icon: 'pi-user' },
  ];
}