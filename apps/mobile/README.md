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
