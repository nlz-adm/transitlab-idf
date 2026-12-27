# Bêta 11 · faut-il raffiner les origines et destinations du métro ?

[Protocole enregistré](PROTOCOLE_BETA11.md) · [Données et accès](SOURCES_BETA11.md) · [Reproduction](REPRODUCTION_BETA11.md) · [Résultats détaillés](validation-beta11.json)

**Décision. Conserver le routage de la bêta 10 pour étudier l’offre. Ne pas généraliser l’affectation par IRIS à la fréquentation.** La localisation dans une commune change profondément les résultats de plusieurs stations. Elle explique une partie des anomalies du calcul, sans démontrer que l’on reconstitue les itinéraires réellement choisis.

- **Couverture.** Sur les deux lignes entièrement réservées, le nombre de stations calculables passe de 1 à 7 sur 7. La seule station comparable se dégrade. Les six autres ont une erreur relative médiane de 55,3 % avec le calcul fin, sans référence communale calculable.
- **Précision.** Sur les 28 stations comparables de six lignes déjà connues, la MAE descend de 23 096 à 10 985 validations par jour. L’erreur baisse pour 13 stations seulement. Deux stations portent 88,3 % de la réduction nette de la somme des erreurs absolues.
- **Simplicité.** Sur les 27 cas communs à toutes les méthodes dans ce deuxième groupe, le simple bassin résidentiel et le calcul IRIS ont presque la même MAE (10 811 et 10 819). Leur erreur relative et leur biais diffèrent beaucoup. Aucun des deux ne permet de prévoir l’ouverture d’une ligne.
- **Coût.** Raffiner seulement dix zones multiplie par 7,7 le nombre d’évaluations de destinations et par 1,53 celui des recherches horaires. Les durées varient avec la charge. Le calcul à la demande et les indicateurs d’accessibilité de V10 restent disponibles sans changement de la carte. Aucun coefficient, scénario par défaut ou intervalle affiché n’a été modifié.

## 1. Ce qui a été testé

