import { Component } from '@angular/core';

/** The shared notifications page, with the stages the passenger follows at the top. */
@Component({
  selector: 'app-passenger-notifications',
  standalone: false,
  template: `<app-notification-list><app-followed-stages /></app-notification-list>`,
})
export class PassengerNotifications {}