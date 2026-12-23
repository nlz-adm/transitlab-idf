# Mentions des composants tiers

[Accueil](README.md) · [Sources, licences et crédits des données](docs/DATA_SOURCES.md)

Cet inventaire du 23 décembre 2026 accompagne la [version de référence](https://github.com/nlz-adm/transitlab-idf/tree/3c23736c789e1dbfb5a5b489bbed85fb8039e38e) et sa documentation. La [licence MIT de TransitLab](LICENSE) couvre le code original. Les notices ci-dessous identifient les bibliothèques livrées avec le site, les services externes et les outils utilisés pendant le développement.

## Leaflet 1.9.4 · BSD-2-Clause

La carte charge [leaflet.js](assets/leaflet.js) et [leaflet.css](assets/leaflet.css) depuis le dépôt. La version est indiquée dans le JavaScript. La [licence publiée avec la version 1.9.4](https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE) est reproduite ci-dessous. Conservez cette notice lors de la redistribution des fichiers.

```text
BSD 2-Clause License

Copyright (c) 2010-2023, Volodymyr Agafonkin
Copyright (c) 2010-2011, CloudMade
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Visuels, fonds et données

| Élément | Crédits et conditions |
| --- | --- |
| [Pictogrammes](assets/lines/), [variantes allégées](assets/lines-fast/) et [miniatures](assets/lines-mini/) | Les fichiers PNG représentent des lignes et modes de transport. Les fichiers d’origine, les ayants droit et l’autorisation de redimensionner et redistribuer ces images restent à documenter. [ILICO](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/idfm-signaletique) est un service officiel d’Île-de-France Mobilités soumis à la Licence Mobilité. Aucun élément du dépôt ne prouve que les PNG proviennent de ce service. |
| Fonds de la carte et aperçus | Crédits affichés par l’application selon le service utilisé, « © onyourmap © TomTom 2026 » ou « © TomTom ». Consulter les [conditions du service direct](https://docs.tomtom.com/legal/terms-and-conditions) et vérifier les droits applicables à la reproduction des tuiles dans les exports. |
| [Image IGN](assets/ign-idf-fast.webp) | Crédit historique « © IGN ». La licence du produit cartographique utilisé reste à identifier. |
| [Capture du README](docs/images/transitlab-idf.jpg) | Capture de la carte publique de TransitLab en décembre 2026. Conserver les crédits visibles des couches et des fournisseurs. La présence d’un symbole ou d’un fond dans la capture ne vaut pas autorisation de le réutiliser séparément. |
| [Hydrographie](assets/hydrography.geojson.gz) | © [les contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Accès à la couche dérivée et mentions de diffusion](docs/DATA_SOURCES.md#hydrographie). |
| Réseau et territoire | Crédits à adapter à la sélection affichée. Consulter [les producteurs, dates et licences par couche](docs/DATA_SOURCES.md) pour Île-de-France Mobilités, Insee, IGN, Métropole du Grand Paris et Société des grands projets. |

## Outils utilisés hors du site

Les outils suivants sont téléchargés ou exécutés par les workflows de [validation](.github/workflows/validate-iris-density.yml) et de [rafraîchissement](.github/workflows/refresh-official-rail-traces.yml). Le dépôt ne livre pas ces outils au navigateur des visiteurs.

| Composant | Usage | Licence et titulaire |
| --- | --- | --- |
| [Playwright](https://github.com/microsoft/playwright) | Pilotage des contrôles dans Chromium. La version de référence l’installe sans numéro fixe. La [PR nº 11](https://github.com/nlz-adm/transitlab-idf/pull/11) verrouille Playwright [1.66.1](https://github.com/microsoft/playwright/blob/v1.66.1/LICENSE). | [Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE) · Copyright (c) Microsoft Corporation. Le [NOTICE amont](https://github.com/microsoft/playwright/blob/main/NOTICE) signale du code issu de Puppeteer sous Apache-2.0. |
| Chromium | Navigateur installé par Playwright pour les contrôles de rendu. | [Licence principale BSD à trois clauses](https://chromium.googlesource.com/chromium/src/+/main/LICENSE) · Copyright 2015 The Chromium Authors. Des composants ont leurs propres mentions, consultables dans `chrome://credits`. |
| `actions/checkout@v4` | Récupération du dépôt | [MIT](https://github.com/actions/checkout/blob/v4/LICENSE) · © 2018 GitHub, Inc. and contributors |
| `actions/setup-python@v5` | Installation de Python | [MIT](https://github.com/actions/setup-python/blob/v5/LICENSE) · © 2018 GitHub, Inc. and contributors |
| `actions/setup-node@v4` | Installation de Node.js | [MIT](https://github.com/actions/setup-node/blob/v4/LICENSE) · © 2018 GitHub, Inc. and contributors |
| `actions/upload-artifact@v4` | Conservation des captures de validation | [MIT](https://github.com/actions/upload-artifact/blob/v4/LICENSE) · © 2018 GitHub, Inc. and contributors |

Les scripts utilisent aussi les environnements fournis par la machine de développement ou par GitHub Actions. [Node.js 22](https://github.com/nodejs/node/blob/v22.x/LICENSE) est sous licence MIT (Copyright Node.js contributors) avec des notices propres à ses dépendances. [Python 3](https://docs.python.org/3/license.html) relève notamment de la licence de la Python Software Foundation. Les workflows téléchargent les données avec [curl](https://curl.se/docs/copyright.html), © Daniel Stenberg et les contributeurs du projet.

La [proposition de sécurisation de la CI](https://github.com/nlz-adm/transitlab-idf/pull/11) remplace les références majeures du tableau par les commits des versions [checkout v7.0.1](https://github.com/actions/checkout/blob/3d3c42e5aac5ba805825da76410c181273ba90b1/LICENSE), [setup-python v7.1.0](https://github.com/actions/setup-python/blob/6d4fd22b20465ccc0f7354476588e8df7c9ca0e0/LICENSE), [setup-node v7.2.0](https://github.com/actions/setup-node/blob/8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce/LICENSE), [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/blob/cf430e030ddbb5b0abf93d22962f4752f3646cd9/LICENSE). Elle introduit [download-artifact v8.0.2](https://github.com/actions/download-artifact/blob/9000827ccba6bdab643e8b6fd33ac0654aef8333/LICENSE) pour récupérer le fichier ferroviaire validé. Ces cinq actions sont sous licence MIT, © 2018 GitHub, Inc. and contributors.

Les liens vers les branches amont et les versions majeures peuvent évoluer. Pour redistribuer un outil, reprendre les licences et mentions de la version effectivement installée, y compris celles de ses dépendances.
