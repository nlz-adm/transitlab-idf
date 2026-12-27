# Domicile-travail, accès aux emplois et fréquentation

> **Bêta 10** · [Calcul des itinéraires et données dérivées](MOBILITE_BETA10.md) · [Contrôles sur les observations](VALIDATION_BETA10.md). Ces diagnostics expérimentaux restent séparés des estimations affichées ci-dessous.

> Voir le [deuxième audit scientifique](AUDIT_BETA9.md) pour les résultats par projet, les exclusions et les limites de transfert de la bêta 9.

[Ouvrir la bêta](https://nlz-adm.github.io/transitlab-idf/beta/?v=10) · [Étude de terrain](BETA_ETUDES.md) · [Références de fréquentation et de coût](ETALONNAGE.md)

Dans **Faisabilité**, analyser un projet puis ouvrir **Domicile-travail · temps simulés**. Choisir un arrêt et une direction. Chaque ligne du tableau s’ouvre pour comparer les trajets et situer les deux points sur la carte.

## Comprendre les trois résultats

- Les **actifs** habitent ou travaillent dans la commune de l’arrêt. Toutes les adresses de ce territoire et tous les modes sont inclus. Un même territoire affiche les mêmes effectifs pour chacun de ses arrêts. Le rayon de desserte ne modifie pas ces totaux.
- Le **gain de temps** concerne un trajet type entre l’emplacement de l’arrêt et une gare repère. Une gare ne représente ni le trajet moyen ni les adresses de chaque employeur. Comparer les possibilités de correspondance sans multiplier les minutes gagnées par les effectifs de la commune.
- La **fréquentation** est une simulation facultative de validations du lundi au vendredi. Elle dépend du rayon. Le calcul du métro peut tenir compte des emplois salariés proches. Le scénario de voyages des résidents reste séparé. Aucun des effectifs ci-dessus ne s’ajoute aux validations.

## Flux professionnels

Source · Insee, [Mobilités professionnelles en 2023](https://www.insee.fr/fr/statistiques/8998300), recensement publié le 25 juin 2026, [Licence Ouverte 2.0](https://www.insee.fr/fr/information/2008466). L’[extrait francilien](../assets/etudes/flux-idf.txt) reprend le CSV intégral, y compris les petites liaisons. 120 918 paires internes dans 1 285 territoires, Paris par arrondissement. Les codes suivent la géographie du 1er janvier 2026. Pour les IRIS 2022, [Pierrefitte-sur-Seine rejoint Saint-Denis](https://www.insee.fr/fr/statistiques/8643952?geo=COM-93066).

Les actifs occupés de 15 ans et plus travaillant sur place sont isolés. Les totaux entrants et sortants excluent ces actifs et incluent les relations avec l’extérieur de la région. Seules les huit premières autres destinations ou origines franciliennes sont détaillées. Arrondi au dixième dans le fichier, à la dizaine dans la vue. Les flux inférieurs à 200 sont peu précis et apparaissent sous forme de seuil. Ces effectifs ne donnent ni la fréquence de présence au travail ni la part des usagers du rail.

## Simulation des temps

Source · Île-de-France Mobilités, [horaires prévus GTFS](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm) du 23 décembre 2026, [Licence Mobilité](https://cloud.fabmob.io/s/eYWWJBdM3fQiFNm). Le [réseau de comparaison](../assets/etudes/reseau.txt) est dérivé de la [copie locale](../assets/horaires/index.json) indépendamment du renouvellement quotidien du suivi des trains. Les rattachements géographiques utilisent les [contours IRIS du projet](DATA_SOURCES.md). TransitLab est indépendant d’Île-de-France Mobilités, de la RATP et de la SNCF.

Sur 45 lignes de métro, RER, Transilien et tramway, chaque liaison directe orientée provient d’au moins une mission GTFS. Le temps de départ à arrivée est la médiane des durées des missions partant de leur origine entre 7 h et 20 h, pondérées par leurs jours de circulation du lundi au vendredi, jours fériés compris. Les quais d’une même zone sur une ligne sont regroupés. Les missions ne circulent pas forcément au même moment. La simulation ne vérifie pas les horaires de correspondance.

Le calcul cherche le temps minimal par Dijkstra dans le réseau existant puis avec le projet ajouté. Les flux entrants utilisent les liaisons inversées pour la recherche et rétablissent le sens du trajet à l’écran. Un trajet actuel reste disponible après construction. Une durée manquante laisse le gain indéterminé. Les gains sont les différences des temps arrondis à la minute.

| Hypothèse de scénario | Valeur |
| --- | --- |
| Marche | 4,5 km/h, distance à vol d’oiseau majorée de 20 % |
| Accès et sortie | 1 500 m chacun à vol d’oiseau, ou 2 000 m pour la marche seule |
| Changement de rame | 250 m maximum à vol d’oiseau, 3 min plus la marche et la nouvelle attente |
| Attente par embarquement | Métro 3 min, tramway 4 min, RER 6 min, Transilien 8 min |
| Vitesse commerciale du projet | Métro 28 km/h, tramway 18 km/h, RER 45 km/h, Transilien 50 km/h |
| Distance de projet | Distance directe majorée de 10 %, minimum 45 s par tronçon, indépendante des réglages du devis |

Un prolongement suppose la continuité avec les missions directes depuis ou vers la gare de raccordement, avec 30 s à cette gare. Le raccordement doit être identifiable sur la ligne à moins de 400 m. Une bifurcation partage le tronc initial. L’exploitation des branches, les fréquences réelles, les temps d’accès aux quais, les obstacles piétons, les bus et les perturbations sont à confirmer. Sans bus, le temps actuel peut être trop élevé et le gain surestimé.

La gare repère est celle du territoire qui offre le plus de lignes à 250 m, départagée par le nombre de liaisons directes dans les deux sens. Sans gare identifiée dans les contours, la ligne conserve son effectif seul. Les dix pôles sont une sélection de gares franciliennes permettant de tester les mêmes points sur chaque variante. Il ne s’agit pas d’un classement des emplois.

## Test de fréquentation

Le tableau décrit le calcul de la bêta 8. Les [variantes du métro](VALIDATION_METRO.md) et les [contrôles du tramway](VALIDATION_TRAM.md) précisent les changements depuis cette comparaison.

À partir des [15 références IDFM 2025 retenues sur 17](ETALONNAGE.md), le test retire chaque ligne entière avant la prévision. Il compare le modèle résidentiel à trois variantes. Dans la variante avec emplois, le nombre d’emplois salariés par commune du [Comparateur de territoires Insee](https://www.insee.fr/fr/statistiques/2521169) est réparti uniformément sur la surface des IRIS de la commune, Paris compris. Chaque emploi et chaque résident ont le même poids avant correction EGT et recouvrement. Le coefficient de projection et les intervalles sont réestimés sur cette nouvelle base. Le nombre d’emplois à l’adresse d’une gare reste inconnu.

La variante avec correspondances multiplie la base par 1 plus la part des arrêts à 250 m d’une autre ligne. La dernière cumule les deux hypothèses. Les pondérations sont exploratoires. Les deux erreurs ci-dessous sont la médiane des écarts absolus relatifs et la somme des écarts absolus rapportée au total observé, en pourcentage.

| Mode et rayon | Résidents | Avec emplois | Avec correspondances | Cumul |
| --- | ---: | ---: | ---: | ---: |
| Métro · 500 m | 33,6 / 31,1 | 26,8 / 25,8 | 26,2 / 27 | 15,8 / 13,8 |
| Métro · 800 m | 26 / 25,1 | 11,4 / 17 | 33,5 / 35 | 18,5 / 21,2 |
| Métro · 1000 m | 18,6 / 21,2 | 8,2 / 14,8 | 23,9 / 25,2 | 8,1 / 12,7 |
| Tramway · 500 m | 26,1 / 28 | 10,2 / 10,8 | 28,6 / 24,9 | 14,6 / 12,2 |
| Tramway · 800 m | 11,5 / 16,5 | 5,7 / 7 | 11 / 13 | 6,3 / 7,7 |
| Tramway · 1000 m | 10,3 / 12,2 | 4,5 / 10,3 | 6,4 / 8,6 | 8,7 / 13,5 |

Les variantes avec emplois sont disponibles dans **Modifier les hypothèses**. À 800 m, elles servent de scénario initial après activation de la simulation pour le métro et le tram. Aux deux autres rayons, le tram conserve la référence résidentielle pour limiter les changements de spécification exploratoires. Sur les sept tramways restants, la variante avec emplois améliore les erreurs internes. L’inclusion des deux sections T3 changeait ce diagnostic dans la version antérieure. Le métro avec emplois échoue à dépasser le comparateur simple sur les lignes externes. Le choix du modèle et sa mesure sur les cas internes ne sont donc pas une validation indépendante. Voir [l’audit](AUDIT_SCIENTIFIQUE.md).

## Reproduire les calculs

Depuis la racine du dépôt, enregistrer l’archive CSV de l’Insee sous flux2023.zip. Les deux préparations écrivent les fichiers JSON compressés en gzip et encodés en base64 dans assets/etudes. Les calculs de la carte se font dans le navigateur sans clé ni requête PRIM.

```sh
python tools/prepare-beta-flows.py flux2023.zip
node tools/prepare-beta-routing.mjs
node tools/check-beta-attractors.mjs
node --test tools/test-beta.mjs tools/test-beta-mobility.mjs
```

L’option `--json` du script de comparaison détaille les erreurs et les couples de potentiels d’emplois par projet et par rayon utilisés dans [le module d’étalonnage](../assets/beta-calibration.js).
