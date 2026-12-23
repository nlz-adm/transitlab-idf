# TransitLab Île-de-France

**Explorez le réseau ferré francilien et dessinez vos propres lignes.** TransitLab permet de superposer un projet au réseau existant, de repérer ses correspondances et de partager un tracé ou un plan schématique.

[**Ouvrir la carte interactive**](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html) · [Créer une première ligne](#créer-une-première-ligne) · [Lancer en local](#lancer-en-local) · [Contribuer](#contribuer)

[![Carte de Paris et de sa banlieue avec les lignes ferrées, les correspondances et le panneau de sélection à gauche](docs/images/transitlab-idf.jpg)](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html)

*Vue de la carte publique en décembre 2026. Le panneau de gauche distingue les lignes en service des projets du Grand Paris Express.*

## Créer une première ligne

Pour essayer l’éditeur, imaginez un tramway qui relie deux gares en passant par un quartier de votre choix.

1. Recherchez la première gare dans **Station ou lieu important**. Sur mobile, ouvrez **Lignes et tracé** pour accéder aux outils.
2. Dans **Créer une ligne**, choisissez **Tramway**, donnez un nom à la ligne et choisissez sa couleur.
3. Cliquez sur **Commencer le tracé**. Utilisez **Raccorder une gare existante** pour placer le premier arrêt précisément sur la gare.
4. Cliquez sur la carte pour ajouter un arrêt intermédiaire. Vous pouvez le déplacer, puis raccorder la seconde gare et cliquer sur **Terminer le tracé**.
5. Choisissez **Télécharger GeoJSON** pour reprendre le projet ailleurs, **Prévisualiser le tracé** pour obtenir une image PNG ou **Générer le plan** pour imprimer et exporter en SVG ou PDF.

Le navigateur conserve les lignes personnalisées dans son stockage local. **Exportez vos lignes avant de changer de navigateur ou d’effacer les données du site.** L’import GeoJSON accepte les entités `LineString` comportant au moins deux coordonnées valides, seules ou dans une `FeatureCollection`. Chaque sommet importé devient un arrêt.

## Explorer le territoire

| Pour… | Utilisez… |
| --- | --- |
| Comparer deux dessertes | Les filtres par ligne ou par mode, les noms de stations et les points de correspondance. |
| Situer les projets du Grand Paris Express | Le groupe des lignes 15 à 18 et leurs tracés en pointillés. |
| Examiner les quartiers traversés | La densité de population par commune, puis par maille statistique IRIS en zoomant. |
| Repérer les pôles à desservir | Les couches des emplois, établissements scolaires, grandes gares et aéroports. |
| Lire le tracé dans son environnement | Les limites communales, les cours d’eau et les plans d’eau. |

TransitLab est un projet indépendant de cartographie et de prospective. Les dates affichées pour les projets peuvent évoluer. Les lignes dessinées dans l’éditeur sont des hypothèses de desserte.

## Lancer en local

Avec Git et Node.js installés, exécutez ces commandes dans un terminal. Le serveur fourni utilise les modules intégrés de Node.js. Aucune compilation ni installation de paquets n’est nécessaire pour ouvrir la carte.

```sh
git clone https://github.com/nlz-adm/transitlab-idf.git
cd transitlab-idf
node tools/dev-static-server.cjs
```

Ouvrez [la carte locale](http://127.0.0.1:4173/) ou [la page d’accueil](http://127.0.0.1:4173/index.html). Pour arrêter le serveur, utilisez **Ctrl+C**.

Le fond de plan charge des tuiles en ligne. La carte utilise onyourmap par défaut et propose une clé TomTom facultative dans le panneau latéral. Le cache du navigateur permet de réutiliser certaines ressources déjà consultées. Une connexion reste nécessaire pour récupérer les tuiles et les données absentes du cache.

## Architecture

Le site statique est publié sur GitHub Pages. Le navigateur charge l’interface, puis le moteur Leaflet et les données du réseau. Les couches plus volumineuses se chargent à la demande.

| Composant | Rôle |
| --- | --- |
| [Accueil](index.html) et [carte](carte-interactive-ile-de-france.html) | Présentation du projet et interface de l’éditeur. |
| [Démarrage](assets/map-boot.js) et [moteur](assets/map-app.js) | Chargement différé, rendu, recherche, édition et exports. |
| [Worker](assets/line-index-worker.js) | Indexation des tronçons partagés en arrière-plan. |
| [Catalogue](assets/data-catalog.json) et [index IRIS](assets/population-iris-index.json) | Description des couches et localisation des fichiers de population par département. |
| [Service worker](sw.js) et [manifeste](manifest.json) | Cache des ressources du site et paramètres de l’application web. |
| [Outils](tools/) | Préparation des données, validation géographique et contrôles du rendu. |

Le [rafraîchissement hebdomadaire](.github/workflows/refresh-official-rail-traces.yml) récupère les tracés ferroviaires d’Île-de-France Mobilités. La carte privilégie ces géométries et conserve les tracés embarqués pour les lignes qui en sont absentes.

## Données, licences et crédits

La [licence MIT](LICENSE) couvre le code original de TransitLab. Les données, fonds de plan, logos et bibliothèques conservent leurs conditions propres.

| Couche | Origine et conditions connues |
| --- | --- |
| Tracés ferroviaires | Île-de-France Mobilités, [Tracés du réseau de transport ferré d’Île-de-France](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/traces-du-reseau-ferre-idf), Licence Ouverte 2.0. [Normalisation des géométries](tools/refresh_official_rail_traces.py). |
| Grand Paris Express | Gares et calendriers attribués à la Société des grands projets, tracés à la Métropole du Grand Paris. Références et licences des extraits à confirmer. |
| Population | Insee, population 2022 et contours IRIS 2024 IGN/Insee. [Jointure par code IRIS, simplification et découpage par département](tools/prepare-iris-density.py). Licences des fichiers sources à confirmer. |
| Hydrographie | © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL. [Simplification et compression](tools/prepare-hydrography.py). |
| Enseignement et autres lieux | Répertoires de l’Éducation nationale et de l’enseignement supérieur pour les établissements. Provenance détaillée et licences des établissements, pôles d’emploi, aéroports et autres repères à compléter. |
| Fond de plan | © onyourmap et © TomTom. Les conditions du fournisseur s’appliquent aux tuiles. |

La carte embarque [Leaflet 1.9.4](assets/leaflet.js) sous [licence BSD à deux clauses](https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE). Les droits de réutilisation des logos de lignes restent à documenter.

## Contribuer

- [Signalez un problème](https://github.com/nlz-adm/transitlab-idf/issues/new) en précisant la ligne, la gare ou la commune, le navigateur, les étapes et le résultat attendu. Pour un défaut de rendu, joignez une capture avec le niveau de zoom.
- Pour corriger une donnée, indiquez le lien du producteur, le millésime et les conditions de réutilisation. Si le fichier est généré, précisez aussi le script concerné.
- Pour proposer du code, créez une branche dans votre copie du dépôt et ouvrez une [pull request vers `main`](https://github.com/nlz-adm/transitlab-idf/compare). Décrivez le changement et les contrôles effectués.

Depuis la racine du dépôt, ces contrôles ciblés utilisent Node.js et Python 3.

```sh
node tools/test-iris-map-logic.cjs
node tools/test-route-topology.cjs
node tools/test-route-overlap-audit.cjs
python tools/validate-iris-density.py
```

Les contrôles dans Chromium nécessitent aussi Playwright et un serveur local. Le [workflow de validation](.github/workflows/validate-iris-density.yml) détaille leur configuration.

## Feuille de route

Les prochaines priorités proposées sont de compléter les références des données et des composants tiers, de publier les consignes de contribution et de signalement privé, puis de séparer les validations en lecture seule des mises à jour automatiques des tracés. Un historique des versions permettra de suivre les évolutions de la carte et des données.
