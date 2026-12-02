import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { TableModule } from 'primeng/table';
import { StageLocationDialog } from './stage-location-dialog/stage-location-dialog';
import { StageLocationList } from './stage-location-list/stage-location-list';
import { StageLocationsRoutingModule } from './stage-locations-routing-module';

@NgModule({
  declarations: [StageLocationList, StageLocationDialog],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    ConfirmDialogModule,
    DialogModule,
    InputTextModule,
    MessageModule,
    TableModule,
    StageLocationsRoutingModule,
  ],
})
export class StageLocationsModule {}