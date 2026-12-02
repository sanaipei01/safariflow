import { Injectable } from '@angular/core';
import { Coordinates } from '../models/stage-location.model';

/** The position of the device, asked from the browser. It asks the user for permission. */
@Injectable({ providedIn: 'root' })
export class GeolocationService {
  current(): Promise<Coordinates> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Location is not available on this device.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
        reject,
        { enableHighAccuracy: true, timeout: 10000 },
      );
    });
  }
}