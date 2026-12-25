# TransitLab Île-de-France

**Explorez le réseau ferré francilien et dessinez vos propres lignes.** TransitLab permet de superposer un projet au réseau existant, de repérer ses correspondances et de partager un tracé ou un plan schématique.

[**Ouvrir la carte interactive**](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html) · [Atelier bêta](https://nlz-adm.github.io/transitlab-idf/beta/) · [Créer une première ligne](#créer-une-première-ligne) · [Lancer en local](#lancer-en-local) · [Contribuer](#contribuer) · [Feuille de route](docs/ROADMAP.md)

[![Carte de Paris et de sa banlieue avec les lignes ferrées, les correspondances et le panneau de sélection à gauche](docs/images/transitlab-idf.jpg)](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html)

*Vue de la carte publique en décembre 2026. Le panneau de gauche distingue les lignes en service des projets du Grand Paris Express.*

## Suivre une rame

Sur la [carte complète](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html), ouvrir **Rames 2D / 3D**. **Réseau 2D** affiche simultanément le métro, le RER, les tramways et le Transilien. Sélectionner un point et choisir **Ouvrir en 3D** pour retrouver la même course. Dans **Rame 3D**, choisir une ligne et cliquer sur une miniature ou sur **Suivre la rame**. Les flèches changent de course. Faire glisser le modèle dans la fiche pour le tourner. La carte et la fiche affichent une miniature aux proportions raccourcies. **Agrandir le modèle 3D** ouvre cette miniature avec rotation et inclinaison. Choisir **Rame entière** pour voir la composition de référence ou **Cabine** pour le gros plan. **Simuler** permet de choisir une heure de Paris sans interroger PRIM. **Maintenant** revient au service en cours.

Les positions sont estimées à partir des horaires d’Île-de-France Mobilités. Les annonces disponibles de PRIM corrigent l’heure d’arrivée et le temps à quai de chaque arrêt rapproché. Les repères verts identifient les estimations ajustées. Dans la fiche 3D, déplier **Attente aux prochains arrêts** pour consulter les passages suivants. La série représentée est une référence pour la ligne. Les passages reçus ne précisent pas le matériel de chaque course. Une course peut être absente, modifiée ou supprimée sur le terrain. Voir les [sources, limites et modalités de renouvellement](docs/DATA_SOURCES.md#horaires-et-positions-estimées-des-rames).

## Créer une première ligne

Vous préférez partir d’un exemple ? [Essayez le Tram des jardins](examples/README.md), un trajet fictif de trois arrêts à importer près de la place d’Italie. Vous pourrez renommer un arrêt et générer un plan.

Pour essayer l’éditeur, imaginez un tramway qui relie deux gares en passant par un quartier de votre choix.

1. Recherchez la première gare dans **Station ou lieu important**. Sur mobile, ouvrez **Lignes et tracé** pour accéder aux outils.
2. Dans **Créer une ligne**, choisissez **Tramway**, donnez un nom à la ligne et choisissez sa couleur.
3. Cliquez sur **Commencer le tracé**. Utilisez **Raccorder une gare existante** pour placer le premier arrêt précisément sur la gare.
4. Cliquez sur la carte pour ajouter un arrêt intermédiaire. Vous pouvez le déplacer, puis raccorder la seconde gare et cliquer sur **Terminer le tracé**.
5. Choisissez **Télécharger GeoJSON** pour partager la géométrie et les points de la ligne, **Prévisualiser le tracé** pour obtenir une image PNG ou **Générer le plan** pour imprimer et exporter en SVG ou PDF.

Le navigateur conserve les lignes personnalisées dans son stockage local. Pour transférer les projets avec les noms des arrêts, les correspondances, les zones tarifaires et les embranchements, choisissez **Exporter toutes les lignes** ou **Télécharger GeoJSON**, puis **Importer GeoJSON** dans le navigateur de destination. Seules les lignes d’au moins deux arrêts sont exportées. L’import GeoJSON accepte les entités `LineString` comportant au moins deux coordonnées valides, seules ou dans une `FeatureCollection`, ainsi que les anciens exports sans embranchement. Chaque sommet importé devient un arrêt.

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

Le fond local affiche les limites et les cours d’eau à partir des fichiers du site. Sur GitHub Pages, choisissez une gare puis **Prochains passages** pour consulter les horaires si le service PRIM est disponible. Les services distants passent par le [Worker Cloudflare](backend/README.md). Les visiteurs n’ont aucune clé à saisir. Le serveur local n’utilise pas les identifiants de production.

## Architecture

Le site statique est publié sur GitHub Pages. Un Worker Cloudflare séparé interroge PRIM et, si configuré, TomTom. Le navigateur charge l’interface, puis le moteur Leaflet et les données du réseau. Les couches plus volumineuses se chargent à la demande.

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

La [licence MIT](LICENSE) couvre le code original de TransitLab. Pour réutiliser la carte ou une de ses couches, consultez les [sources de données](docs/DATA_SOURCES.md) et les [mentions des composants tiers](THIRD_PARTY_NOTICES.md).

| Couche | Source et conditions |
| --- | --- |
| [Tracés ferroviaires officiels](docs/DATA_SOURCES.md#tracés-ferroviaires) | Île-de-France Mobilités, mise à jour du 21 octobre 2026 · Licence Ouverte 2.0 |
| [Densité par IRIS](docs/DATA_SOURCES.md#population-par-iris) | Source : Insee, recensement 2022 publié le 16 octobre 2025. Contours…IRIS® © Insee – IGN, édition 2024 · Licence Ouverte 2.0 |
| [Hydrographie](docs/DATA_SOURCES.md#hydrographie) | © [les contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright) · ODbL 1.0 |
| [Grand Paris Express](docs/DATA_SOURCES.md#grand-paris-express) | Tracés de la Métropole du Grand Paris, gares et calendriers attribués à la Société des grands projets. Conditions à confirmer. |
| [Fonds de plan](docs/DATA_SOURCES.md#fonds-de-plan) | Limites et cours d’eau locaux. Tuiles © TomTom sur activation du service. |

L’inventaire précise aussi les limites de provenance des stations, des communes, des lieux et des établissements. La carte embarque [Leaflet 1.9.4](THIRD_PARTY_NOTICES.md) sous licence BSD à deux clauses.

## Contribuer

[Vérifier une gare sans coder](https://github.com/nlz-adm/transitlab-idf/issues/13) · [Améliorer l’import au clavier](https://github.com/nlz-adm/transitlab-idf/issues/12) · [Aider sur les exports](https://github.com/nlz-adm/transitlab-idf/issues/14)

Consultez les [tâches ouvertes pour débuter](https://github.com/nlz-adm/transitlab-idf/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) ou [réutilisez le comparateur de gares](examples/README.md#comparer-les-noms-et-positions-des-gares) dans un projet cartographique.

Pour signaler un bug, corriger une donnée ou proposer une amélioration, [choisissez un formulaire](https://github.com/nlz-adm/transitlab-idf/issues/new/choose). Une ligne, une gare et une description de ce que vous voyez suffisent pour commencer.

Le [guide de contribution](CONTRIBUTING.md) explique où intervenir, quels contrôles exécuter et comment proposer une pull request. Pour les données, joignez si possible une référence du producteur et son millésime.

[Code de conduite](CODE_OF_CONDUCT.md) · [Signaler une vulnérabilité en privé](SECURITY.md) · [Historique des changements](CHANGELOG.md)

## Versions et feuille de route

Les [notes de v0.1.0](docs/releases/v0.1.0.md) décrivent la première version publiée. La [feuille de route](docs/ROADMAP.md) présente la consolidation `v0.2.0`, la qualité des données et l’[atelier bêta](docs/BETA_ETUDES.md).

[Versions publiées sur GitHub](https://github.com/nlz-adm/transitlab-idf/releases) · [Préparer une publication](docs/RELEASING.md)
