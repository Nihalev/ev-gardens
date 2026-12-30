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
  readonly isAuthenticated = computed(() => this.session() !== null);

  constructor() {
    this.client.auth.getSession().then(({ data }) => this.session.set(data.session));
    this.client.auth.onAuthStateChange((_event, session) => this.session.set(session));
  }

  async signIn(email: string, password: string): Promise<AuthResponse> {
    return this.client.auth.signInWithPassword({ email, password });
  }

  async signUp(email: string, password: string): Promise<AuthResponse> {
    return this.client.auth.signUp({ email, password });
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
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
