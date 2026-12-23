# Historique de TransitLab Île-de-France

Sélection de changements intégrés à [`main`](https://github.com/nlz-adm/transitlab-idf/commits/main/), classés par date décroissante en UTC. Les dates correspondent aux commits ou aux fusions. Au 23 décembre 2026, le dépôt ne comptait encore aucune [publication dans GitHub Releases](https://github.com/nlz-adm/transitlab-idf/releases).

## En préparation

### v0.1.0 · Première version de référence

[Notes proposées](docs/releases/v0.1.0.md) · [Feuille de route](docs/ROADMAP.md) · [Procédure de publication](docs/RELEASING.md)

Le périmètre proposé couvre la carte du réseau, l’éditeur de lignes et les exports. Les embranchements restent dans le stockage local et ne sont pas inclus dans les GeoJSON. Les travaux 3D et le suivi estimé des rames restent en expérimentation.

### Propositions en revue

- [Documentation et participation · PR nº 10](https://github.com/nlz-adm/transitlab-idf/pull/10) — nouvelle présentation illustrée, inventaire des sources, mentions tierces, guides de contribution, de sécurité et de conduite, formulaires GitHub et modèle de pull request.
- [Sécurité et CI · PR nº 11](https://github.com/nlz-adm/transitlab-idf/pull/11) — contrôles des contributions en lecture seule et publication séparée des tracés IDFM.

## Décembre 2026

- **21 décembre** — [Mise à jour des géométries ferroviaires](https://github.com/nlz-adm/transitlab-idf/commit/3c23736c789e1dbfb5a5b489bbed85fb8039e38e) à partir de la publication d’Île-de-France Mobilités. La [fiche des tracés](docs/DATA_SOURCES.md#tracés-ferroviaires) distingue la date du fichier dans le dépôt de celle des données du producteur.

## Novembre 2026

- **2, 16 et 23 novembre** — actualisations des tracés officiels par le workflow de données. Voir les changements des [2 novembre](https://github.com/nlz-adm/transitlab-idf/commit/dbbee840c97245022ff62901f852e09ae0fa2f6e), [16 novembre](https://github.com/nlz-adm/transitlab-idf/commit/fe6e524587dbd294ad9279b918f8b1eb2cfb0db2) et [23 novembre](https://github.com/nlz-adm/transitlab-idf/commit/a559f76d2d5f7e18cb2420817206328730ad7031).

## Octobre 2026

- **29 octobre** — [Fond de plan onyourmap et option TomTom, embranchements et aperçu enrichi du tracé](https://github.com/nlz-adm/transitlab-idf/pull/9).
- **27 octobre** — [Centrage des pastilles de correspondance sur les stations](https://github.com/nlz-adm/transitlab-idf/pull/8) et [restauration du cache du service worker](https://github.com/nlz-adm/transitlab-idf/commit/6c28e8dd7df86dfa8674ac5b0b75ac19fa9d8b76).
- **26 octobre** — [Intégration des tracés ferroviaires officiels et de leur actualisation automatique](https://github.com/nlz-adm/transitlab-idf/commit/f1d1994ba9954a76facac4e75b02b5f1f82b77e9). Amélioration du positionnement des correspondances et [ajout des modes RER, tramway et Transilien dans l’éditeur](https://github.com/nlz-adm/transitlab-idf/commit/8d8d9546fe05f7fbb0e5eb0024721b23e5a15952).
- **25 octobre** — [Densité de population par IRIS au zoom rapproché](https://github.com/nlz-adm/transitlab-idf/commit/8fab60a7e82026722caf17e575e51343d2233c46), [noms des quartiers et hydrographie](https://github.com/nlz-adm/transitlab-idf/commit/730ae181e4f0688cc537a277a0e214195511298d).
- **18 octobre** — [Ajustement de l’export PDF à l’aperçu du plan](https://github.com/nlz-adm/transitlab-idf/commit/1fcd59afcf585539c6f5ba6ae3d475bd348775c1) et [correction des correspondances sur les plans](https://github.com/nlz-adm/transitlab-idf/commit/3d2a4ac290523d8d6e6c10aa8d6cc7c81f1d99ba). Ajout du [manifeste web, des métadonnées de partage et de la licence du code](https://github.com/nlz-adm/transitlab-idf/pull/1).
- **17 octobre** — [Première publication du site](https://github.com/nlz-adm/transitlab-idf/commit/9b2f2180bb89e9ec46f94a0e0d21e4f72c95af31), puis [chargement modulaire de la carte](https://github.com/nlz-adm/transitlab-idf/commit/960ab2a4fbdac0f63717bd57210641032ece2f0b) et [ajout du cache local et de l’indexation en arrière-plan](https://github.com/nlz-adm/transitlab-idf/commit/b98bfb2f79ad9069d0bbb97978fbb3e0daced67a).
