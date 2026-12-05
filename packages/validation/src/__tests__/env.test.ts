import { describe, expect, it } from 'vitest';
import { checkEnv, formatEnvCheck, isPlaceholderValue, resolveEnvScopes } from '../env';

const webEnv = {
  APP_BASE_URL: 'https://visago.ma',
  NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
  NEXT_PUBLIC_API_BASE_URL: 'https://api.visago.ma',
};

const apiEnv = {
  APP_BASE_URL: 'https://visago.ma',
  WEB_ORIGIN: 'https://visago.ma',
  API_BASE_URL: 'https://api.visago.ma',
  DATABASE_URL: 'postgresql://postgres:pass@db.supabase.co:6543/postgres',
  DIRECT_DATABASE_URL: 'postgresql://postgres:pass@db.supabase.co:5432/postgres',
  SUPABASE_URL: 'https://demo.supabase.co',
  SUPABASE_ANON_KEY: 'anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'x'.repeat(32),
  MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net',
  MONGODB_DB: 'visago',
  REDIS_URL: 'rediss://default:pass@upstash.io:6379',
  TRACKING_TOKEN_SECRET: 'a'.repeat(32),
  OTP_SECRET: 'b'.repeat(32),
  AI_AGENT_URL: 'https://ai.visago.ma',
  AI_WEBHOOK_SECRET: 'c'.repeat(32),
};

describe('checkEnv', () => {
  it('accepte un environnement web valide', () => {
    const result = checkEnv(webEnv, ['web']);
    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.checked).toBeGreaterThanOrEqual(3);
  });

  it('accepte un environnement mobile valide (EXPO_PUBLIC_*)', () => {
    const result = checkEnv(
      {
        EXPO_PUBLIC_API_BASE_URL: 'https://api.visago.ma',
        EXPO_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
        EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
      },
      ['mobile'],
    );
    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('accepte un environnement API complet', () => {
    const result = checkEnv(apiEnv, ['api']);
    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('signale une variable requise manquante', () => {
    const result = checkEnv({ ...webEnv, NEXT_PUBLIC_API_BASE_URL: '' }, ['web']);
    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.key)).toContain('NEXT_PUBLIC_API_BASE_URL');
  });

  it('signale les valeurs [À COMPLÉTER]', () => {
    const result = checkEnv({ ...webEnv, NEXT_PUBLIC_SUPABASE_URL: '[À COMPLÉTER]' }, ['web']);
    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.key)).toContain('NEXT_PUBLIC_SUPABASE_URL');
  });

  it('rejette une URL invalide', () => {
    const result = checkEnv({ ...webEnv, NEXT_PUBLIC_SUPABASE_URL: 'pas-une-url' }, ['web']);
    expect(result.ok).toBe(false);
    expect(result.issues[0]?.messageFr).toContain('invalide');
  });

  it('ignore les variables optionnelles vides', () => {
    const result = checkEnv(webEnv, ['web']);
    expect(result.issues.some((issue) => issue.key === 'SENTRY_DSN')).toBe(false);
  });
});

describe('resolveEnvScopes', () => {
  it('vérifie core par défaut', () => {
    expect(resolveEnvScopes()).toEqual(['core']);
    expect(resolveEnvScopes('core')).toEqual(['core']);
  });

  it('ajoute core à une application', () => {
    expect(resolveEnvScopes('api')).toEqual(['core', 'api']);
    expect(resolveEnvScopes('ai-agent')).toEqual(['core', 'ai-agent']);
    expect(resolveEnvScopes('ai')).toEqual(['core', 'ai-agent']);
    expect(resolveEnvScopes('web')).toEqual(['core', 'web']);
    expect(resolveEnvScopes('mobile')).toEqual(['core', 'mobile']);
    expect(resolveEnvScopes('deploy')).toEqual(['core', 'deploy']);
  });

  it('rejette une application inconnue', () => {
    expect(() => resolveEnvScopes('inconnue')).toThrow(/inconnue/);
  });
});

describe('checkEnv (core)', () => {
  const coreEnv = {
    APP_BASE_URL: 'https://visago.ma',
    DATABASE_URL: 'postgresql://postgres:pass@db.supabase.co:6543/postgres',
    DIRECT_DATABASE_URL: 'postgresql://postgres:pass@db.supabase.co:5432/postgres',
  };

  it('ne vérifie que core par défaut', () => {
    const result = checkEnv(coreEnv);
    expect(result.scopes).toEqual(['core']);
    expect(result.ok).toBe(true);
  });

  it('signale les variables Postgres manquantes en core', () => {
    const result = checkEnv({ APP_BASE_URL: 'https://visago.ma' });
    expect(result.issues.map((issue) => issue.key).sort()).toEqual([
      'DATABASE_URL',
      'DIRECT_DATABASE_URL',
    ]);
  });
});

describe('formatEnvCheck', () => {
  it('affiche un message bilingue par variable manquante', () => {
    const text = formatEnvCheck(checkEnv({}, ['web']));
    expect(text).toContain('NEXT_PUBLIC_SUPABASE_URL');
    expect(text).toContain('FR:');
    expect(text).toContain('EN:');
    expect(text).toContain('Supabase');
  });

  it('confirme quand tout est valide', () => {
    expect(formatEnvCheck(checkEnv(webEnv, ['web']))).toContain('✅');
  });
});

describe('isPlaceholderValue', () => {
  it('détecte les valeurs vides et les marqueurs', () => {
    expect(isPlaceholderValue(undefined)).toBe(true);
    expect(isPlaceholderValue('')).toBe(true);
    expect(isPlaceholderValue('   ')).toBe(true);
    expect(isPlaceholderValue('[À COMPLÉTER]')).toBe(true);
    expect(isPlaceholderValue('changeme')).toBe(true);
    expect(isPlaceholderValue('https://demo.supabase.co')).toBe(false);
  });
});
