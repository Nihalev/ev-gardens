import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthResponse, Session, SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly client: SupabaseClient = createClient(
    environment.supabaseUrl,
    environment.supabaseAnonKey,
  );

  readonly session = signal<Session | null>(null);
  readonly role = signal<'admin' | 'user' | null>(null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.role() === 'admin');

  constructor() {
    this.client.auth.getSession().then(({ data }) => {
      this.session.set(data.session);
      void this.refreshRole();
    });
    this.client.auth.onAuthStateChange((_event, session) => {
      this.session.set(session);
      void this.refreshRole();
    });
  }

  async signIn(email: string, password: string): Promise<AuthResponse> {
    return this.client.auth.signInWithPassword({ email, password });
  }

  async signUp(email: string, password: string): Promise<AuthResponse> {
    return this.client.auth.signUp({ email, password });
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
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
      const payload = (await response.json()) as { role?: 'admin' | 'user' };
      this.role.set(payload.role ?? 'user');
    } catch {
      this.role.set('user');
    }
  }

  async uploadPlantImage(file: File): Promise<string> {
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${crypto.randomUUID()}.${extension}`;
    const { error } = await this.client.storage
      .from('plant-images')
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) {
      throw error;
    }
    return this.client.storage.from('plant-images').getPublicUrl(path).data.publicUrl;
  }

  accessToken(): string | null {
    return this.session()?.access_token ?? null;
  }
}
