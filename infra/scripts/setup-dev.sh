#!/usr/bin/env bash
# Initialise l'environnement de développement Visago (Linux / macOS / WSL).
# 1) vérifie Node, pnpm, Python 3.12, uv  2) crée .env  3) pnpm install
# 4) pnpm env:check  5) si .env complet : db:migrate + db:seed
# Usage : bash infra/scripts/setup-dev.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "${REPO_ROOT}"

log() { printf '\n\033[36m==> %s\033[0m\n' "$1"; }
ok() { printf '  \033[32m[ok] %s\033[0m\n' "$1"; }
info() { printf '  \033[33m[info] %s\033[0m\n' "$1"; }

require() {
  if ! command -v "$1" >/dev/null 2>&1; then
    printf 'Outil manquant : %s. %s\n' "$1" "$2" >&2
    exit 1
  fi
  ok "$1"
}

log 'Vérification des outils'
require node 'Installez Node.js LTS : https://nodejs.org/'
require pnpm "Activez pnpm via 'corepack enable' ou 'npm install -g pnpm'."
require git 'Installez Git : https://git-scm.com/'

if command -v python3 >/dev/null 2>&1; then
  if python3 -c 'import sys; raise SystemExit(0 if sys.version_info >= (3, 12) else 1)' 2>/dev/null; then
    ok "python3 $(python3 --version 2>&1)"
  else
    info "python3 $(python3 --version 2>&1) — Python 3.12+ requis pour l'agent IA."
  fi
else
  info 'Python introuvable — requis à partir de la Phase 2 (agent IA). Installez Python 3.12.'
fi

if command -v uv >/dev/null 2>&1; then
  ok "uv $(uv --version 2>&1)"
else
  info "uv introuvable — requis pour l'agent IA (Phase 2). Installez : pip install uv"
fi

log 'Préparation du fichier .env'
if [ ! -f .env ]; then
  cp .env.example .env
  info '.env créé depuis .env.example — renseignez Supabase, Upstash et MongoDB Atlas.'
else
  info '.env déjà présent (non modifié).'
fi

log 'Installation des dépendances (pnpm install)'
pnpm install

log 'Vérification des variables d’environnement (pnpm env:check)'
if pnpm env:check; then
  log 'Application des migrations Prisma'
  pnpm db:migrate

  log 'Chargement des données de démonstration'
  pnpm db:seed

  printf '\n\033[32mEnvironnement prêt. Lancez "pnpm dev".\033[0m\n'
else
  printf '\n\033[33mVariables d’environnement incomplètes — voir la liste ci-dessus.\033[0m\n'
  printf 'Renseignez .env (Supabase, Upstash, Atlas), puis :\n'
  printf '  pnpm env:check\n  pnpm db:migrate\n  pnpm db:seed\n  pnpm dev\n'
fi

printf 'Comptes démo (après seed) : admin.demo@visago.test, advisor1.demo@visago.test, advisor2.demo@visago.test\n'
