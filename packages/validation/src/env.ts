import { ENV_APPS, ENV_VARIABLES, type EnvScope, type EnvVariableGroup } from './env.variables';

export interface EnvIssue {
  readonly key: string;
  readonly group: EnvVariableGroup;
  readonly hint: string;
  readonly messageFr: string;
  readonly messageEn: string;
}

export interface EnvCheckResult {
  readonly ok: boolean;
  readonly checked: number;
  readonly issues: readonly EnvIssue[];
  readonly scopes: readonly EnvScope[];
}

const PLACEHOLDER_VALUES = new Set(['changeme', 'change-me', 'todo', 'xxx', 'placeholder']);
const PLACEHOLDER_PREFIX = '[à compléter]';

/** Vrai si la valeur est vide ou encore un marqueur de type `[À COMPLÉTER]`. */
export function isPlaceholderValue(value: string | undefined): boolean {
  const normalized = (value ?? '').trim().toLowerCase();
  if (!normalized) return true;
  if (normalized.startsWith(PLACEHOLDER_PREFIX)) return true;
  return PLACEHOLDER_VALUES.has(normalized);
}

function currentEnv(): Record<string, string | undefined> {
  if (typeof process !== 'undefined' && process.env) {
    return process.env as Record<string, string | undefined>;
  }
  return {};
}

/**
 * Résout les scopes à vérifier pour une application.
 * `core` est toujours inclus ; `core` seul est valide.
 */
export function resolveEnvScopes(app?: string): readonly EnvScope[] {
  if (!app || app === 'core') return ['core'];
  const normalized = app === 'ai' ? 'ai-agent' : app;
  if ((ENV_APPS as readonly string[]).includes(normalized)) {
    return ['core', normalized as EnvScope];
  }
  throw new Error(
    `Application inconnue : "${app}". Valeurs acceptées : core, api, ai-agent, web, mobile, deploy.`,
  );
}

/**
 * Valide les variables d'environnement d'un ensemble de scopes (défaut : `core`).
 * Les variables optionnelles vides sont ignorées ; les requises vides sont signalées.
 */
export function checkEnv(
  env: Record<string, string | undefined> = currentEnv(),
  scopes: readonly EnvScope[] = ['core'],
): EnvCheckResult {
  const activeScopes: readonly EnvScope[] = scopes.length > 0 ? scopes : ['core'];
  const specs = ENV_VARIABLES.filter((spec) =>
    spec.scopes.some((scope) => activeScopes.includes(scope)),
  );

  const issues: EnvIssue[] = [];
  let checked = 0;

  for (const spec of specs) {
    const raw = env[spec.key];

    if (isPlaceholderValue(raw)) {
      if (spec.required) {
        issues.push({
          key: spec.key,
          group: spec.group,
          hint: spec.hint,
          messageFr: 'Variable manquante ou non renseignée.',
          messageEn: 'Missing or unfilled variable.',
        });
      }
      continue;
    }

    checked += 1;
    const parsed = spec.schema.safeParse(raw);
    if (!parsed.success) {
      const detail = parsed.error.issues[0]?.message ?? 'Valeur invalide / Invalid value';
      issues.push({
        key: spec.key,
        group: spec.group,
        hint: spec.hint,
        messageFr: `Valeur invalide — ${detail}`,
        messageEn: `Invalid value — ${detail}`,
      });
    }
  }

  return { ok: issues.length === 0, checked, issues, scopes: activeScopes };
}

export function formatEnvCheck(result: EnvCheckResult): string {
  if (result.ok) {
    return `✅ ${result.checked} variable(s) d’environnement valide(s). / ${result.checked} environment variable(s) valid.`;
  }

  const lines = [`❌ ${result.issues.length} variable(s) à corriger / variable(s) to fix :`];
  for (const issue of result.issues) {
    lines.push(`  • ${issue.key}  [${issue.group}]`);
    lines.push(`      FR: ${issue.messageFr}`);
    lines.push(`      EN: ${issue.messageEn}`);
    lines.push(`      ↳ ${issue.hint}`);
  }
  return lines.join('\n');
}

/**
 * Lève une erreur explicite si l'environnement requis par une application est incomplet.
 * Les variables `core` sont toujours requises en plus du scope donné.
 */
export function assertEnv(
  scope: EnvScope,
  env: Record<string, string | undefined> = currentEnv(),
): void {
  const result = checkEnv(env, resolveEnvScopes(scope));
  if (!result.ok) {
    throw new Error(formatEnvCheck(result));
  }
}

/** Retourne l'environnement après validation pour une application donnée. */
export function getEnvFor(
  scope: EnvScope,
  env: Record<string, string | undefined> = currentEnv(),
): Record<string, string | undefined> {
  assertEnv(scope, env);
  return env;
}
