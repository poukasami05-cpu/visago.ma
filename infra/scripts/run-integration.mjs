#!/usr/bin/env node
// Exécute les tests d'intégration uniquement si INTEGRATION=1.
// Sans cette variable (cas de la CI standard), la commande est un no-op réussi.
import { spawn } from 'node:child_process';

if (process.env.INTEGRATION !== '1') {
  console.warn(
    '⏭️  Tests d’intégration ignorés — définir INTEGRATION=1 avec des services réels pour les exécuter.',
  );
  process.exit(0);
}

const child = spawn('pnpm exec turbo run test:integration', {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  windowsHide: true,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 1);
  }
});
