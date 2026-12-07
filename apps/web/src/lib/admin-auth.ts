import type { AdminRole, AdminSession } from './admin-types';
import { MOCK_ADMIN_ACCOUNTS, MOCK_ADMIN_PASSWORD } from './mock/admin-data';

const SESSION_KEY = 'visago-admin-session';

export const isHttpAuthMode =
  process.env.NEXT_PUBLIC_API_MODE?.trim().toLowerCase() === 'http';

function browserSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function isAdminRole(value: unknown): value is AdminRole {
  return value === 'ADMIN' || value === 'ADVISOR';
}

function isAdminSession(value: unknown): value is AdminSession {
  if (typeof value !== 'object' || value === null) return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.email === 'string' &&
    typeof session.name === 'string' &&
    isAdminRole(session.role) &&
    (session.advisorId === null || typeof session.advisorId === 'string')
  );
}

export function getAdminSession(): AdminSession | null {
  const storage = browserSessionStorage();
  if (!storage) return null;
  const raw = storage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAdminSession(parsed) ? parsed : null;
  } catch {
    storage.removeItem(SESSION_KEY);
    return null;
  }
}

function saveAdminSession(session: AdminSession): void {
  browserSessionStorage()?.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearAdminSession(): void {
  browserSessionStorage()?.removeItem(SESSION_KEY);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function signInMock(email: string, password: string): Promise<AdminSession> {
  await delay(260);
  const account = MOCK_ADMIN_ACCOUNTS.find(
    (candidate) => candidate.email.toLowerCase() === email.toLowerCase(),
  );
  if (!account || password !== MOCK_ADMIN_PASSWORD) {
    throw new Error('E-mail ou mot de passe incorrect.');
  }
  const session: AdminSession = {
    email: account.email,
    name: account.name,
    role: account.role,
    advisorId: account.advisorId,
  };
  saveAdminSession(session);
  return session;
}

interface SupabaseUser {
  readonly id?: unknown;
  readonly email?: unknown;
  readonly app_metadata?: { readonly role?: unknown };
  readonly user_metadata?: { readonly name?: unknown; readonly role?: unknown };
}

interface SupabaseTokenResponse {
  readonly access_token?: unknown;
  readonly user?: SupabaseUser;
}

async function signInSupabase(email: string, password: string): Promise<AdminSession> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    throw new Error('Supabase Auth n’est pas configuré pour cet environnement.');
  }
  const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('E-mail ou mot de passe incorrect.');
  const payload = (await response.json()) as SupabaseTokenResponse;
  const user = payload.user ?? {};
  const rawRole = user.app_metadata?.role ?? user.user_metadata?.role;
  if (!isAdminRole(rawRole)) {
    throw new Error('Ce compte ne dispose pas d’un accès au back-office.');
  }
  const name =
    typeof user.user_metadata?.name === 'string'
      ? user.user_metadata.name
      : typeof user.email === 'string'
        ? user.email
        : email;
  const session: AdminSession = {
    email,
    name,
    role: rawRole,
    advisorId: rawRole === 'ADVISOR' && typeof user.id === 'string' ? user.id : null,
    accessToken: typeof payload.access_token === 'string' ? payload.access_token : undefined,
  };
  saveAdminSession(session);
  return session;
}

export async function signInAdmin(email: string, password: string): Promise<AdminSession> {
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    throw new Error('Renseignez votre e-mail et votre mot de passe.');
  }
  return isHttpAuthMode
    ? signInSupabase(trimmedEmail, password)
    : signInMock(trimmedEmail, password);
}

export async function signOutAdmin(): Promise<void> {
  const session = getAdminSession();
  if (isHttpAuthMode && session?.accessToken) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && anonKey) {
      await fetch(`${supabaseUrl}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          authorization: `Bearer ${session.accessToken}`,
        },
      }).catch(() => undefined);
    }
  }
  clearAdminSession();
}

export { MOCK_ADMIN_PASSWORD };
