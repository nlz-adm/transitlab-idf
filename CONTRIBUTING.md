# Contribuer à TransitLab Île-de-France

Une gare mal placée, une légende difficile à lire ou une idée pour l’éditeur peuvent faire l’objet d’une contribution. Vous pouvez commencer directement depuis [la carte](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html), sans installer le projet.

[Code de conduite](CODE_OF_CONDUCT.md) · [Signaler une faille](SECURITY.md) · [Sources des données](docs/DATA_SOURCES.md) · [Historique](CHANGELOG.md)

## Faire une première contribution

| Si vous aimez… | Par où commencer | Quel retour laisser |
| --- | --- | --- |
| Les transports franciliens | [Vérifier le nom d’Arcueil-Cachan sur le RER B](https://github.com/nlz-adm/transitlab-idf/issues/13) | Un libellé précis, le lien et la date d’une source officielle. |
| L’accessibilité | [Essayer l’import au clavier](https://github.com/nlz-adm/transitlab-idf/issues/12) | Le navigateur utilisé et l’étape à laquelle le focus se perd, ou une petite correction testée. |
| Les cartes et les fichiers | [Tester un export avec embranchement](https://github.com/nlz-adm/transitlab-idf/issues/14) à partir du [tramway fictif](examples/README.md) | La commande utilisée et les informations attendues dans le fichier. |

Lisez les commentaires et vérifiez que le sujet est encore ouvert. Si quelqu’un travaille déjà sur une correction, vous pouvez proposer de la tester dans un autre navigateur. Retrouvez les [autres tâches pour débuter](https://github.com/nlz-adm/transitlab-idf/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

## Choisir le bon canal

Consultez les [issues existantes](https://github.com/nlz-adm/transitlab-idf/issues?q=is%3Aissue) avant d’[ouvrir une demande](https://github.com/nlz-adm/transitlab-idf/issues/new/choose). Si le sujet existe déjà, ajoutez ce qui permet de le comprendre ou de le reproduire.

| Situation | Informations utiles |
| --- | --- |
| **Signaler un bug** | Étapes depuis l’ouverture de la carte, résultat attendu et observé, navigateur, appareil et zone visible. Pour un décalage graphique, indiquez ce qui change quand vous zoomez. |
| **Corriger une donnée** | Ligne, commune, arrêt ou couche, valeur actuelle et correction proposée. Ajoutez si possible la fiche du producteur, sa date et la licence. |
| **Proposer une amélioration** | Décrivez la personne concernée, la tâche qu’elle cherche à accomplir et un résultat observable qui permettrait de juger la solution. |

Si une station est mal nommée dans le fichier source, choisissez la correction de données. Si le nom est correct mais que l’étiquette recouvre une autre ligne au zoom, choisissez le rapport de bug.

Les issues sont publiques. Masquez vos informations personnelles, les clés d’API et les trajets privés sur les captures et dans les fichiers partagés. Pour une vulnérabilité, suivez [la procédure de sécurité](SECURITY.md).

## Préparer une modification

Pour une correction de texte, vous pouvez utiliser l’éditeur de GitHub et proposer directement une pull request. Pour travailler sur la carte, créez un [fork du dépôt](https://github.com/nlz-adm/transitlab-idf/fork). Avec Git et Node.js installés, remplacez `VOTRE-COMPTE` par votre identifiant et adaptez le nom de branche.

```sh
git clone https://github.com/VOTRE-COMPTE/transitlab-idf.git
cd transitlab-idf
git switch -c correction/nom-de-station
node tools/dev-static-server.cjs
```

Ouvrez [la carte locale](http://127.0.0.1:4173/) ou [l’accueil](http://127.0.0.1:4173/index.html). Le site ne nécessite aucune compilation. Le serveur local occupe le terminal jusqu’à **Ctrl+C**. Pour les contrôles, ouvrez un second terminal à la racine du dépôt. Le fond de plan dépend de services en ligne.

### Où intervenir

| Sujet | Point de départ |
| --- | --- |
| Accueil, panneaux, styles et libellés | [index.html](index.html) et [carte-interactive-ile-de-france.html](carte-interactive-ile-de-france.html) |
| Chargement, dessin, recherche, export et sauvegarde des lignes | [map-boot.js](assets/map-boot.js) et [map-app.js](assets/map-app.js) |
| Tronçons partagés et ressources en cache | [line-index-worker.js](assets/line-index-worker.js) et [sw.js](sw.js) |
| Réseau, couches facultatives et densité | [Inventaire des sources](docs/DATA_SOURCES.md), [catalogue](assets/data-catalog.json) et [scripts de préparation](tools/) |
| Attribution d’une bibliothèque, d’un pictogramme ou d’un fond de plan | [Mentions tierces](THIRD_PARTY_NOTICES.md) |

Si vous modifiez une couche générée, cherchez d’abord son script dans `tools/`. Une correction manuelle de [l’export ferroviaire](assets/official-rail-traces.json) peut disparaître au [rafraîchissement suivant](.github/workflows/refresh-official-rail-traces.yml). Documentez la source, le millésime et les transformations. Une contribution qui identifie une source manquante est utile même sans modifier la carte.

## Choisir les contrôles adaptés

Pour la documentation, relisez le rendu Markdown et ouvrez les liens modifiés. Pour le code ou les données, choisissez les contrôles qui couvrent la modification. Les scripts Node ci-dessous utilisent les modules intégrés. Le validateur Python utilise la bibliothèque standard. Pour reproduire l’environnement des contrôles dans Chromium, privilégiez Node.js 22. Utilisez Python 3 pour les données IRIS.

| Modification | Commande depuis la racine |
| --- | --- |
| [Comparaison des gares](examples/README.md#comparer-les-noms-et-positions-des-gares) | `node --test examples/compare-stations.test.cjs` |
| Moteur JavaScript | `node --check assets/map-app.js` |
| Densité et limites de la vue | `node tools/test-iris-map-logic.cjs` |
| Jonctions, décalages et position des stations | `node tools/test-route-topology.cjs` |
| Détection de chevauchements sur des exemples construits | `node tools/test-route-overlap-audit.cjs` |
| Examen des tracés embarqués | `node tools/audit-route-overlaps.cjs` |
| Données IRIS, fichiers gzip, codes et limites géographiques | `python tools/validate-iris-density.py` |

Selon l’installation, utilisez `python3` ou `py -3` à la place de `python`. L’audit de chevauchements signale des tronçons à examiner. Des lignes peuvent légitimement partager un même axe.

### Rendu et interactions dans Chromium

Laissez le serveur tourner sur le port 4173. Dans le second terminal, installez Playwright et Chromium pour les contrôles visuels. Si votre copie contient `package-lock.json`, utilisez la version verrouillée comme dans la [CI proposée dans la PR nº 11](https://github.com/nlz-adm/transitlab-idf/pull/11). Sur une révision antérieure sans ce fichier, remplacez la première commande par `npm install --no-save --package-lock=false --ignore-scripts playwright@1.66.1`.

```sh
npm ci --ignore-scripts
npx playwright install chromium
node tools/test-route-rendering.mjs
```

Le contrôle IRIS active la densité, mesure le délai d’apparition des libellés et enregistre une capture. Sous PowerShell, utilisez un chemin temporaire Windows.

```powershell
$env:IRIS_SCREENSHOT_PATH = Join-Path $env:TEMP 'transitlab-iris.png'
node tools/test-iris-browser.mjs
```

Sous Linux ou macOS, `node tools/test-iris-browser.mjs` utilise par défaut `/tmp/iris-map-smoke.png`. Les deux scripts acceptent `TRANSITLAB_TEST_URL` pour cibler une autre adresse locale de la page cartographique. Le [workflow IRIS](.github/workflows/validate-iris-density.yml) décrit les mesures répétées effectuées sur GitHub.

Pour une modification visible, indiquez aussi comment retrouver la même vue. Utilisez la même zone et le même zoom pour les captures avant et après. Si vous modifiez un contrôle, essayez de l’atteindre au clavier et sur un écran étroit.

## Proposer la modification

1. Examinez les fichiers avec `git status` et les changements avec `git diff`. Ajoutez les fichiers voulus avec `git add` puis relisez `git diff --staged`. Écartez les clés, les fichiers temporaires et les données personnelles.
2. Enregistrez un commit dont le message décrit la modification et lancez `git push -u origin HEAD` depuis la branche de travail.
3. [Ouvrez une pull request](https://github.com/nlz-adm/transitlab-idf/compare) depuis votre branche vers `nlz-adm/transitlab-idf:main`. Sélectionnez **compare across forks** si nécessaire. Liez l’issue éventuelle et précisez ce qui a été vérifié, les résultats et les limites.
4. Si des retours demandent une correction, poussez les commits supplémentaires sur la même branche. La pull request se mettra à jour.
