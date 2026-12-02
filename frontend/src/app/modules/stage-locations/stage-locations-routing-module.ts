import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StageLocationList } from './stage-location-list/stage-location-list';

const routes: Routes = [{ path: '', component: StageLocationList, title: 'Stages | SafariFlow' }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class StageLocationsRoutingModule {}