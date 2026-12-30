import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Plant } from '../models/plant.model';

interface ApiEnvelope<T> {
  status: string;
  data: T;
}

type PlantApiResponse = Plant | ApiEnvelope<Plant>;

function unwrapPlant(response: PlantApiResponse): Plant {
  if ('data' in response && response.data && typeof response.data === 'object') {
    return response.data;
  }
  return response as Plant;
}

@Injectable({
  providedIn: 'root',
})
export class PlantService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  private itemUrl(id: number): string {
    const normalizedBase = this.baseUrl.endsWith('/') ? this.baseUrl : `${this.baseUrl}/`;
    return `${normalizedBase}${id}/`;
  }

  getPlants(): Observable<Plant[]> {
    return this.http.get<Plant[]>(this.baseUrl);
  }

  addPlant(plant: Omit<Plant, 'id'>): Observable<Plant> {
    return this.http.post<PlantApiResponse>(this.baseUrl, plant).pipe(map(unwrapPlant));
  }

  updatePlant(id: number, changes: Partial<Omit<Plant, 'id'>>): Observable<Plant> {
    return this.http.patch<PlantApiResponse>(this.itemUrl(id), changes).pipe(map(unwrapPlant));
  }

  deletePlant(id: number): Observable<void> {
    return this.http.delete<void>(this.itemUrl(id));
  }
}
