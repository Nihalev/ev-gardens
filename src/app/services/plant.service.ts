import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Plant } from '../models/plant.model';
import { AuthService } from './auth.service';

interface ApiEnvelope<T> {
  status: string;
  data: T;
}

type PlantApiResponse = Plant | ApiEnvelope<Plant>;
type PlantsApiResponse = Plant[] | ApiEnvelope<Plant[]>;
export interface AuditLog {
  id: number;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  metadata: Record<string, string>;
  created_at: string;
}

function unwrapPlants(response: PlantsApiResponse): Plant[] {
  if (Array.isArray(response)) {
    return response;
  }
  return response.data;
}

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
  private readonly authService = inject(AuthService);
  private readonly baseUrl = environment.apiUrl;

  private itemUrl(id: number): string {
    const normalizedBase = this.baseUrl.endsWith('/') ? this.baseUrl : `${this.baseUrl}/`;
    return `${normalizedBase}${id}/`;
  }

  getPlants(): Observable<Plant[]> {
    return this.http.get<PlantsApiResponse>(this.baseUrl).pipe(map(unwrapPlants));
  }

  addPlant(plant: Omit<Plant, 'id'>): Observable<Plant> {
    return this.http
      .post<PlantApiResponse>(this.baseUrl, plant, { headers: this.authHeaders() })
      .pipe(map(unwrapPlant));
  }

  updatePlant(id: number, changes: Partial<Omit<Plant, 'id'>>): Observable<Plant> {
    return this.http
      .patch<PlantApiResponse>(this.itemUrl(id), changes, { headers: this.authHeaders() })
      .pipe(map(unwrapPlant));
  }

  deletePlant(id: number): Observable<void> {
    return this.http.delete<void>(this.itemUrl(id), { headers: this.authHeaders() });
  }

  getAuditLogs(): Observable<AuditLog[]> {
    return this.http
      .get<ApiEnvelope<AuditLog[]>>(environment.auditUrl, { headers: this.authHeaders() })
      .pipe(map((response) => response.data));
  }

  private authHeaders(): HttpHeaders {
    const token = this.authService.accessToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
