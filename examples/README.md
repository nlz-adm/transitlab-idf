# Deux façons d’essayer TransitLab

[Ouvrir la carte](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html) · [Guide de contribution](../CONTRIBUTING.md) · [Données et crédits](../docs/DATA_SOURCES.md)

## Essayer un tramway fictif à Paris

**Le Tram des jardins** relie Les Glycines, Square des Lucioles et Jardin des Brumes. Les noms et les coordonnées ont été inventés pour cet exercice autour de la place d’Italie. Ce tracé ne correspond à aucun projet de transport annoncé.

1. Ouvrez [tram-des-jardins.geojson](tram-des-jardins.geojson) sur GitHub puis choisissez **Download raw file** dans la barre du fichier. Gardez l’extension `.geojson`.
2. Dans la [carte](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html), cherchez **Place d'Italie** et cliquez sur **Chercher**. Fermez la bulle. Ce zoom permet de voir le tracé après l’import. Sur mobile, ouvrez **Lignes et tracé** pour accéder aux commandes.
3. Dans **Créer une ligne**, choisissez **Importer GeoJSON** puis le fichier téléchargé. Vérifiez le nom du tramway et la mention **3 arrêts · 2 tronçons** dans la liste des arrêts. Si le tracé reste invisible, zoomez autour de la place.
4. Cliquez sur **Générer le plan**. Les trois arrêts doivent apparaître dans le même ordre. En atelier, fermez le plan, renommez l’arrêt central dans la liste et quittez le champ. Générez à nouveau le plan pour vérifier que le nom a changé.

### Transférer ou réutiliser le tracé

Pour refaire cet exercice sans mélanger les lignes avec vos projets, utilisez un profil de navigateur distinct. Chaque import ajoute une ligne. Pour retirer l’exemple, vérifiez que **Tram des jardins** est sélectionné avant d’utiliser **Supprimer la ligne**.

| Objectif | Marche à suivre |
| --- | --- |
| Réimporter les trois noms d’arrêts | Choisir **Exporter toutes les lignes** dans le profil de test, puis **Importer GeoJSON** dans un autre profil. Ce fichier peut contenir plusieurs projets. Vérifier son contenu avant de le partager. |
| Lire une ligne dans un autre outil cartographique | Choisir **Télécharger GeoJSON** pour obtenir le tracé et les arrêts sous forme de points séparés. En le réimportant dans TransitLab, les noms de ces points sont remplacés par des noms génériques. |
| Créer son propre exemple | Ouvrir une copie du fichier dans un éditeur de texte. Pour chaque arrêt, ajouter une paire `[longitude, latitude]` au tracé et un nom au même rang dans `stopNames`. Conserver au moins deux arrêts. |

**Gardez le projet d’origine si vous créez une branche.** Les deux commandes omettent les embranchements. Vous pouvez [décrire ce que vous attendiez de l’export dans le ticket nº 14](https://github.com/nlz-adm/transitlab-idf/issues/14).

Le tracé fictif et le script de ce répertoire sont des exemples originaux fournis avec la [licence du projet](../LICENSE). Les données géographiques externes conservent leurs [conditions propres](../docs/DATA_SOURCES.md).

## Comparer les noms et positions des gares

Pour commencer sans code, [vérifiez le nom d’Arcueil-Cachan sur le RER B](https://github.com/nlz-adm/transitlab-idf/issues/13). Le commentaire peut tenir en trois lignes avec le nom exact, le lien vers la source et sa date.

### Reproduire la comparaison avec Node.js

Téléchargez l’[export GeoJSON par ligne d’Île-de-France Mobilités](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/emplacement-des-gares-idf/exports/geojson). Placez-le sous le nom `gares.geojson` dans le dossier parent du dépôt. Depuis la racine du dépôt, lancez la commande suivante.

```sh
node examples/compare-stations.cjs ../gares.geojson
```

Le [script](compare-stations.cjs) lit les fichiers locaux en JSON ou gzip, sans installation de paquets. Vous pouvez indiquer une autre copie de `network-data.json` en second argument. Il affiche un rapport JSON sans modifier les fichiers.

- `checked` compte les points de TransitLab hors projets. Une gare desservie par deux lignes peut y figurer deux fois.
- `matched` compte les points retrouvés dans l’export, à ligne et nom identiques et après arrondi des deux jeux à six décimales.
- `unmatched` détaille les points à examiner. La recherche part de TransitLab et ne recense donc pas les gares présentes uniquement dans le fichier IDFM.

Lors de la [comparaison du 23 décembre 2026](../docs/DATA_SOURCES.md#réseau-embarqué-et-arrêts), 1 162 des 1 192 points concordaient. Une édition plus récente peut donner un autre résultat. Vérifiez la date, la graphie, le nom de ligne et la position avant de proposer une modification.

### Utiliser le comparateur dans un autre projet

Copiez `compare-stations.cjs` avec la [notice MIT](../LICENSE). Dans un programme Node.js en CommonJS, fournissez les deux objets JSON déjà lus. Aucun accès à la carte ni au réseau n’est nécessaire.

```js
const { compareStations } = require('./compare-stations.cjs');
const report = compareStations(network, reference);
console.table(report.unmatched.filter(stop => stop.line === 'RER B'));
```

`network.stations` doit contenir des points GeoJSON avec les propriétés `line` et `name`, et éventuellement `planned`. L’objet `reference` est une collection de points dont les propriétés sont `res_com` et `nom_gares`. Un jeu vide ou un point mal formé provoque une erreur explicite.

Vous avez testé un exemple en classe, dans une association ou dans un autre logiciel ? [Décrivez votre usage](https://github.com/nlz-adm/transitlab-idf/issues/new?title=Retour%20d%27usage%20%E2%80%94%20) en précisant ce que vous avez essayé, ce qui a fonctionné et la première difficulté rencontrée. Un lien public est facultatif. Évitez les fichiers privés et les trajets personnels.
