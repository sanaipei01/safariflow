import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { SharedModule } from '../../shared/shared-module';
import { DriverProfile } from './driver-profile/driver-profile';
import { RouterModule } from '@angular/router';
import { DriverProfileRoutingModule } from './driver-profile-routing-module';
import { DriverHome } from './driver-home/driver-home';
import { DriverTrips } from './driver-trips/driver-trips';
import { DriverVehicle } from './driver-vehicle/driver-vehicle';
import { DriverRegistrationDialog } from './driver-registration-dialog/driver-registration-dialog';

@NgModule({
  declarations: [DriverProfile, DriverRegistrationDialog, DriverHome, DriverTrips, DriverVehicle],
  imports: [
    CommonModule,
    SharedModule,
    RouterModule,
    ReactiveFormsModule,
    ButtonModule,
    CardModule,
    DatePickerModule,
    DialogModule,
    InputNumberModule,
    InputTextModule,
    MessageModule,
    SelectModule,
    TagModule,
    ToastModule,
    DriverProfileRoutingModule,
  ],
})
export class DriverProfileModule {}