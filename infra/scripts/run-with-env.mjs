#!/usr/bin/env node
// Charge le `.env` racine (ou `.env.example` en repli) puis exécute une commande.
// Utilisé par les scripts db:* pour que Prisma (lancé depuis packages/database)
// reçoive DATABASE_URL / DIRECT_DATABASE_URL.
//
// Usage : node ../../infra/scripts/run-with-env.mjs prisma migrate dev
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..', '..');
const envFile = path.join(repoRoot, '.env');
const exampleFile = path.join(repoRoot, '.env.example');
const sourceFile = existsSync(envFile) ? envFile : exampleFile;

const env = { ...process.env };

for (const rawLine of readFileSync(sourceFile, 'utf8').split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) continue;
  const separator = line.indexOf('=');
  if (separator === -1) continue;
  const key = line.slice(0, separator).trim();
  let value = line.slice(separator + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  // Une variable réellement définie dans le shell reste prioritaire.
  if (!(key in env)) {
    env[key] = value;
  }
}

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error('Usage: node run-with-env.mjs <command> [args...]');
  process.exit(1);
}

function quoteArgument(argument) {
  return /[\s"]/.test(argument) ? `"${argument.replace(/"/g, '\\"')}"` : argument;
}

const commandLine = [command, ...args].map(quoteArgument).join(' ');

const child = spawn(commandLine, {
  stdio: 'inherit',
  env,
  shell: true,
  windowsHide: true,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
