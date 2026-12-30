import { Injectable, computed, inject, signal } from '@angular/core';
import type { AuthResponse, Session, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly clientReady: Promise<SupabaseClient> = import('@supabase/supabase-js').then(
    ({ createClient }) =>
      createClient(environment.supabaseUrl, environment.supabaseAnonKey),
  );

  readonly session = signal<Session | null>(null);
  readonly role = signal<'admin' | 'editor' | 'viewer' | null>(null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.role() === 'admin');
  readonly canManage = computed(() => this.role() === 'admin' || this.role() === 'editor');

  constructor() {
    void this.initialize();
  }

  private async initialize(): Promise<void> {
    const client = await this.clientReady;
    const { data } = await client.auth.getSession();
    this.session.set(data.session);
    void this.refreshRole();
    client.auth.onAuthStateChange((_event, session) => {
      this.session.set(session);
      void this.refreshRole();
    });
  }

  async signIn(email: string, password: string): Promise<AuthResponse> {
    return (await this.clientReady).auth.signInWithPassword({ email, password });
  }

  async signUp(email: string, password: string): Promise<AuthResponse> {
    return (await this.clientReady).auth.signUp({ email, password });
  }

  async signOut(): Promise<void> {
    await (await this.clientReady).auth.signOut();
    this.role.set(null);
  }

  async refreshRole(): Promise<void> {
    const token = this.accessToken();
    if (!token) {
      this.role.set(null);
      return;
    }
    if (this.session()?.user.email?.toLowerCase() === environment.adminEmail.toLowerCase()) {
      this.role.set('admin');
      return;
    }
    try {
      const response = await fetch(environment.authUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = (await response.json()) as { role?: 'admin' | 'editor' | 'viewer' };
      this.role.set(payload.role ?? 'viewer');
    } catch {
      this.role.set('viewer');
    }
  }

  async uploadPlantImage(file: File): Promise<string> {
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${crypto.randomUUID()}.${extension}`;
    const client = await this.clientReady;
    const { error } = await client.storage
      .from('plant-images')
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) {
      throw error;
    }
    return client.storage.from('plant-images').getPublicUrl(path).data.publicUrl;
  }

  accessToken(): string | null {
    return this.session()?.access_token ?? null;
  }
}
