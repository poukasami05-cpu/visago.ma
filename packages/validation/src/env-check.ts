/* eslint-disable no-console */
import { checkEnv, formatEnvCheck, resolveEnvScopes } from './env';

function parseApp(argv: readonly string[]): string | undefined {
  const index = argv.indexOf('--app');
  if (index === -1) return undefined;
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) {
    throw new Error('--app requiert une valeur : core | api | ai-agent | web | mobile | deploy');
  }
  return value;
}

try {
  const app = parseApp(process.argv.slice(2));
  const scopes = resolveEnvScopes(app);
  const label = !app || app === 'core' ? 'core' : `core + ${app}`;
  const suffix = app && app !== 'core' ? ` --app ${app}` : '';

  console.log(`🔎 Vérification : ${label}`);
  const result = checkEnv(undefined, scopes);
  console.log(formatEnvCheck(result));

  if (!result.ok) {
    console.log(`→ Renseignez les variables dans .env puis relancez : pnpm env:check${suffix}`);
    console.log(`→ Fill the variables in .env then retry: pnpm env:check${suffix}`);
    process.exitCode = 1;
  }
} catch (error) {
  console.log((error as Error).message);
  process.exitCode = 2;
}
