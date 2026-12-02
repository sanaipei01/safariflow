import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Coordinates } from '../models/stage-location.model';
import { NearbyTrip, ScheduleTripRequest, Trip, TripStatus } from '../models/trip.model';

@Injectable({ providedIn: 'root' })
export class TripService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/trips`;

  // Used by admins and operators.

  list(status?: TripStatus): Observable<Trip[]> {
    const params = status ? new HttpParams().set('status', status) : new HttpParams();
    return this.http.get<Trip[]>(this.url, { params });
  }

  schedule(request: ScheduleTripRequest): Observable<Trip> {
    return this.http.post<Trip>(this.url, request);
  }

  cancel(id: number): Observable<Trip> {
    return this.http.patch<Trip>(`${this.url}/${id}/cancel`, {});
  }

  // Used by the signed-in driver.

  mine(): Observable<Trip[]> {
    return this.http.get<Trip[]>(`${this.url}/mine`);
  }

  start(id: number): Observable<Trip> {
    return this.http.patch<Trip>(`${this.url}/${id}/start`, {});
  }

  end(id: number): Observable<Trip> {
    return this.http.patch<Trip>(`${this.url}/${id}/end`, {});
  }

  /** Shares where the driver is while a trip runs. */
  updatePosition(id: number, position: Coordinates): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/position`, position);
  }

  // Used by everyone signed in.

  nearby(place: Coordinates): Observable<NearbyTrip[]> {
    const params = new HttpParams()
      .set('latitude', place.latitude)
      .set('longitude', place.longitude);
    return this.http.get<NearbyTrip[]>(`${this.url}/nearby`, { params });
  }
}