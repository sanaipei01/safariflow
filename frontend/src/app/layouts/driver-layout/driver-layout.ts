import { Component, DestroyRef, inject } from '@angular/core';
import { IsActiveMatchOptions } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-driver-layout',
  standalone: false,
  templateUrl: './driver-layout.html',
  // the driver app has the same phone frame as the passenger app
  styleUrl: '../passenger-layout/passenger-layout.css',
})
export class DriverLayout {
  protected readonly auth = inject(AuthService);
  protected readonly unread = inject(NotificationService).unread;

  constructor() {
    const notifications = inject(NotificationService);
    notifications.start();
    inject(DestroyRef).onDestroy(() => notifications.stop());
  }

  protected readonly activeOptions: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };

  protected readonly tabs = [
    { label: 'Home', url: '/driver', icon: 'pi-home' },
    { label: 'My Trips', url: '/driver/trips', icon: 'pi-calendar' },
    { label: 'My Vehicle', url: '/driver/vehicle', icon: 'pi-car' },
    { label: 'Notifications', url: '/driver/notifications', icon: 'pi-bell' },
    { label: 'Profile', url: '/driver/profile', icon: 'pi-user' },
  ];
}