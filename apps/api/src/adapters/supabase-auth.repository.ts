import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthRepository, AuthenticatedUser } from '../repositories/ports';

/** Vérifie un JWT Supabase via `auth.getUser` (back-office conseiller/admin). */
export class SupabaseAuthRepository implements AuthRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getUserFromToken(token: string): Promise<AuthenticatedUser | null> {
    const { data, error } = await this.client.auth.getUser(token);
    if (error || !data.user) return null;
    const email = data.user.email ?? '';
    return { authId: data.user.id, email };
  }
}
