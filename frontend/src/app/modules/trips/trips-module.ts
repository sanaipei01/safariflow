import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TripFormDialog } from './trip-form-dialog/trip-form-dialog';
import { TripList } from './trip-list/trip-list';
import { TripsRoutingModule } from './trips-routing-module';

@NgModule({
  declarations: [TripList, TripFormDialog],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    ConfirmDialogModule,
    DatePickerModule,
    DialogModule,
    MessageModule,
    SelectModule,
    TableModule,
    TagModule,
    TripsRoutingModule,
  ],
})
export class TripsModule {}