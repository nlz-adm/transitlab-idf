# TransitLab Île-de-France · v0.1.0

**Édition autonome** · Explorez le réseau ferré francilien et dessinez une ligne sur votre ordinateur.

## Ouvrir la carte

1. [Téléchargez le ZIP de la version](https://github.com/nlz-adm/transitlab-idf/archive/refs/tags/v0.1.0.zip).
2. Extrayez **tout** le dossier. Sous Windows, faites un clic droit sur le ZIP et choisissez **Extraire tout**.
3. Double-cliquez sur **index.html**. Utilisez un navigateur récent avec JavaScript activé.

Les scripts, styles et données sont inclus. La carte fonctionne sans clé API et sans connexion. Les liens vers les sources et GitHub nécessitent Internet.

## Essayer en deux minutes

- Dans **Réseau**, choisissez **Métro 1**. Le plan se centre sur la ligne. **Tout afficher** rétablit le réseau.
- Recherchez **Châtelet** et sélectionnez la desserte du métro 1. Cliquez sur **Ajouter à ma ligne**.
- Dans **Ma ligne**, choisissez **Tracer la ligne**. Recherchez **Bastille**, sélectionnez la desserte souhaitée, puis cliquez sur **Terminer**. Vous pouvez aussi cliquer directement sur la carte.
- Renommez les arrêts, changez leur ordre ou leur couleur de ligne. **Cadrer** montre le projet entier.
- Téléchargez le **GeoJSON** pour le rouvrir ou le **plan SVG** pour partager un schéma sans fond de carte.

Pour partir d’un exemple fictif, choisissez **Ma ligne → Importer** et ouvrez [Tram des jardins](examples/tram-des-jardins.geojson). L’import remplace le projet courant après confirmation s’il contient des arrêts.

## Ce que contient cette édition

La carte présente 1 676 tronçons classés sous 56 libellés, 1 287 fiches de gare par ligne, des repères communaux et des cours d’eau. Les arrêts desservis par plusieurs lignes peuvent avoir plusieurs fiches ou positions. Les tracés et les gares proviennent de deux mises à jour distinctes. Les lignes superposées peuvent se masquer. Les repères géographiques sont approximatifs. Cette carte ne renseigne ni sur les horaires ni sur les perturbations.

Cette édition conserve **une ligne simple à la fois**. La distance additionne les segments directs entre les points. Une sauvegarde locale est tentée dans ce navigateur pour cette édition. Elle peut disparaître si vous déplacez le dossier ou changez de navigateur. **Exportez votre projet avant de fermer ou de remplacer la ligne.** Les sauvegardes du site public restent séparées.

Le format accepté est une entité GeoJSON `LineString` ou une `FeatureCollection` contenant uniquement cette entité. De 2 à 200 points, fichier de 1 Mo maximum. Coordonnées en longitude puis latitude, de 0° à 5° E et de 47° à 51° N. Chaque sommet devient un arrêt. Les champs repris sont `name`, `mode`, `color` et `stopNames`. Conservez l’original si votre projet comporte d’autres champs, des correspondances détaillées, des zones tarifaires ou des branches. Aucun import automatique depuis le site.

## Réutiliser et vérifier

- [Données, versions, crédits et licences](docs/DATA_SOURCES.md)
- [Licence MIT du code original](LICENSE) et [notice de Leaflet](THIRD_PARTY_NOTICES.md)
- [Historique de cette édition](CHANGELOG.md)
- [Signaler un problème](https://github.com/nlz-adm/transitlab-idf/issues/new/choose) en précisant « édition autonome v0.1.0 » et le navigateur utilisé.

Pour les développeurs, `node tools/check.cjs` vérifie les fichiers, les données et le format du projet avec Node.js 22 ou plus récent. La carte elle-même ne demande aucune installation.

TransitLab est un projet indépendant. Aucun producteur de données ne cautionne cette édition.
