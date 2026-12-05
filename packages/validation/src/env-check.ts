/* eslint-disable no-console */
import { checkEnv, formatEnvCheck } from './env';

const result = checkEnv();
console.log(formatEnvCheck(result));

if (!result.ok) {
  console.log('→ Renseignez les variables dans .env puis relancez : pnpm env:check');
  console.log('→ Fill the variables in .env then retry: pnpm env:check');
  process.exitCode = 1;
}
