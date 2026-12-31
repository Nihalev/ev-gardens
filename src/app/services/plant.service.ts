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

export interface CheckoutRequest {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address: { line1: string; line2?: string; city: string; state: string; postal_code: string; country: string };
  items: Array<{ plant_id: number; quantity: number }>;
}

export interface CheckoutSession {
  order_id: number;
  gateway_order_id: string;
  amount: number;
  currency: 'INR';
  key_id: string;
  customer: { name: string; email: string; phone: string };
}

export interface ContactInquiry {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export interface StoreOrder {
  id: number;
  customer_name: string;
  customer_email: string;
  items: Array<{ plant_id: number; name: string; quantity: number; unit_price: string; line_total: string }>;
  total_amount: string;
  currency: string;
  status: string;
  created_at: string;
}

export interface ClimateData {
  location: { latitude: number; longitude: number };
  current: Record<string, number | null>;
  daily: Record<string, Array<number | string>>;
  recommendations: string[];
}

export interface HealthIssue {
  id: number;
  kind: 'disease' | 'pest';
  name: string;
  severity: 'low' | 'medium' | 'high';
  treatment: string;
  resolved: boolean;
  observed_at: string;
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

  createCheckout(payload: CheckoutRequest): Observable<CheckoutSession> {
    const url = this.baseUrl.replace('/item/', '/checkout/');
    return this.http.post<ApiEnvelope<CheckoutSession>>(url, payload).pipe(map((r) => r.data));
  }

  verifyCheckout(payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }): Observable<{ order_id: number; status: string }> {
    const url = this.baseUrl.replace('/item/', '/checkout/verify/');
    return this.http.post<ApiEnvelope<{ order_id: number; status: string }>>(url, payload).pipe(map((r) => r.data));
  }

  sendContactInquiry(payload: { name: string; email: string; subject: string; message: string }): Observable<{ id: number; message: string }> {
    const url = this.baseUrl.replace('/item/', '/contact/');
    return this.http.post<ApiEnvelope<{ id: number; message: string }>>(url, payload).pipe(map((r) => r.data));
  }

  getContactInquiries(): Observable<ContactInquiry[]> {
    const url = this.baseUrl.replace('/item/', '/contact/');
    return this.http.get<ApiEnvelope<ContactInquiry[]>>(url, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  getOrders(): Observable<StoreOrder[]> {
    const url = this.baseUrl.replace('/item/', '/admin/orders/');
    return this.http.get<ApiEnvelope<StoreOrder[]>>(url, { headers: this.authHeaders() }).pipe(map((r) => r.data));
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

  getClimate(latitude: number, longitude: number): Observable<ClimateData> {
    const url = this.baseUrl.replace('/item/', `/climate/?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}`);
    return this.http.get<ApiEnvelope<ClimateData>>(url).pipe(map((r) => r.data));
  }

  getHealthIssues(plantId: number): Observable<HealthIssue[]> {
    const url = this.baseUrl.replace('/item/', `/plant/${plantId}/issues/`);
    return this.http.get<ApiEnvelope<HealthIssue[]>>(url, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  addHealthIssue(plantId: number, issue: Omit<HealthIssue, 'id' | 'observed_at'>): Observable<HealthIssue> {
    const url = this.baseUrl.replace('/item/', `/plant/${plantId}/issues/`);
    return this.http.post<ApiEnvelope<HealthIssue>>(url, issue, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  createWebhook(name: string, url: string, events: string[]): Observable<{ id: number; name: string; url: string; events: string[]; secret: string }> {
    const endpoint = this.baseUrl.replace('/item/', '/webhooks/');
    return this.http.post<ApiEnvelope<{ id: number; name: string; url: string; events: string[]; secret: string }>>(endpoint, { name, url, events }, { headers: this.authHeaders() }).pipe(map((r) => r.data));
  }

  marketplaceSearchUrl(name: string, provider: 'google' | 'ebay' | 'etsy' = 'google'): string {
    const query = encodeURIComponent(`${name} plant`);
    if (provider === 'ebay') return `https://www.ebay.com/sch/i.html?_nkw=${query}`;
    if (provider === 'etsy') return `https://www.etsy.com/search?q=${query}`;
    return `https://www.google.com/search?q=${query}&tbm=shop`;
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
