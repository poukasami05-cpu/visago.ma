#!/usr/bin/env bash
# Initialise l'environnement de développement Visago (Linux / macOS / WSL).
# Usage : bash infra/scripts/setup-dev.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "${REPO_ROOT}"

log() { printf '\n\033[36m==> %s\033[0m\n' "$1"; }
ok() { printf '  \033[32m[ok] %s\033[0m\n' "$1"; }
warn() { printf '  \033[33m[%s] %s\033[0m\n' "info" "$1"; }

require() {
  if ! command -v "$1" >/dev/null 2>&1; then
    printf 'Outil manquant : %s. %s\n' "$1" "$2" >&2
    exit 1
  fi
  ok "$1"
}

log 'Vérification des outils'
require node 'Installez Node.js LTS : https://nodejs.org/'
require git 'Installez Git : https://git-scm.com/'
require docker 'Installez Docker et démarrez-le.'
require pnpm "Activez pnpm via 'corepack enable' ou 'npm install -g pnpm'."

if command -v python3 >/dev/null 2>&1; then
  ok python3
else
  warn 'Python absent — requis à partir de la Phase 2 (agent IA, uv).'
fi

log 'Préparation du fichier .env'
if [ ! -f .env ]; then
  cp .env.example .env
  warn '.env créé depuis .env.example — complétez les valeurs [À COMPLÉTER].'
else
  warn '.env déjà présent (non modifié).'
fi

log 'Installation des dépendances (pnpm install)'
pnpm install

log 'Démarrage de l’infrastructure Docker'
docker compose -f infra/docker/docker-compose.yml up -d

log 'Attente de PostgreSQL'
ready=0
for _ in $(seq 1 30); do
  status="$(docker inspect --format '{{.State.Health.Status}}' visago-postgres 2>/dev/null || true)"
  if [ "${status}" = "healthy" ]; then
    ready=1
    break
  fi
  sleep 2
done
if [ "${ready}" -ne 1 ]; then
  echo 'PostgreSQL n’est pas devenu healthy. Consultez : pnpm infra:logs' >&2
  exit 1
fi
ok 'PostgreSQL healthy.'

log 'Génération du client Prisma'
pnpm db:generate

log 'Application des migrations'
pnpm db:migrate

log 'Chargement des données de démonstration'
pnpm db:seed

printf '\n\033[32mEnvironnement prêt. Lancez "pnpm dev".\033[0m\n'
printf 'Comptes démo : admin.demo@visago.test, advisor1.demo@visago.test, advisor2.demo@visago.test\n'
