#requires -Version 5.1
<#
.SYNOPSIS
  Initialise l'environnement de développement Visago sur Windows (PowerShell 5.1+).

.DESCRIPTION
  Vérifie les outils, copie .env.example vers .env, installe les dépendances,
  démarre PostgreSQL/MongoDB/Redis, applique les migrations Prisma et charge le seed.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\infra\scripts\setup-dev.ps1
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = (Resolve-Path (Join-Path $scriptDir '..\..')).Path
Set-Location -LiteralPath $repoRoot

function Write-Step([string]$Message) {
  Write-Host "`n==> $Message" -ForegroundColor Cyan
}

function Assert-Command([string]$Name, [string]$Hint) {
  $command = Get-Command $Name -ErrorAction SilentlyContinue
  if (-not $command) {
    throw "Outil manquant : '$Name'. $Hint"
  }
  Write-Host "  [ok] $Name" -ForegroundColor Green
}

Write-Step 'Vérification des outils'
Assert-Command 'node' 'Installez Node.js LTS : https://nodejs.org/'
Assert-Command 'git' 'Installez Git : https://git-scm.com/'
Assert-Command 'docker' 'Installez Docker Desktop et démarrez-le.'
Assert-Command 'pnpm' "Activez pnpm via 'corepack enable' ou 'npm install -g pnpm'."

$nodeVersion = (node --version).TrimStart('v')
Write-Host "  Node.js $nodeVersion" -ForegroundColor DarkGray

$python = Get-Command 'python' -ErrorAction SilentlyContinue
if (-not $python) {
  Write-Host '  [info] Python introuvable — requis à partir de la Phase 2 (agent IA, uv).' -ForegroundColor Yellow
} else {
  Write-Host "  [ok] python" -ForegroundColor Green
}

Write-Step 'Préparation du fichier .env'
$envPath = Join-Path $repoRoot '.env'
$examplePath = Join-Path $repoRoot '.env.example'
if (-not (Test-Path -LiteralPath $envPath)) {
  Copy-Item -LiteralPath $examplePath -Destination $envPath
  Write-Host '  .env créé depuis .env.example — complétez les valeurs [À COMPLÉTER].' -ForegroundColor Yellow
} else {
  Write-Host '  .env déjà présent (non modifié).' -ForegroundColor DarkGray
}

Write-Step 'Installation des dépendances (pnpm install)'
pnpm install
if ($LASTEXITCODE -ne 0) { throw 'pnpm install a échoué.' }

Write-Step 'Démarrage de l’infrastructure Docker'
docker compose -f infra/docker/docker-compose.yml up -d
if ($LASTEXITCODE -ne 0) { throw 'docker compose up a échoué. Docker Desktop est-il démarré ?' }

Write-Step 'Attente de PostgreSQL'
$ready = $false
for ($attempt = 1; $attempt -le 30; $attempt++) {
  $status = docker inspect --format '{{.State.Health.Status}}' visago-postgres 2>$null
  if ($status -eq 'healthy') { $ready = $true; break }
  Start-Sleep -Seconds 2
}
if (-not $ready) {
  throw 'PostgreSQL n’est pas devenu healthy. Consultez : pnpm infra:logs'
}
Write-Host '  PostgreSQL healthy.' -ForegroundColor Green

Write-Step 'Génération du client Prisma'
pnpm db:generate
if ($LASTEXITCODE -ne 0) { throw 'La génération Prisma a échoué.' }

Write-Step 'Application des migrations'
pnpm db:migrate
if ($LASTEXITCODE -ne 0) { throw 'Les migrations Prisma ont échoué.' }

Write-Step 'Chargement des données de démonstration'
pnpm db:seed
if ($LASTEXITCODE -ne 0) { throw 'Le seed a échoué.' }

Write-Host "`nEnvironnement prêt. Lancez 'pnpm dev' pour démarrer les applications." -ForegroundColor Green
Write-Host 'Comptes démo : admin.demo@visago.test, advisor1.demo@visago.test, advisor2.demo@visago.test' -ForegroundColor DarkGray
