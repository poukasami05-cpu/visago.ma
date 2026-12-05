#requires -Version 5.1
<#
.SYNOPSIS
  Initialise l'environnement de développement Visago sur Windows (services hébergés).

.DESCRIPTION
  1. Vérifie Node.js, pnpm, git, Python 3.12 et uv.
  2. Copie .env.example vers .env s'il n'existe pas.
  3. Installe les dépendances (pnpm install).
  4. Valide les variables avec `pnpm env:check`.
  5. Si .env est complet, applique les migrations Prisma et charge le seed.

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

function Write-Ok([string]$Message) {
  Write-Host "  [ok] $Message" -ForegroundColor Green
}

function Write-Warn([string]$Message) {
  Write-Host "  [info] $Message" -ForegroundColor Yellow
}

function Assert-Command([string]$Name, [string]$Hint) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "Outil manquant : '$Name'. $Hint"
  }
  Write-Ok $Name
}

Write-Step 'Vérification des outils'
Assert-Command 'node' 'Installez Node.js LTS : https://nodejs.org/'
Assert-Command 'pnpm' "Activez pnpm via 'corepack enable' ou 'npm install -g pnpm'."
Assert-Command 'git' 'Installez Git : https://git-scm.com/'

$nodeVersion = (node --version).TrimStart('v')
Write-Host "  Node.js $nodeVersion" -ForegroundColor DarkGray

$pythonVersion = $null
foreach ($candidate in @('python', 'python3', 'py')) {
  if (-not (Get-Command $candidate -ErrorAction SilentlyContinue)) { continue }
  $output = (cmd /c "$candidate --version 2>&1" | Out-String).Trim()
  if ($LASTEXITCODE -eq 0 -and $output -match 'Python\s+\d+\.\d+') {
    $pythonVersion = $output
    break
  }
}

if (-not $pythonVersion) {
  Write-Warn 'Python introuvable — requis à partir de la Phase 2 (agent IA). Installez Python 3.12.'
} elseif ($pythonVersion -match 'Python\s+(\d+)\.(\d+)') {
  $major = [int]$Matches[1]
  $minor = [int]$Matches[2]
  if ($major -gt 3 -or ($major -eq 3 -and $minor -ge 12)) {
    Write-Ok $pythonVersion
  } else {
    Write-Warn "$pythonVersion détecté — Python 3.12+ requis pour l'agent IA."
  }
}

if (Get-Command 'uv' -ErrorAction SilentlyContinue) {
  $uvVersion = (cmd /c 'uv --version 2>&1' | Out-String).Trim()
  if ($LASTEXITCODE -eq 0) {
    Write-Ok $uvVersion
  } else {
    Write-Warn 'uv présent mais non fonctionnel — réinstallez : pip install uv'
  }
} else {
  Write-Warn "uv introuvable — requis pour l'agent IA (Phase 2). Installez : pip install uv"
}

Write-Step 'Préparation du fichier .env'
$envPath = Join-Path $repoRoot '.env'
$examplePath = Join-Path $repoRoot '.env.example'
if (-not (Test-Path -LiteralPath $envPath)) {
  Copy-Item -LiteralPath $examplePath -Destination $envPath
  Write-Warn '.env créé depuis .env.example — renseignez Supabase, Upstash et MongoDB Atlas.'
} else {
  Write-Warn '.env déjà présent (non modifié).'
}

Write-Step 'Installation des dépendances (pnpm install)'
pnpm install
if ($LASTEXITCODE -ne 0) { throw 'pnpm install a échoué.' }

Write-Step "Vérification des variables d'environnement (pnpm env:check)"
pnpm env:check
$environmentReady = ($LASTEXITCODE -eq 0)

if ($environmentReady) {
  Write-Step 'Application des migrations Prisma'
  pnpm db:migrate
  if ($LASTEXITCODE -ne 0) { throw 'Les migrations Prisma ont échoué. Vérifiez DATABASE_URL / DIRECT_DATABASE_URL.' }

  Write-Step 'Chargement des données de démonstration'
  pnpm db:seed
  if ($LASTEXITCODE -ne 0) { throw 'Le seed a échoué.' }

  Write-Host "`nEnvironnement prêt. Lancez 'pnpm dev'." -ForegroundColor Green
} else {
  Write-Host "`nVariables d'environnement incomplètes — voir la liste ci-dessus." -ForegroundColor Yellow
  Write-Host 'Renseignez .env (Supabase → Database/API, Upstash → Redis, Atlas → Mongo), puis :' -ForegroundColor DarkGray
  Write-Host '  pnpm env:check' -ForegroundColor DarkGray
  Write-Host '  pnpm db:migrate' -ForegroundColor DarkGray
  Write-Host '  pnpm db:seed' -ForegroundColor DarkGray
  Write-Host '  pnpm dev' -ForegroundColor DarkGray
}

Write-Host 'Comptes démo (après seed) : admin.demo@visago.test, advisor1.demo@visago.test, advisor2.demo@visago.test' -ForegroundColor DarkGray
