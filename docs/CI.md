# Contrôles de la carte et publication des tracés

Le [workflow CI](../.github/workflows/ci.yml) s’exécute sur les pull requests, les mises à jour de `main` et à la demande. Les contrôles disposent de `contents: read`. Ils utilisent les données fournies dans le dépôt. Le navigateur peut demander des tuiles en ligne.

| Contrôle | Résultat à examiner |
| --- | --- |
| Code et données | Syntaxe JavaScript et Python, lecture des fichiers JSON, structure des tracés IDFM, validation IRIS, jonctions et détection de chevauchements. Les chevauchements signalés par l’audit sont des candidats à examiner. |
| [Carte dans Chromium](../.github/workflows/validate-iris-density.yml) | Icônes de mode, aperçu des lignes personnalisées, alignement des gares et des correspondances, affichage de la densité IRIS. Les captures disponibles sont conservées sept jours. |

Pour une pull request, le contrôle IRIS utilise cinq mesures sur la proposition et cinq sur la révision cible de la PR. Le résumé compare les médianes. La référence est chargée telle quelle depuis GitHub et doit prendre en charge le paramètre `?test=1`. Une exécution ordinaire sur `main` mesure la carte une fois. Pour refaire la comparaison depuis une branche, lancez **Rendu et densité IRIS** manuellement avec l’option de comparaison.

## Reproduire les contrôles

Depuis la racine du dépôt avec Node.js 22 et Python 3.13, lancez les contrôles concernant votre modification.

```sh
python tools/validate-official-rail-traces.py
python tools/validate-iris-density.py
node tools/test-iris-map-logic.cjs
node tools/test-route-topology.cjs
node tools/test-route-overlap-audit.cjs
node tools/audit-route-overlaps.cjs
```

Pour les contrôles visuels, utilisez les dépendances du [fichier de verrouillage](../package-lock.json). La commande `npm ci` remplace les dépendances déjà installées dans `node_modules`.

```sh
npm ci --ignore-scripts
npx playwright install chromium
node tools/dev-static-server.cjs
```

Dans un autre terminal à la racine du dépôt, lancez `node tools/test-route-rendering.mjs`, puis `node tools/test-iris-browser.mjs`. Sous PowerShell, définissez d’abord `$env:IRIS_SCREENSHOT_PATH = Join-Path $env:TEMP 'transitlab-iris.png'`. Sous Linux, la CI installe aussi les bibliothèques système avec `playwright install --with-deps chromium`.

## Actualiser les tracés IDFM

Le [workflow de rafraîchissement](../.github/workflows/refresh-official-rail-traces.yml) intervient le lundi à 04 h 17 UTC, sur demande ou après modification de ses scripts ou de son workflow sur `main`. Les tâches sont limitées à `main` dans le dépôt d’origine.

1. **Génération en lecture seule.** Le traitement télécharge l’export IDFM, le décompresse si nécessaire, normalise les géométries et vérifie le résultat avec le [même validateur](../tools/validate-official-rail-traces.py) que la CI. Si le fichier est inchangé, la publication est ignorée.
2. **Publication avec droit d’écriture.** Une machine distincte récupère par son identifiant le fichier validé de cette exécution. Elle contrôle son empreinte SHA-256, prépare un commit limité à `assets/official-rail-traces.json` et pousse sans forcer vers `main`. Le jeton utilisé pour le push est fourni uniquement à cette étape.

Si `main` a avancé et que Git refuse la mise à jour, relancez le workflow depuis la dernière révision de `main`. Si une règle de branche interdit le push automatisé, conservez la règle et faites examiner la mise à jour des données dans une pull request.

Les actions externes sont référencées par leur commit complet. Lors d’une mise à jour, contrôlez la correspondance entre le commit et la publication du dépôt amont et actualisez le commentaire de version.
