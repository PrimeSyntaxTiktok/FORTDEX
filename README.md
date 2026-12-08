<p align="center"><img src="app/img/brand/logo-full.webp" width="460" alt="FortDex"></p>

<p align="center"><b>Tous les esprits de Fortnite, saison par saison.</b><br>Windows · Android · Web</p>

## Télécharger

| Plateforme | Lien |
|---|---|
| Windows | [FortDex-Setup.exe (dernière version)](https://github.com/PrimeSyntaxTiktok/FORTDEX/releases/latest) |
| Android | [FortDex.apk (dernière version)](https://github.com/PrimeSyntaxTiktok/FORTDEX/releases/latest) |
| Web | https://primesyntaxtiktok.github.io/FORTDEX/ |

Les applications se mettent à jour toutes seules depuis les releases de ce dépôt, et la liste des esprits se met à jour depuis `app/data/esprits.json` sans réinstallation.

## Fonctionnalités
- 84 esprits, 367 formes, 12 saisons (Chapitre 6 → Infinite) ;
- page Esprits : une ligne par esprit avec toutes ses variantes (glissables sur téléphone), étoile = variante obtenue ;
- page Leaks : esprits, variantes, événements et nouveautés repérés par les dataminers, avec date probable, fiabilité et sources ;
- chronologie des saisons, fiches détaillées ;
- suivi de collection : étoile = variante obtenue, couronne = esprit maîtrisé, export/import ;
- compteur anonyme des installations et des visites, annoncé sur Discord via un relais Cloudflare ;
- guide des mécaniques (sanctuaires, extraction, XP, poussière, codes).

## Structure
```
app/            application web partagée (HTML/CSS/JS, données, visuels)
electron/       coque Windows (Electron + electron-updater)
android/        projet Android (Capacitor) + plugin de mise à jour APK
relay/          relais Cloudflare (compteur d'installations → Discord)
scripts/        source.py (base éditable), leaks.py, build_data.py, make_brand.py, release.py
.github/        compilation Windows + Android et publication automatiques
```

## Ajouter ou corriger des esprits
1. Modifier `scripts/source.py` (saisons, esprits, formes).
2. `python scripts/build_data.py --images` (régénère `app/data/esprits.json` et télécharge les visuels manquants).
3. Commit + push sur `main` : toutes les applications installées récupèrent la nouvelle base automatiquement.

## Mettre à jour les leaks
1. Modifier `scripts/leaks.py` (une entrée par info, avec sources, date probable et fiabilité).
2. `python scripts/build_data.py`, puis commit + push sur `main` : la page Leaks se met à jour dans toutes les applications, sans nouvelle version.

## Relais Cloudflare (compteur + Discord)
Le dossier `relay/` contient un Cloudflare Worker (`fortdex-relay.fortdex-relay.workers.dev`) qui compte les nouvelles installations et les nouveaux visiteurs (identifiant aléatoire, une fois par appareil) et poste un message sur Discord.
- Le lien du webhook Discord est un **secret Cloudflare** (`DISCORD_WEBHOOK`), jamais dans le dépôt.
- Déployer : `cd relay && npm install && npx wrangler deploy`.
- Changer de webhook : `npx wrangler secret put DISCORD_WEBHOOK`.
- Totaux publics : `https://fortdex-relay.fortdex-relay.workers.dev/stats`.

## Publier une nouvelle version de l'application
1. Écrire `release-notes/vX.Y.Z.md`.
2. `python scripts/release.py X.Y.Z` → GitHub Actions compile l'installateur Windows et l'APK Android signé, puis publie la release.

La clé de signature Android est stockée dans les secrets du dépôt (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`). Elle ne doit jamais changer, sinon les mises à jour Android ne s'installeront plus par-dessus l'application.

## Développement
```
npm install
npm start            # Windows (Electron)
npm run serve        # version web sur http://localhost:5173
npm run dist:win     # installateur Windows dans dist/
```

---
FortDex est une application de fan gratuite et non officielle, non affiliée à Epic Games. Fortnite, les esprits et leurs visuels appartiennent à Epic Games, Inc. Données : [Fortnite Wiki](https://fortnite.weirdgloop.org/w/Sprites) (CC BY-NC-SA) et presse spécialisée.
