import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NotificationList } from '../../shared/notification-list/notification-list';
import { DriverHome } from './driver-home/driver-home';
import { DriverProfile } from './driver-profile/driver-profile';
import { DriverTrips } from './driver-trips/driver-trips';
import { DriverVehicle } from './driver-vehicle/driver-vehicle';

const routes: Routes = [
  { path: '', component: DriverHome, title: 'Home | SafariFlow' },
  { path: 'trips', component: DriverTrips, title: 'My trips | SafariFlow' },
  { path: 'vehicle', component: DriverVehicle, title: 'My vehicle | SafariFlow' },
  { path: 'notifications', component: NotificationList, title: 'Notifications | SafariFlow' },
  { path: 'profile', component: DriverProfile, title: 'Profile | SafariFlow' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DriverProfileRoutingModule {}