La [référence V10](https://github.com/nlz-adm/transitlab-idf/tree/6fc9e46291f7d85446ce46806e9ef2589917c2ab), le [plan antérieur à la mesure](https://github.com/nlz-adm/transitlab-idf/commit/491dcf67219dd7fdf71d9895b1067078fdeee35c) et le [complément exploratoire sur les motifs](https://github.com/nlz-adm/transitlab-idf/commit/8306f45e5381f1238a3e10f3706ef6aa625ad21c) séparent réglage, contrôle inédit et réexamen des erreurs. Le complément a été défini après reproduction de la référence communale, avant le dépouillement des témoins. Aucun paramètre n’a été choisi à partir des nouvelles observations. Tous ces témoins sont désormais connus.

La cible est la médiane des **validations IDFM par jour de semaine en 2025**. Pour une phase, additionner les volumes des stations les jours où toutes sont renseignées, puis prendre la médiane. Ce volume contemporain mesure des usages accumulés après de nombreuses années de service. Il n’identifie ni le trafic nouveau à l’ouverture ni le nombre de voyageurs distincts. Aucune nouvelle mise en service n’a été validée.

### Cohortes et couverture

Les deux groupes de contrôle nouveaux utilisent les critères de V10. Sur 182 entrées du référentiel des huit lignes candidates, 83 ont une zone absente ou partagée, une a une correspondance statistique ambiguë ou absente, 5 ont un code non recevable et 6 une série incomplète. Sur les 87 restantes, 17 codes déjà examinés sont retirés. Les contrôles gardent 70 stations univoques sur au moins 250 jours de semaine. Les pôles de correspondance sont donc sous-représentés.

| Groupe | Admissibles | Résidents | V8 | V9 | V10 | Départ IRIS | Arrivée IRIS | Deux bouts IRIS | Sept méthodes ensemble |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Phases déjà examinées | 8 | 8 | 8 | 8 | 6 | 6 | 6 | 7 | 6 |
| M2 et M6 déjà examinées | 27 | 26 | 26 | 26 | 4 | 20 | 19 | 21 | 4 |
| M3 bis et M7 bis | 7 | 7 | 7 | 7 | 1 | 7 | 7 | 7 | 1 |
| Autres stations inédites | 63 | 62 | 62 | 62 | 28 | 52 | 51 | 53 | 27 |
| Dont zones affinées | 26 | 26 | 26 | 26 | 8 | 26 | 26 | 26 | 8 |
| Dont hors zones affinées | 37 | 36 | 36 | 36 | 20 | 26 | 25 | 27 | 19 |

Les deux dernières lignes ventilent les 63 stations inédites des lignes 1, 3, 5, 7, 9 et 10. Les cibles sont nouvelles par station, mais ces lignes ont déjà figuré dans les études précédentes. M3 bis et M7 bis sont entièrement étrangères aux réglages et contrôles précédents du métro. Elles restent deux petites lignes parisiennes. Les destinations et le millésime de mesure sont partagés avec les autres groupes. Les erreurs d’une phase historique et d’une station isolée ne sont jamais agrégées ensemble.

Un indice d’affectation manquant ou nul pour **une seule** station entraîne un refus sur toute la phase. Une station calculable peut n’avoir qu’un flux minuscule. La couverture numérique surestime alors la couverture scientifiquement exploitable. Aucune absence n’est transformée en zéro validation.

### Les méthodes à périmètre fixe

1. **Bassin résidentiel.** Rayon de 800 m, composantes issues du maillage V8 et des pondérations de mobilité. Indice égal au potentiel résidentiel nouveau plus la moitié du potentiel partagé. Ajustement par la médiane des rapports sur les huit opérations historiques de développement.
2. **V8 et V9.** Ajout des emplois avec la même pondération de recouvrement. V9 a retenu la spécification V8 à ce rayon. Les valeurs centrales sont donc identiques. Les bornes V9 incluent aussi les choix obtenus en retirant chaque ligne du développement. Pour une station isolée, la règle de V10 applique l’analogie d’un prolongement à un arrêt. Sa forte surestimation en petite station interdit d’en tirer une conclusion sur les vraies extensions. Voir le [détail des bassins](VALIDATION_METRO.md).
3. **V10 et variantes fines.** Même jour théorique du 5 janvier 2027, départs à 7 h 30, 8 h et 8 h 30, même graphe orienté, marche directe, correspondances GTFS et fenêtre de 90 minutes. Pour chaque départ, un tiers du flux domicile-travail interzone est porté à la première montée et à la dernière descente ferroviaire du meilleur trajet, une seule fois à quai identique. Seuls les trajets qui empruntent le rail alimentent cet indice. La descente représente l’hypothèse d’une entrée au retour. Multiplier la somme des indices par **1,95362**, médiane des rapports sur les six opérations exploitables de V10. Le calcul utilise la valeur non arrondie. Ni ce facteur ni la demi-largeur de **81 995** validations ne changent entre les variantes. [Détail du moteur](MOBILITE_BETA10.md).
4. **Résolution.** Seuls les repères changent. La zone correspond ici à la commune ou, à Paris, à l’arrondissement. Un [IRIS](https://www.insee.fr/fr/metadonnees/definition/c1523) est une maille statistique de l’Insee. Le « centre » de V10 est le point d’un IRIS habité le plus proche du barycentre des points pondérés par la population de la zone. La [préparation géographique](../tools/beta10/places.py) prend le centroïde de chaque IRIS ou un point intérieur si ce centroïde sort du polygone. Pour un flux observé de la zone A à la zone B, le poids du couple de points i et j vaut `flux(A,B) × part(i|A) × part(j|B)`. Un centre unique reçoit le poids 1. Dans une zone affinée, la part d’un IRIS est sa fraction de la population résidente de la zone. La répartition conditionnelle suppose l’indépendance des deux extrémités. À l’arrivée, le poids résidentiel sert uniquement de perturbation géographique contrôlée. Les emplois ne sont pas observés à cette échelle. Les calculs parcourent les fractions à la volée, sans créer de matrice régionale exhaustive.

Les dix territoires sont Bobigny, La Courneuve, Villejuif, Boulogne-Billancourt et les 11ᵉ, 13ᵉ, 14ᵉ, 16ᵉ, 19ᵉ et 20ᵉ arrondissements de Paris. Sur 513 IRIS habités, 511 sont raccordés. Les poids de 2 449 habitants sur 1 261 547 restent au centre initial, dont 2 110 à Bobigny et 339 dans le 19ᵉ. Les autres territoires gardent leur point V10. La masse de départ reste 4 283 402 actifs interzones dans les quatre calculs. La somme des fractions sans solution passe d’environ 1 285 842 à 1 187 495. Les petites relations Insee sont fragiles, y compris lorsqu’elles suffisent à rendre un indice positif.

### Contrôle des poids par des statistiques locales

Un [contrôle descriptif complémentaire](SOURCES_BETA11.md#contrôle-des-pondérations-géographiques), effectué après l’évaluation et sans nouvelle prévision, rapproche les 522 IRIS des dix territoires du recensement 2022. Selon la zone, déplacer entre 6,3 et 8,7 % du poids résidentiel suffirait à retrouver la répartition des actifs déclarant les transports collectifs pour aller travailler. Il s’agit d’une distance entre distributions marginales. Elle ne donne ni l’erreur des flux vers une destination donnée ni l’effet sur le trafic.

Pour les destinations, les données Insee des quartiers du Grand Paris Express indiquent environ 36 emplois salariés pour 100 habitants à Villejuif – Louis Aragon, 114 à Bobigny – Pablo Picasso et 143 à Pont de Sèvres. Ces chiffres éclairent les différences entre quartiers. Les rayons publiés ne coïncident pas avec les IRIS. Ils ne permettent pas de vérifier la ventilation des emplois au sein d’une même commune. Aucun chiffre n’a été transposé de La Courneuve Six Routes à La Courneuve 8 Mai 1945.

### Mesures et décisions d’arrêt

Les erreurs sont signées **estimation moins observation**. La MAE est la moyenne des erreurs absolues. La MdAPE est la médiane des erreurs absolues divisées par les observations positives, en pourcentage. Le biais est la moyenne signée. Une station ou phase vaut une voix. Les bandes rapportées sont celles des modèles, avec une borne basse non négative. Elles ne constituent pas des intervalles de confiance. La largeur et la proportion de cibles couvertes sont données ensemble.

Le critère de poursuite demandait au moins 20 paires sur trois lignes entièrement inédites, avec amélioration simultanée de MAE et MdAPE, stabilité par ligne et absence de perte de couverture. Ce seuil est une condition nécessaire de prudence. On ne disposait que de deux lignes intactes, ce qui excluait d’avance une adoption mais permettait de tester le mécanisme. Après examen des résultats, aucun essai n’a servi à optimiser les poids.

## 2. Contrôle géographique prioritaire

| Comparaison par groupe | Paires | MAE centres → IRIS | MdAPE centres → IRIS | Biais centres → IRIS | Cas améliorés | Cas nouvellement couverts | MdAPE de ces nouveaux cas |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Phases déjà examinées | 6 | 23 784 → 9 323 | 75,2 % → 37,7 % | 6 486 → -198 | 5 | 1 | 113 % |
| M2 et M6 déjà examinées | 4 | 4 541 → 3 181 | 57,8 % → 33,8 % | -4 541 → -2 788 | 3 | 17 | 46,9 % |
| M3 bis et M7 bis | 1 | 552 → 1 366 | 45,8 % → 113,2 % | -552 → 1 366 | 0 | 6 | 55,3 % |
| Autres stations inédites | 28 | 23 096 → 10 985 | 88,9 % → 52,9 % | 16 181 → 6 350 | 13 | 25 | 57 % |
| Dont zones affinées | 8 | 47 079 → 2 192 | 90 % → 18,4 % | 38 121 → 1 152 | 6 | 18 | 38,1 % |
| Dont hors zones affinées | 20 | 13 503 → 14 502 | 87,9 % → 85,3 % | 7 405 → 8 429 | 7 | 7 | 98,8 % |

Toutes ces comparaisons portent sur les **mêmes cas de part et d’autre**. Aucune station calculable par le modèle communal n’est perdue dans la variante conjointe. Les nouvelles couvertures ne contribuent pas au gain de MAE.

### Les deux lignes entièrement réservées

| Station | Observé | Centres | Départ IRIS | Arrivée IRIS | Deux bouts IRIS | Erreur IRIS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| M7bis · Danube | 1 837 | — | 2 365 | 50 | 2 602 | 765 |
| M7bis · Pré Saint-Gervais | 1 206 | 654 | 1 673 | 1 460 | 2 572 | 1 366 |
| M7bis · Bolivar | 1 829 | — | 905 | 250 | 1 219 | -610 |
| M7bis · Buttes-Chaumont | 1 378,5 | — | 989 | 1 431 | 2 526 | 1 147 |
| M3bis · Pelleport | 998 | — | 572 | 1 003 | 1 687 | 689 |
| M7bis · Botzaris | 2 623 | — | 1 243 | 1 413 | 2 795 | 172 |
| M3bis · Saint-Fargeau | 2 049,5 | — | 3 826 | 1 471 | 5 352 | 3 302 |

Pré Saint-Gervais est la seule paire. Son erreur absolue passe de 552 à 1 366. Les six autres stations bénéficient d’une première estimation calculable, avec une erreur absolue moyenne de 1 114 et une bande large en moyenne de 84 692 validations. La couverture des six observations par la bande n’apporte presque aucune information. On ne peut pas mesurer le gain de précision sur les six absences de V10.

### Pourquoi le gain moyen peut tromper

Dans le second groupe, les dix zones affinées contiennent 26 stations. Huit étaient déjà calculables. Six des huit s’améliorent. Les 18 nouvellement couvertes y présentent une MdAPE de 38,1 %. Hors de ces zones, les 20 paires se dégradent en MAE et les sept nouvelles estimations ont une MdAPE de 98,8 %. Le repère d’une station extérieure ne change pas, mais l’autre extrémité de certains flux change.

Laumière (178 043 → 14 045 pour 12 541 observées) et Voltaire (154 952 → 19 624 pour 14 535) apportent ensemble 299 325 validations de réduction d’erreur absolue sur un gain net de 339 107. La réduction médiane appariée vaut **−69**. Les deux médianes relatives du tableau ne mesurent pas la médiane des différences appariées. Sur une station typique de cette comparaison, l’erreur absolue augmente donc légèrement. Cette décomposition d’influence est descriptive. Aucune station n’a été retirée du calcul.

| Ligne | Calculables centres → IRIS | Paires | MAE centres | MAE IRIS |
| --- | ---: | ---: | ---: | ---: |
| M1 | 5 → 8 sur 10 | 5 | 22 497 | 23 069 |
| M10 | 3 → 6 sur 10 | 3 | 9 758 | 11 029 |
| M3 | 2 → 2 sur 3 | 2 | 1 858 | 1 726 |
| M5 | 5 → 10 sur 10 | 5 | 38 646 | 6 100 |
| M7 | 9 → 15 sur 16 | 9 | 12 948 | 12 873 |
| M9 | 4 → 12 sur 14 | 4 | 47 863 | 2 334 |

## 3. Comparaison stricte des sept méthodes

### Six phases déjà examinées

| Méthode | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande | Largeur moyenne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Résidents seuls | 6 | 9 962 | 33,8 % | -9 962 | -21 479 à -218 | 4/6 | 12 764 |
| V8 · résidents et emplois | 6 | 9 711 | 34,1 % | -9 711 | -20 880 à -141 | 2/6 | 10 136 |
| V9 · sélection | 6 | 9 711 | 34,1 % | -9 711 | -20 880 à -141 | 2/6 | 10 711 |
| V10 · centres | 6 | 23 784 | 75,2 % | 6 486 | -19 324 à 90 810 | 5/6 | 103 913 |
| IRIS au départ | 6 | 18 618 | 31,9 % | 5 850 | -14 210 à 73 403 | 6/6 | 106 178 |
| IRIS à l’arrivée | 6 | 13 341 | 30 % | 490 | -16 631 à 41 496 | 6/6 | 106 136 |
| IRIS aux deux bouts | 6 | 9 323 | 37,7 % | -198 | -13 449 à 23 840 | 6/6 | 105 657 |

Pont de Sèvres explique 77,2 % de la baisse nette de MAE entre les deux résolutions. En dehors de l’intersection, la phase M3 de 1937 reste sans réponse. La phase M9 de 1937 passe de l’absence de calcul à 99 291 pour 46 605 observées. Sur les huit phases où les trois bassins sont comparables, la MAE du résidentiel seul vaut 9 613 et celle des deux versions avec emplois 10 289. Sur les six phases du tableau, leur classement s’inverse. L’ajout des emplois n’a pas d’avantage robuste.

### Vingt-sept stations inédites communes aux sept méthodes

| Méthode | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande | Largeur moyenne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Résidents seuls | 27 | 10 811 | 126,3 % | 8 479 | -12 156 à 26 942 | 8/27 | 16 905 |
| V8 · résidents et emplois | 27 | 11 879 | 185,1 % | 10 219 | -7 528 à 25 365 | 7/27 | 14 432 |
| V9 · sélection | 27 | 11 879 | 185,1 % | 10 219 | -7 528 à 25 365 | 10/27 | 18 482 |
| V10 · centres | 27 | 23 335 | 86,7 % | 16 164 | -13 616 à 165 502 | 25/27 | 101 066 |
| IRIS au départ | 27 | 16 555 | 77,4 % | 10 881 | -13 806 à 83 191 | 26/27 | 101 348 |
| IRIS à l’arrivée | 27 | 17 640 | 78,1 % | 11 727 | -13 536 à 88 301 | 26/27 | 101 760 |
| IRIS aux deux bouts | 27 | 10 819 | 46,9 % | 6 012 | -13 806 à 82 288 | 26/27 | 97 088 |

Saint-Paul est calculable dans les deux affectations, mais ne satisfait pas tous les comparateurs de bassin. Cela explique le passage de 28 à 27. Sur ces 27 stations, les deux extrémités affinées réduisent nettement le biais de l’affectation V10. L’enveloppe reste environ six fois aussi large que celle du résidentiel. À MAE presque égale, le bassin résidentiel est la référence la plus économique. Son erreur relative de 126 % empêche toutefois d’en faire une prévision opérationnelle.

### Quatre stations comparables sur les 27 contrôles déjà connus de M2 et M6

| Méthode | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande | Largeur moyenne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Résidents seuls | 4 | 16 552 | 224,8 % | 16 552 | 12 405 à 19 750 | 0/4 | 22 755 |
| V8 · résidents et emplois | 4 | 17 250 | 242,7 % | 17 250 | 14 867 à 19 695 | 0/4 | 18 249 |
| V9 · sélection | 4 | 17 250 | 242,7 % | 17 250 | 14 867 à 19 695 | 1/4 | 24 633 |
| V10 · centres | 4 | 4 541 | 57,8 % | -4 541 | -7 510 à -732 | 4/4 | 85 679 |
| IRIS au départ | 4 | 3 684 | 48,9 % | -3 671 | -7 108 à 25 | 4/4 | 86 549 |
| IRIS à l’arrivée | 4 | 3 750 | 51,4 % | -3 735 | -7 510 à 29 | 4/4 | 86 484 |
| IRIS aux deux bouts | 4 | 3 181 | 33,8 % | -2 788 | -7 108 à 787 | 4/4 | 87 432 |

Leur couverture passe de 4 à 21 stations. Il s’agit du réexamen du contrôle V10. Les résultats par station, ligne et cohorte, y compris les refus et les nouvelles couvertures, sont consultables dans le [rapport chiffré](validation-beta11.json).

## 4. Quatre anomalies connues, deux échelles de lecture

Les phases du tableau désignent des groupes de stations, sauf La Courneuve. « Pont de Sèvres » décrit par exemple les trois stations de l’extension M9 de 1934. Les nombres sont des validations par jour de semaine, arrondies à l’unité.

| Phase | Observé | Résidents | V8 et V9 | Centres | Départ IRIS | Arrivée IRIS | Deux bouts IRIS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Bobigny | 33 885 | 12 406 | 13 005 | 31 033 | 25 248 | 26 712 | 20 436 |
| Villejuif | 30 067 | 20 451 | 18 920 | 10 743 | 19 338 | 19 496 | 28 123 |
| La Courneuve | 18 599 | 6 656 | 5 668 | 22 | 4 389 | 1 968 | 6 466 |
| Pont de Sèvres | 41 757 | 26 860 | 28 744 | 132 567 | 115 160 | 83 253 | 65 597 |

Pour vérifier les compensations internes, on applique le même facteur à l’indice de chaque station. Ces décompositions sont exploratoires. Les médianes de chaque station portent sur les jours complets de la phase. La somme des médianes peut différer de la médiane de la somme.

| Station | Observé | Centres | Deux bouts IRIS | Erreur IRIS | 7–9 h | 16–19 h |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bobigny-Pantin - Raymond Queneau | 10 004 | 230 | 629 | -9 375 | 21,2 % | 25,8 % |
| Bobigny Pablo Picasso | 23 908 | 30 803 | 19 807 | -4 101 | 24,9 % | 20,1 % |
| Villejuif Paul Vaillant-Couturier | 6 772 | 5 192 | 537 | -6 235 | 27,1 % | 21,4 % |
| Villejuif - Louis Aragon | 14 857 | 5 494 | 15 312 | 455 | 25,9 % | 20,9 % |
| Villejuif - Léo Lagrange | 8 518 | 57 | 12 275 | 3 757 | 26,7 % | 23,1 % |
| La Courneuve 8 Mai 1945 | 18 599 | 22 | 6 466 | -12 133 | 22 % | 20,1 % |
| Marcel Sembat | 17 189 | 67 580 | 30 641 | 13 452 | 18,9 % | 28,7 % |
| Billancourt | 9 029 | 52 259 | 20 418 | 11 389 | 20,6 % | 33,4 % |
| Pont de Sèvres | 15 587 | 12 728 | 14 537 | -1 050 | 20,2 % | 30,1 % |

Les deux dernières colonnes donnent les parts de validations des jours ouvrés hors vacances, moyennes simples des quatre pourcentages trimestriels de 2025. Les périodes n’ont pas la même durée. Ces pourcentages ne mesurent ni un débit horaire comparable ni la proportion de trajets de travail.

- **Bobigny.** L’erreur absolue de la phase passe de 2 852 à 13 449. Le résultat communal proche du total compensait une sous-estimation à Raymond Queneau par une surestimation à Pablo Picasso. Pantin n’a pas de repère V10 raccordé et reste hors des dix zones affinées. Cette lacune est observable, son effet propre ne l’est pas dans ce test. L’indice fin laisse Raymond Queneau très en dessous des entrées observées.
- **La Courneuve.** Le centre concentre 77 % de l’indice sur une seule relation parmi deux. Le calcul fin mobilise 314 relations et la première pèse 5 %. La couverture spatiale intervient bien dans le zéro apparent du modèle. Après correction expérimentale, il manque encore environ 12 133 validations par jour. Même le bassin résidentiel simple reste légèrement plus proche de la cible.
- **Villejuif.** La phase passe de 10 743 à 28 123 pour 30 067 observées. La part des cinq premières relations tombe de 50,2 % à 18,2 %. Paul Vaillant-Couturier reste sous-estimée d’environ 6 235 et Léo Lagrange surestimée de 3 757. Un total acceptable peut donc masquer une mauvaise répartition entre stations.
- **Pont de Sèvres.** Le seul déplacement des destinations réduit davantage le niveau estimé que celui des origines. Les dernières descentes représentent environ 63 % de l’indice communal. La phase reste surestimée de 23 840 avec les deux extrémités affinées. L’essentiel du résidu se situe à Marcel Sembat et Billancourt. Le bassin V8 est plus proche du total observé que le nouveau calcul.

## 5. Hypothèses concurrentes et arrêts

Les comparaisons suivantes sont **des diagnostics sur quatre cas déjà connus**. Chaque contraste repart de sa propre référence. Les variantes ne sont pas cumulées.

| Cas | Centres | Partage d’itinéraire | Ajout scolaire aux centres | IRIS | IRIS avec flux internes | Week-end observé / semaine |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bobigny | 31 033 | 27 061 | 39 565 | 20 436 | 20 436 | 59,6 % |
| Villejuif | 10 743 | 12 396 | 15 239 | 28 123 | 31 030 | 59 % |
| La Courneuve | 22 | 153 | 22 | 6 466 | 6 466 | 74,6 % |
| Pont de Sèvres | 132 567 | 130 500 | 160 123 | 65 597 | 71 279 | 47 % |
| MAE sur quatre cas | 32 891 | 32 921 | 39 363 | 12 841 | 14 017 | Sans objet |

### Flux internes

Dans les dix zones seulement, répartir les flux domicile-travail internes entre IRIS selon les mêmes poids. Un trajet au même point vaut zéro minute de marche. Ce contraste réintroduit 197 903 actifs déclarés, dont 73 900 équivalents de flux affectés au rail sous ces hypothèses. À Paris, un déplacement entre deux arrondissements est déjà interzone dans le calcul initial. Ce test n’ajoute donc pas tous les déplacements internes à une commune au sens administratif. Les autres territoires ne changent pas. La MAE augmente de 12 841 à 14 017. Les résultats s’améliorent à Villejuif, se dégradent à Boulogne-Billancourt et restent inchangés à Bobigny et La Courneuve. **Abandonner l’ajout mécanique.** La répartition testée suppose l’indépendance des deux adresses au sein de la commune. Les données disponibles ne permettent pas de vérifier cette hypothèse.

### Concentration sur le meilleur itinéraire

À partir du centre, retirer le dernier point de descente du meilleur trajet de la liste des sorties, rechercher de nouveau la meilleure arrivée et partager le poids à parts égales si un second trajet collectif existe à cinq minutes au plus. Conserver intégralement le premier si la marche gagne ou si l’alternative manque. Cette approximation ne couvre pas deux itinéraires finissant au même arrêt. La MAE passe de 32 891 à 32 921. **Abandonner la règle de partage testée.** Son échec ne prouve pas que tous les voyageurs prennent le chemin le plus rapide.

### Correspondances et rabattement

Retirer les bus et recalculer les itinéraires. Dans un autre essai, rétablir les bus mais interdire tout changement de véhicule, y compris au même quai. Dans les deux cas, **aucune des quatre phases ne conserve un indice positif à chacun de ses arrêts**. Il manque un arrêt sur deux à Bobigny, deux sur trois à Villejuif, l’unique station de La Courneuve et un arrêt sur trois à Boulogne-Billancourt. On ne peut pas calculer une MAE sur un échantillon vide. Une partie des autres arrêts conserve même un indice élevé.

| Phase | Première montée | Dernière descente | Dont rabattement bus initial | Avec changement | Nombre de relations centres → IRIS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bobigny | 7 958,7 | 7 926,3 | 879,6 | 13 638,5 | 306 → 396 |
| Villejuif | 3 701,7 | 1 797,4 | 1 516,1 | 4 765,2 | 67 → 483 |
| La Courneuve | 8,5 | 2,5 | 8,5 | 11 | 2 → 314 |
| Pont de Sèvres | 25 364,2 | 42 492,9 | 4 287,4 | 53 960,8 | 378 → 476 |

Les quatre colonnes de volumes sont des contributions à l’indice communal avant multiplication par le facteur. Les contributions avec rabattement et celles avec changement peuvent se recouper. **Conserver les bus et les correspondances pour la desserte.** Leur rôle dans la calculabilité ne valide pas leur coefficient de demande.

### Motifs manquants et incompatibilité des unités

**Choix du mode.** Les flux Insee d’actifs occupés couvrent tous les modes. Dans cet essai, le meilleur chemin est cherché parmi la marche et les transports collectifs. La voiture et le vélo ne sont pas en concurrence dans cette attribution. La régression de part modale de V10 est un test séparé. Le facteur global peut absorber une différence de niveau moyen, mais il n’identifie aucune probabilité locale d’emprunter le métro. La [répartition des actifs par mode au lieu de résidence](SOURCES_BETA11.md#contrôle-des-pondérations-géographiques) ne fournit pas cette probabilité pour un couple origine–destination et une station précis. **Ne pas appliquer une part régionale uniforme.**

Le [complément sur les motifs](MOTIFS_BETA11.md) fait passer séparément les flux scolaires interzones dans le même moteur communal. Le tableau montre l’effet d’une addition brute avec le coefficient du travail inchangé. La MAE monte à 39 363. Le risque de double compte des étudiants qui travaillent, l’absence d’information de mode et la diversité des âges empêchent toute interprétation comme trafic supplémentaire. **Abandonner cette addition.** Les études n’épuisent pas les déplacements hors travail.

Les médianes du week-end représentent 47 à 75 % de celles de semaine. Les horaires, motifs et jours de présence diffèrent. On ne peut pas soustraire cette part aux entrées de semaine pour retrouver le travail. Le RP donne des stocks d’actifs, les horaires des possibilités de trajet et les validations des enregistrements à l’entrée. Un actif présent plusieurs jours, un changement sans revalidation ou un trajet non professionnel n’ont pas la même signification dans les trois sources. **Reporter la décomposition causale par motif et la conversion des descentes en retours.** Il manque une observation reliant trajet, motif et entrée. Voir [l’inventaire et les limites d’identification](SOURCES_BETA11.md).

## 6. Coût de calcul et maintenabilité

Mesures locales sur AMD Ryzen 5 5500U with Radeon Graphics, Windows, Node.js v24.15.0. Chaque variante d’affectation utilise son propre processus. Le chronométrage inclut les lectures, la création des graphes, les chemins piétons et l’affectation des flux. Il exclut la production initiale des archives V10, la vérification finale et l’écriture. Il s’agit du coût hors ligne et non du délai d’affichage de la carte. Les temps sont des mesures ponctuelles dépendantes de la charge, les nombres de recherches sont reproductibles.

| Variante | Recherches horaires | Évaluations de destinations | Temps écoulé | Temps processeur | Pic mémoire |
| --- | ---: | ---: | ---: | ---: | ---: |
| V10 · centres | 2 781 | 276 183 | 69,8 s | 76,3 s | 847 Mio |
| IRIS au départ | 4 248 | 703 074 | 137 s | 139,3 s | 907 Mio |
| IRIS à l’arrivée | 2 784 | 1 050 126 | 71 s | 73,2 s | 898 Mio |
| IRIS aux deux bouts | 4 248 | 2 122 278 | 139,2 s | 141,9 s | 922 Mio |

Sur cette série de référence, le calcul fin porte le temps écoulé de 69,8 à 139,2 secondes et ajoute 75 Mio au pic du processus. Le nombre d’évaluations de destinations est multiplié par 7,7 et celui de recherches horaires par 1,53. Un balayage horaire peut servir à de nombreuses destinations. Cela explique que raffiner les origines soit plus coûteux que raffiner seulement les arrivées. Aucun de ces rapports ne peut être extrapolé linéairement à toute la région.

### Stabilité des mesures informatiques

La reproduction complète a retrouvé les mêmes résultats bruts dans les neuf variantes, y compris les contributions par quai. Elle a aussi révélé un temps très variable pour le calcul communal. Une dernière mesure a donc inversé l’ordre des deux résolutions avec les mêmes entrées. Elle ne sert pas au choix des paramètres.

| Série hors ligne | Centres | IRIS | Processeur centres | Processeur IRIS | Pics mémoire centres / IRIS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Série initiale, centres puis IRIS | 69,8 s | 139,2 s | 76,3 s | 141,9 s | 847 / 922 Mio |
| Reproduction, centres puis IRIS | 607,1 s | 154,9 s | 329,9 s | 157,4 s | 583 / 882 Mio |
| Vérification, IRIS puis centres | 65,2 s | 149,8 s | 70,6 s | 153,3 s | 885 / 890 Mio |

Les trois mesures sont conservées, y compris les 607,1 secondes de la deuxième série. La cause du ralentissement n’est pas identifiée. Le rapport des durées ne donne donc pas de multiplicateur fiable. Les trois séries retrouvent les mêmes sorties, 2 781 et 4 248 recherches horaires et 276 183 et 2 122 278 évaluations de destinations respectivement. Ces compteurs donnent une comparaison plus stable du travail du moteur.

Sur l’autre tâche, le calcul des seuls bassins des huit opérations, médiane de cinq passages après échauffement, nécessite 36,8 ms avec les résidents, 61,2 ms avec les emplois et 64,9 ms avec la sélection V9 en cache. Pics des processus de 144, 146 et 147 Mio, chargement des données géographiques exclu du chronométrage des passages. Ce périmètre est différent de l’affectation régionale. Les [mesures brutes](../tools/beta11/costs.json) distinguent ces deux tâches.

| Composant | Charge de maintenance et risque | Décision |
| --- | --- | --- |
| Bassin résidentiel | Peu de paramètres, géographie et mobilité des résidents à maintenir. Sous-estime les huit prolongements. | **Conserver** comme comparateur minimal. |
| Emplois et sélection V9 | Rapprochements supplémentaires, hypothèse sur le lieu d’emploi, variantes qui retrouvent le même centre à 800 m. | **Conserver** l’existant et ses bornes. Ne pas ajouter de candidats. |
| Graphe de marche et horaires V10 | Archives GTFS datées, identifiants de quais, sommets OSM et règles de changement. Tests de conservation possibles indépendamment des validations. | **Conserver** pour comparer l’offre et les emplois accessibles. |
| Géographie fine | Exige des raccordements entrants et sortants et une vraie répartition des destinations. Forte sensibilité aux grands pôles. | **Approfondir** seulement si des destinations ou chemins observés deviennent disponibles. Pas de généralisation. |
| Correspondance activité–validations | Motifs, retours, jours de présence et titres non identifiables dans les marges disponibles. | **Reporter** la production de prévisions nouvelles. |

**Correction démontrée pendant l’essai.** Le premier essai « arrivées seules » ne produisait pas les chemins de sortie des IRIS. Il a été écarté avant comparaison. Le script construit désormais les deux listes pour chaque point retenu et vérifie leur présence et le nombre de destinations évaluées. Deux exécutions corrigées ont donné les mêmes volumes et expositions. Aucune valeur cible n’a servi à cette correction.

## 7. Orientation scientifique

1. **Dissocier l’accessibilité et la fréquentation.** Mesurer les destinations atteignables sous hypothèses explicites demeure utile. Maintenir les temps de trajet et les cartes de desserte sans les transformer en demande automatique.
2. **Contrôler les adresses d’activité avant de raffiner ailleurs.** À Boulogne-Billancourt notamment, vérifier la répartition des établissements par rapport aux concentrations résidentielles. Un point Sirene constitue une localisation d’activité, sans certifier un effectif présent. Exiger une référence extérieure pour les effectifs par quartier avant un nouvel essai. À défaut, arrêter cette piste.
3. **Réserver d’autres observations avant tout nouveau réglage.** Pour une prévision de prolongement, rechercher des observations avant et après ouverture et un périmètre constant. Pour départager les choix de chemin, rechercher des trajets observés. De nouveaux agrégats des mêmes stations ne suffiraient pas à constituer une nouvelle réserve spatiale.

Le contrôle de la part modale de V10 reste inchangé. À géographie commune, la régression utilisant la durée de référence donne une MAE de 8,33 points sur 560 paires, contre 8,48 avec la durée V10 et les bus. [Le changement V8–V9 de routage](https://github.com/nlz-adm/transitlab-idf/commit/006c091774c1fb2a8a099c7c0d9eaf4055555abc) actualise l’import du module d’étude. Il ne crée pas une troisième prévision modale indépendante. Les [essais suburbains](VALIDATION_BETA10.md) et les [contrôles tramway](VALIDATION_TRAM.md) n’offrent pas de série homogène de trois modèles de projet à réévaluer avec la méthode métro. Aucune conclusion sur ces modes, le carbone ou la rentabilité n’est déduite des résultats de station.

Cette bêta est un audit reproductible, avec des scripts isolés et des tests intégrés à la CI. Elle ne modifie aucun fichier d’interface ni de carte.
