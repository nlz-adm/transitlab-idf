# Feuille de route de TransitLab Île-de-France

[Carte publique](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html) · [Historique](../CHANGELOG.md) · [Préparer une version](RELEASING.md) · [Contribuer](../CONTRIBUTING.md)

État au 25 décembre 2026. **`v0.1.0` est publiée** et le suivi réseau 2D / rames 3D ainsi que l’[atelier bêta](BETA_ETUDES.md) sont intégrés à `main`. Les chantiers en cours portent sur la consolidation (`v0.2.0`), la qualité des données et le rapprochement entre `map-app.js` et `beta-map.js`.

## v0.1.0 · Première version de référence

**Publiée le 23 décembre 2026** · [Tag `v0.1.0`](https://github.com/nlz-adm/transitlab-idf/releases/tag/v0.1.0) · [Notes de version](releases/v0.1.0.md)

| Travail | État |
| --- | --- |
| [Documentation et participation · nº 10](https://github.com/nlz-adm/transitlab-idf/pull/10) | Intégré. README, sources, licences, guides et modèles d’issues en place. |
| [Sécurité et CI · nº 11](https://github.com/nlz-adm/transitlab-idf/pull/11) | Intégré. Validations en lecture seule et publication des tracés isolée sur `main`. |
| Worker Cloudflare · nº 15 | Intégré. Clés TomTom et PRIM protégées côté serveur avec limitation de débit. |
| Suivi réseau 2D et rames 3D · nº 16 à 22 | Intégré sur `main`. Horaires IDFM actualisés quotidiennement et ajustements PRIM. |

## v0.2.0 · Conserver, échanger et consolider

**En cours.** Cas de référence : une ligne de tramway avec trois arrêts, une correspondance et un embranchement depuis l’arrêt du milieu.

| Travail | État |
| --- | --- |
| Sauvegarde GeoJSON avec embranchements (`assets/custom-geojson.js`) | En cours d’intégration : les deux exports GeoJSON préservent `stopNames`, `connections`, `tariffZones`, `extension` (bêta) et `branches` avec relecture rétrocompatible et tests (`tools/test-custom-geojson.mjs`). |
| Accessibilité clavier de « Importer GeoJSON » ([#12](https://github.com/nlz-adm/transitlab-idf/issues/12)) | En cours d’intégration : bouton natif avec focus visible en thèmes clair et sombre sur la carte principale et la bêta. |
| Isolation de `/beta/` et tests CI | En cours d’intégration : `/beta/` exclu du service worker racine (`sw.js`) et tests bêta/GeoJSON ajoutés à [ci.yml](../.github/workflows/ci.yml). |
| Factorisation `map-app.js` ↔ `beta-map.js` | À planifier pour éliminer la duplication entre la carte principale et l’atelier bêta. |

**Critère de sortie** — Dans un profil vierge, le cas de référence retrouve le même parcours et le même embranchement après export et réimport. Une ancienne ligne simple reste lisible et un fichier invalide laisse les projets existants intacts.

## Qualité des données et droits · En continu

- **Gares.** Examiner les 30 points qui restent à rapprocher après [comparaison à précision égale](DATA_SOURCES.md#réseau-embarqué-et-arrêts), en commençant par [Arcueil-Cachan](https://github.com/nlz-adm/transitlab-idf/issues/13). Distinguer renommage, déplacement et changement de desserte. Associer une source datée à chaque correction.
- **Population.** Comparer les codes des 5 264 IRIS embarqués à ceux de la publication régionale de 5 265 objets. Documenter les écarts de millésime et les éventuelles zones sans population.
- **Droits de réutilisation.** Retrouver les fichiers d’origine des gares et des établissements (`educationPlaces`), les conditions des tracés Grand Paris Express (`licenseInfo` vide côté MGP/SGP), de la copie de secours des tracés en service, de `populationDensity` et de la requête Overpass d’hydrographie. Mettre à jour [l’inventaire](DATA_SOURCES.md) et les [mentions tierces](../THIRD_PARTY_NOTICES.md).
- **Étalonnage bêta.** Élucider la rupture apparente de la série `A01191` du T1 ([ETALONNAGE.md](ETALONNAGE.md)), homogénéiser les années de prix des barèmes de travaux et enrichir l’échantillon de projets de référence.

Ces écarts sont des points à examiner. Aucun déplacement de station ni ajout de polygone ne se déduit du seul décompte.

## Atelier bêta (`/beta/`) · Intégré en version indépendante

Les pré-études de prolongement ([BETA_ETUDES.md](BETA_ETUDES.md)), l’étalonnage sur les validations 2025 ([ETALONNAGE.md](ETALONNAGE.md)) et les flux domicile-travail / gains de temps ([MOBILITES.md](MOBILITES.md)) sont disponibles séparément de la carte principale ([PR #23](https://github.com/nlz-adm/transitlab-idf/pull/23) à [#26](https://github.com/nlz-adm/transitlab-idf/pull/26)).

## Carte 3D et suivi des rames · Améliorations continues

Le suivi réseau 2D et les rames 3D articulées sont désormais actifs sur `main`. Restent à suivre :

| Chantier | Critère |
| --- | --- |
| Fluidité | Comparer les mêmes déplacements sur ordinateur et mobile, notamment autour des grandes gares. |
| Matériel roulant | Vérifier le sens de parcours, les embranchements et le choix des modèles représentatifs par ligne. |
| Couverture PRIM | Suivre la fraîcheur des annonces, les quotas et les fins de parcours par mode. |

## Participer

Les [premières contributions](../CONTRIBUTING.md#faire-une-première-contribution) portent sur le nom d’une gare ([#13](https://github.com/nlz-adm/transitlab-idf/issues/13)) et les tests d’export/import. Les [exemples](../examples/README.md) permettent d’essayer la carte sans données personnelles et de comparer un réseau à un export IDFM.

Lors de chaque publication, déplacer les travaux livrés dans l’[historique](../CHANGELOG.md), puis réexaminer les priorités à partir des problèmes reproduits et des retours des utilisateurs.
