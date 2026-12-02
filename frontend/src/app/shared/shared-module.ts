import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { DriverDetails } from './driver-details/driver-details';
import { NotificationList } from './notification-list/notification-list';
import { UserBar } from './user-bar/user-bar';

@NgModule({
  declarations: [UserBar, DriverDetails, NotificationList],
  imports: [CommonModule, ButtonModule],
  exports: [UserBar, DriverDetails, NotificationList],
})
export class SharedModule {}