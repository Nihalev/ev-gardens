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
export interface HealthEntry {
  id: number;
  plant: number;
  author_email: string;
  notes: string;
  photo_url: string;
  created_at: string;
}
export interface IdentificationSuggestion {
  scientific_name: string;
  common_names: string[];
  confidence: number;
}

export interface CareStats {
  total: number;
  owned: number;
  wishlist: number;
  needs_watering: number;
  needs_fertilizing: number;
  activity_count: number;
  category_breakdown: Record<string, number>;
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

  getStats(): Observable<CareStats> {
    return this.http.get<ApiEnvelope<CareStats>>(environment.statsUrl, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  getHealthEntries(plantId: number): Observable<HealthEntry[]> {
    return this.http.get<ApiEnvelope<HealthEntry[]>>(`${this.baseUrl.replace('/item/', '')}/plant/${plantId}/health/`, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  sharePlant(plantId: number): Observable<{ token: string }> {
    return this.http.post<ApiEnvelope<{ token: string }>>(this.baseUrl.replace('/item/', `/share/${plantId}/`), {}, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  identifyPlant(image: File): Observable<IdentificationSuggestion[]> {
    const form = new FormData();
    form.append('image', image);
    const url = this.baseUrl.replace('/item/', '/identify/');
    return this.http.post<ApiEnvelope<IdentificationSuggestion[]>>(url, form, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  inviteTeamMember(email: string, role: 'viewer' | 'editor'): Observable<{ email: string; role: string; invite_url: string }> {
    const url = this.baseUrl.replace('/item/', '/team/invite/');
    return this.http.post<ApiEnvelope<{ email: string; role: string; invite_url: string }>>(url, { email, role, base_url: 'https://ev-gardens.vercel.app' }, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  addHealthEntry(plantId: number, notes: string, photoUrl = ''): Observable<HealthEntry> {
    return this.http.post<ApiEnvelope<HealthEntry>>(`${this.baseUrl.replace('/item/', '')}/plant/${plantId}/health/`, { notes, photo_url: photoUrl }, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  private authHeaders(): HttpHeaders {
    const token = this.authService.accessToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
