import { z } from 'zod';

export type EnvScope = 'core' | 'api' | 'ai-agent' | 'web' | 'mobile' | 'deploy';

export const ENV_SCOPES: readonly EnvScope[] = [
  'core',
  'api',
  'ai-agent',
  'web',
  'mobile',
  'deploy',
];

export type EnvApp = Exclude<EnvScope, 'core'>;

export const ENV_APPS: readonly EnvApp[] = ['api', 'ai-agent', 'web', 'mobile', 'deploy'];

export type EnvVariableGroup =
  | 'application'
  | 'database'
  | 'supabase'
  | 'mongo'
  | 'redis'
  | 'auth'
  | 'ai'
  | 'email'
  | 'whatsapp'
  | 'security'
  | 'retention'
  | 'observability'
  | 'mobile'
  | 'deploy'
  | 'legal';

export interface EnvVariableSpec {
  readonly key: string;
  readonly scopes: readonly EnvScope[];
  readonly required: boolean;
  readonly group: EnvVariableGroup;
  /** Où trouver la valeur (indice neutre, affiché par env:check). */
  readonly hint: string;
  readonly schema: z.ZodType<string>;
}

const nonEmpty = z.string().trim().min(1, 'Requis / Required');
const url = z.string().trim().url('URL invalide / Invalid URL');
const httpsUrl = z
  .string()
  .trim()
  .url('URL invalide / Invalid URL')
  .refine((value) => /^https:\/\//i.test(value), 'https:// requis / required');
const postgresUrl = z
  .string()
  .trim()
  .regex(/^postgres(ql)?:\/\/.+/i, 'postgresql:// requis / required');
const mongoUrl = z
  .string()
  .trim()
  .regex(/^mongodb(\+srv)?:\/\/.+/i, 'mongodb:// ou mongodb+srv:// requis / required');
const redisUrl = z
  .string()
  .trim()
  .regex(/^rediss?:\/\/.+/i, 'redis:// ou rediss:// requis / required (TLS conseillé)');
const secret = z.string().trim().min(16, 'Au moins 16 caractères / At least 16 characters');
const positiveInt = z
  .string()
  .trim()
  .regex(/^\d+$/, 'Entier positif requis / Positive integer required');
const optionalLocaleList = z
  .string()
  .trim()
  .regex(/^(fr|ar|en)(,(fr|ar|en))*$/i, 'fr,ar,en attendu / expected');

const required = (
  key: string,
  scopes: readonly EnvScope[],
  group: EnvVariableGroup,
  hint: string,
  schema: z.ZodType<string> = nonEmpty,
): EnvVariableSpec => ({ key, scopes, group, hint, schema, required: true });

const optional = (
  key: string,
  scopes: readonly EnvScope[],
  group: EnvVariableGroup,
  hint: string,
  schema: z.ZodType<string> = nonEmpty,
): EnvVariableSpec => ({ key, scopes, group, hint, schema, required: false });

export const ENV_VARIABLES: readonly EnvVariableSpec[] = [
  // Core — nécessaire pour lancer/migrer la plateforme en local.
  optional('NODE_ENV', ['core'], 'application', 'development | production | test'),
  required('APP_BASE_URL', ['core'], 'application', 'URL publique du site (Vercel)', url),
  optional('DEFAULT_LOCALE', ['core'], 'application', 'Langue par défaut (fr/ar/en)'),
  optional('SUPPORTED_LOCALES', ['core'], 'application', 'Liste fr,ar,en', optionalLocaleList),
  required(
    'DATABASE_URL',
    ['core'],
    'database',
    'Supabase → Database → URI poolée (port 6543)',
    postgresUrl,
  ),
  required(
    'DIRECT_DATABASE_URL',
    ['core'],
    'database',
    'Supabase → Database → URI directe (port 5432, migrations)',
    postgresUrl,
  ),

  // API
  required('WEB_ORIGIN', ['api'], 'application', 'Origine CORS autorisée (site web)', url),
  required(
    'API_BASE_URL',
    ['api', 'ai-agent'],
    'application',
    'URL publique de l’API (Render/Railway)',
    url,
  ),
  optional('API_PORT', ['api'], 'application', 'Port local de l’API (défaut 4000)', positiveInt),
  optional('API_HOST', ['api'], 'application', 'Hôte d’écoute de l’API (défaut 0.0.0.0)'),
  optional(
    'CONSENT_TEXT_VERSION',
    ['api'],
    'security',
    'Version du texte de consentement (défaut law-09-08-v1)',
  ),
  required('SUPABASE_URL', ['api', 'ai-agent'], 'supabase', 'Supabase → API → URL', url),
  required('SUPABASE_ANON_KEY', ['api'], 'supabase', 'Supabase → API → anon key'),
  required(
    'SUPABASE_SERVICE_ROLE_KEY',
    ['api', 'ai-agent'],
    'supabase',
    'Supabase → API → service_role key (serveur uniquement)',
    secret,
  ),
  optional('SUPABASE_JWT_SECRET', ['api'], 'supabase', 'Supabase → API → JWT Secret', secret),
  optional(
    'SUPABASE_STORAGE_BUCKET',
    ['api', 'ai-agent'],
    'supabase',
    'Bucket privé (défaut visa-documents)',
  ),
  optional(
    'SUPABASE_UPLOAD_URL_TTL_SECONDS',
    ['api'],
    'supabase',
    'TTL upload (max 600)',
    positiveInt,
  ),
  optional(
    'SUPABASE_VIEW_URL_TTL_SECONDS',
    ['api'],
    'supabase',
    'TTL lecture (max 300)',
    positiveInt,
  ),
  required(
    'MONGODB_URI',
    ['api', 'ai-agent'],
    'mongo',
    'Atlas → Database → Connect → Drivers',
    mongoUrl,
  ),
  required('MONGODB_DB', ['api', 'ai-agent'], 'mongo', 'Nom de la base Atlas (ex. visago)'),
  required('REDIS_URL', ['api'], 'redis', 'Upstash → Redis → Endpoint TLS (rediss://)', redisUrl),
  optional('ADMIN_SESSION_SECRET', ['api'], 'auth', 'openssl rand -hex 32', secret),
  required(
    'TRACKING_TOKEN_SECRET',
    ['api'],
    'auth',
    'Secret de signature des jetons de suivi',
    secret,
  ),
  optional(
    'TRACKING_TOKEN_TTL_SECONDS',
    ['api'],
    'auth',
    'Durée de vie du jeton de suivi (défaut 900)',
    positiveInt,
  ),
  required('OTP_SECRET', ['api'], 'auth', 'Secret de hachage des codes OTP', secret),
  optional('OTP_TTL_SECONDS', ['api'], 'auth', 'Durée de vie OTP (défaut 600)', positiveInt),
  optional('OTP_MAX_ATTEMPTS', ['api'], 'auth', 'Tentatives OTP max (défaut 5)', positiveInt),
  optional('OTP_RESEND_COOLDOWN_SECONDS', ['api'], 'auth', 'Délai entre 2 envois OTP', positiveInt),
  required('AI_AGENT_URL', ['api'], 'ai', 'URL du service IA (Render/Railway)', url),
  required('AI_WEBHOOK_SECRET', ['api', 'ai-agent'], 'ai', 'Secret HMAC des callbacks IA', secret),
  optional('AI_PROVIDER', ['ai-agent'], 'ai', 'Fournisseur LLM (optionnel)'),
  optional(
    'AI_API_KEY',
    ['ai-agent'],
    'ai',
    'Clé LLM (optionnelle, pipeline déterministe sans clé)',
  ),
  optional('AI_MODEL', ['ai-agent'], 'ai', 'Nom du modèle LLM'),
  optional('AI_TIMEOUT_MS', ['api', 'ai-agent'], 'ai', 'Timeout pipeline IA', positiveInt),
  optional(
    'AI_REVIEW_TIMEOUT_MINUTES',
    ['api'],
    'ai',
    'Timeout avant passage conseiller',
    positiveInt,
  ),
  optional('EMAIL_PROVIDER', ['api'], 'email', 'console | smtp | resend'),
  optional('EMAIL_FROM', ['api'], 'email', 'Adresse expéditrice'),
  optional('SMTP_HOST', ['api'], 'email', 'Hôte SMTP'),
  optional('SMTP_PORT', ['api'], 'email', 'Port SMTP', positiveInt),
  optional('SMTP_USER', ['api'], 'email', 'Utilisateur SMTP'),
  optional('SMTP_PASSWORD', ['api'], 'email', 'Mot de passe SMTP'),
  optional('RESEND_API_KEY', ['api'], 'email', 'Resend → API Keys'),
  optional('WHATSAPP_PROVIDER', ['api'], 'whatsapp', 'console | cloud'),
  optional('WHATSAPP_PHONE_NUMBER_ID', ['api'], 'whatsapp', 'Meta → WhatsApp → Phone Number ID'),
  optional('WHATSAPP_ACCESS_TOKEN', ['api'], 'whatsapp', 'Meta → WhatsApp → Access Token'),
  optional('WHATSAPP_VERIFY_TOKEN', ['api'], 'whatsapp', 'Jeton de vérification webhook'),
  optional('RATE_LIMIT_WINDOW_MS', ['api'], 'security', 'Fenêtre de rate limit (ms)', positiveInt),
  optional('RATE_LIMIT_MAX', ['api'], 'security', 'Requêtes max par fenêtre', positiveInt),
  optional('REQUEST_BODY_LIMIT_MB', ['api'], 'security', 'Taille max du corps (Mo)', positiveInt),
  optional(
    'DOC_RETENTION_DAYS',
    ['api', 'ai-agent'],
    'retention',
    'Rétention documents (90)',
    positiveInt,
  ),
  optional(
    'DELETION_REQUEST_MAX_DAYS',
    ['api'],
    'retention',
    'Délai de traitement (30)',
    positiveInt,
  ),
  optional('LOG_LEVEL', ['api', 'ai-agent', 'web'], 'observability', 'info | debug | warn | error'),
  optional('SENTRY_DSN', ['api', 'ai-agent', 'web'], 'observability', 'Sentry → Client Keys', url),
  optional(
    'SENTRY_ENVIRONMENT',
    ['api', 'ai-agent', 'web'],
    'observability',
    'development | production',
  ),

  // Web (Next.js)
  required(
    'NEXT_PUBLIC_SUPABASE_URL',
    ['web'],
    'supabase',
    'Supabase → API → Project URL (public)',
    url,
  ),
  required(
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    ['web'],
    'supabase',
    'Supabase → API → anon key (public)',
  ),
  required(
    'NEXT_PUBLIC_API_BASE_URL',
    ['web'],
    'application',
    'URL publique de l’API (navigateur)',
    url,
  ),
  optional(
    'NEXT_PUBLIC_API_MODE',
    ['web'],
    'application',
    'http = API réelle ; mock ou vide = version aperçu',
  ),
  optional(
    'NEXT_PUBLIC_ALLOW_PREVIEW',
    ['web'],
    'application',
    'true = autorise explicitement la démo en production',
    z.enum(['true', 'false']),
  ),

  // Mobile (Expo)
  required('EXPO_PUBLIC_API_BASE_URL', ['mobile'], 'mobile', 'URL publique de l’API', url),
  required('EXPO_PUBLIC_SUPABASE_URL', ['mobile'], 'mobile', 'Supabase → Project URL', url),
  required('EXPO_PUBLIC_SUPABASE_ANON_KEY', ['mobile'], 'mobile', 'Supabase → anon key'),
  optional('EXPO_PUBLIC_DEFAULT_LOCALE', ['mobile'], 'mobile', 'fr | ar | en'),

  // Déploiement (CI/CD, pas au runtime)
  optional('VERCEL_DEPLOY_HOOK_URL', ['deploy'], 'deploy', 'Vercel → Git → Deploy Hook', httpsUrl),
  optional(
    'RENDER_API_DEPLOY_HOOK_URL',
    ['deploy'],
    'deploy',
    'Render/Railway → Deploy Hook API',
    httpsUrl,
  ),
  optional(
    'RENDER_AI_DEPLOY_HOOK_URL',
    ['deploy'],
    'deploy',
    'Render/Railway → Deploy Hook IA',
    httpsUrl,
  ),
  optional('EXPO_TOKEN', ['deploy'], 'deploy', 'expo.dev → Access tokens'),

  // Légal (obligatoire avant production, non bloquant en dev)
  optional('COMPANY_NAME', ['web'], 'legal', 'Nom légal de la société'),
  optional('COMPANY_RC', ['web'], 'legal', 'Numéro RC'),
  optional('COMPANY_ICE', ['web'], 'legal', 'Identifiant ICE'),
  optional('COMPANY_ADDRESS', ['web'], 'legal', 'Adresse du siège'),
  optional('COMPANY_EMAIL', ['web'], 'legal', 'E-mail de contact'),
  optional('LEGAL_HOST_NAME', ['web'], 'legal', 'Hébergeur (Vercel/Render/Railway)'),
  optional('LEGAL_HOST_ADDRESS', ['web'], 'legal', 'Adresse de l’hébergeur'),
  optional('CNDP_DECLARATION_NUMBER', ['web'], 'legal', 'Numéro de déclaration CNDP'),
];
