# Application mobile

Application Expo Router en TypeScript strict. Les polices Fraunces, Inter et IBM Plex Sans Arabic
sont chargées avec `expo-font`. Les packs et les couleurs proviennent des packages partagés.

## Démarrer

Depuis la racine du monorepo :

```powershell
pnpm install
pnpm dev:mobile
```

Le client mock en mémoire est utilisé par défaut. Il ne contacte aucun backend et ne nécessite ni
fichier `.env` ni secret.

Pour utiliser l’API réelle, définir `EXPO_PUBLIC_API_MODE=http` et `EXPO_PUBLIC_API_URL` dans
l’environnement avant de démarrer. Les variables `EXPO_PUBLIC_*` sont intégrées à l’application :
ne jamais y placer de secret. Le mode mock est bloqué dans les builds de production, sauf si
`EXPO_PUBLIC_ALLOW_PREVIEW=true` est explicitement activé pour une build de prévisualisation.

## Vérifications

```powershell
pnpm --filter @visago/mobile lint
pnpm --filter @visago/mobile typecheck
pnpm --filter @visago/mobile test
npx expo-doctor
```

Les tests utilisent Jest, `jest-expo` et React Native Testing Library. Les dictionnaires français,
arabe et anglais sont typés à partir du dictionnaire français : toute clé manquante échoue à la
vérification TypeScript. Le choix de l’arabe persiste et demande un redémarrage pour appliquer le
sens RTL natif.

## Authentification

L’écran de connexion accepte un e-mail ou un numéro marocain normalisé par
`@visago/validation`. Le mode mock génère un code à 6 chiffres visible uniquement dans la
prévisualisation de développement, simule l’envoi, l’expiration après 10 minutes et le blocage
après 5 erreurs. La vérification inclut un délai de 60 secondes avant le renvoi. Le jeton de
session est conservé avec `expo-secure-store` et supprimé à la déconnexion.

Le client HTTP utilise les endpoints de suivi existants (`/v1/tracking/otp` et
`/v1/tracking/verify`), qui exigent une référence de dossier. Comme l’écran d’authentification
ne collecte qu’un e-mail ou un téléphone, la connexion HTTP depuis cet écran affiche une erreur
explicite jusqu’à ce qu’une API de connexion par identifiant soit disponible. Le mode mock reste
le mode par défaut.
