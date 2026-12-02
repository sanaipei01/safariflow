import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SaveStageLocationRequest, StageLocation } from '../models/stage-location.model';

@Injectable({ providedIn: 'root' })
export class StageLocationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/stage-locations`;

  list(): Observable<StageLocation[]> {
    return this.http.get<StageLocation[]>(this.url);
  }

  create(request: SaveStageLocationRequest): Observable<StageLocation> {
    return this.http.post<StageLocation>(this.url, request);
  }

  update(id: number, request: SaveStageLocationRequest): Observable<StageLocation> {
    return this.http.patch<StageLocation>(`${this.url}/${id}`, request);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /** The ids of the stages the signed-in user asked to be told about. */
  watched(): Observable<number[]> {
    return this.http.get<number[]>(`${this.url}/watched`);
  }

  watch(id: number): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/watch`, {});
  }

  unwatch(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/watch`);
  }
}