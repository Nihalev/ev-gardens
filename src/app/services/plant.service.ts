import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Plant } from '../models/plant.model';

@Injectable({
  providedIn: 'root',
})
export class PlantService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getPlants(): Observable<Plant[]> {
    return this.http.get<Plant[]>(this.baseUrl);
  }

  addPlant(plant: Omit<Plant, 'id'>): Observable<Plant> {
    return this.http.post<Plant>(this.baseUrl, plant);
  }

  deletePlant(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}${id}`);
  }
}
