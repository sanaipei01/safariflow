import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TripList } from './trip-list/trip-list';

const routes: Routes = [{ path: '', component: TripList, title: 'Trips | SafariFlow' }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TripsRoutingModule {}