# Historique de TransitLab Île-de-France

Sélection de changements intégrés à [`main`](https://github.com/nlz-adm/transitlab-idf/commits/main/), classés par date décroissante en UTC. Les dates correspondent aux commits ou aux fusions. La première version publiée est [`v0.1.0`](https://github.com/nlz-adm/transitlab-idf/releases/tag/v0.1.0) (23 décembre 2026).

## En préparation

### v0.2.0 · Sauvegarde complète et consolidation

- **Sauvegarde GeoJSON des embranchements** — module partagé `assets/custom-geojson.js` utilisé par la carte principale et la bêta pour préserver les branches, noms d’arrêts, correspondances et zones tarifaires dans les deux exports GeoJSON (`Exporter toutes les lignes` et `Télécharger GeoJSON`), tout en restant compatible avec les anciens fichiers `LineString`.
- **Accessibilité clavier** — remplacement du libellé lié à l’input caché par un bouton natif `Importer GeoJSON` avec indicateur `:focus-visible` en thèmes clair et sombre ([#12](https://github.com/nlz-adm/transitlab-idf/issues/12)).
- **Isolation et CI** — exclusion de `/beta/` du service worker racine (`sw.js`) et ajout des tests `test-custom-geojson.mjs`, `test-beta.mjs` et `test-beta-mobility.mjs` dans le workflow [CI](.github/workflows/ci.yml).
- **Références de coûts de contexte** — ajout au registre du schéma de principe du prolongement du T10 à Clamart (tramway souterrain, approuvé en juillet 2026) et du prix de section courante aérienne de la ligne 18 (contre-expertise de 2020), convertis en euros de décembre 2025, hors réglage des barèmes, avec contrôle dans `test-beta-audit9.mjs`.
- **Témoins d’exploitation** — documentation des charges enrichie des bilans M14 Olympiades, M8, T5 et T7 et des prévisions M11, M14 Saint-Ouen, T9, T13 et T12, sans changement des tarifs ; aucun bilan transposable au RER lourd, devis toujours requis.
- **Registre matériel roulant et dépôts** — nouveau document `docs/MATERIEL_ROULANT_DEPOTS.md` : prix par rame, par voiture et par place pour métro, tramway, tram-train et RER/Transilien, et références de sites de maintenance, avec règles d’usage sur les bases HT/TTC, les études et les périmètres mutualisés.
- **Arbitrage partiel visible** — quand une variante reste à examiner, les variantes compatibles sont désormais comparées entre elles, avec les pièces manquantes nommées pour chacune et l’avertissement que ce classement ne vaut pas choix final.
- **Échecs de couches signalés** — le worker nomme désormais les couches facultatives indisponibles pendant l’étude, relief, hydrographie, argiles, carrières, gypse, bâti, flux, réseau et mobilité, et le rapport les liste en tête des points à vérifier au lieu d’un résultat appauvri en silence.

## Décembre 2026

- **25 décembre** — [Flux domicile-travail, accès aux pôles d’emploi et gains de temps dans la bêta](https://github.com/nlz-adm/transitlab-idf/pull/26).
- **24 décembre** — Atelier de lignes indépendant sous `/beta/` ([PR #23](https://github.com/nlz-adm/transitlab-idf/pull/23)), comparaison coûts/voyages/relief ([PR #24](https://github.com/nlz-adm/transitlab-idf/pull/24)), étalonnage sur projets franciliens et validations 2025 ([PR #25](https://github.com/nlz-adm/transitlab-idf/pull/25)). Suivi réseau 2D, rames 3D articulées, horaires IDFM quotidiens et couverture PRIM ([PR #16](https://github.com/nlz-adm/transitlab-idf/pull/16), [#17](https://github.com/nlz-adm/transitlab-idf/pull/17), [#18](https://github.com/nlz-adm/transitlab-idf/pull/18), [#19](https://github.com/nlz-adm/transitlab-idf/pull/19), [#20](https://github.com/nlz-adm/transitlab-idf/pull/20), [#21](https://github.com/nlz-adm/transitlab-idf/pull/21), [#22](https://github.com/nlz-adm/transitlab-idf/pull/22)).
- **23 décembre** — Publication de [`v0.1.0`](https://github.com/nlz-adm/transitlab-idf/releases/tag/v0.1.0) ([notes](docs/releases/v0.1.0.md)), protection des clés TomTom et PRIM via Worker Cloudflare ([PR #15](https://github.com/nlz-adm/transitlab-idf/pull/15)), [guide de contribution, documentation et exemples](https://github.com/nlz-adm/transitlab-idf/pull/10), [contrôles en lecture seule et publication séparée des tracés IDFM](https://github.com/nlz-adm/transitlab-idf/pull/11). Le [rafraîchissement automatique](https://github.com/nlz-adm/transitlab-idf/commit/0bb6ababfe6e577e5f8959cf368ec5260228bb29) a modifié l’ordre des segments sans changer les géométries ni les attributs.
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
