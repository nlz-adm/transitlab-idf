# Bêta 10 · le bus améliore la desserte simulée, la précision reste à démontrer

[Reproduire les calculs et lire les sources](MOBILITE_BETA10.md) · [Résultats complets en JSON](validation-mobilite.json) · [Protocole](PROTOCOLE_BETA10.md) · [Audit précédent](AUDIT_BETA9.md)

**Décision.** Conserver le réseau piéton, les horaires et les variantes de service pour le diagnostic. Ne pas remplacer les prévisions de la carte. Sur les **560 mêmes relations** tenues à l’écart du réglage, l’erreur moyenne absolue sur la part des transports collectifs passe de **8,33 à 8,48 points**. Sur les cinq prolongements historiques de métro, l’erreur médiane relative passe de **37,07 à 64,27 %**. Le nouveau moteur décrit des itinéraires plus détaillés, mais les erreurs sur la demande ne diminuent pas de façon robuste.

## Quel test répond à quelle question ?

| Question | Référence | Ce que le résultat permet de dire |
| --- | --- | --- |
| Les produits sont-ils cohérents ? | Conservation, unicité, ordre des temps, empreintes, tests sur graphes construits | Vérification du calcul. Aucune mesure du comportement des voyageurs. |
| Les accès et itinéraires sont-ils plausibles ? | OSM, horaires et minima GTFS | Distances, temps sous hypothèses et sensibilités. Zéro trajet chronométré indépendant. |
| La durée aide-t-elle à décrire la part des transports collectifs ? | Insee MOBPRO 2023, deux départements d’origine réservés | Généralisation géographique sur les relations couvertes. Le millésime horaire est postérieur à la cible. |
| L’affectation des actifs explique-t-elle les validations ? | IDFM 2025, lignes de contrôle déjà étudiées et deux autres lignes de métro | Comparaison rétrospective de volumes de gare. Zéro nouvelle ouverture validée. |

Le [test de routage](../tools/beta10/test.mjs) génère 600 petits réseaux fictifs reproductibles (graine 1731), avec six courses de quatre arrêts. Pour chacun, il énumère sans tri chronologique tous les embarquements et descentes admissibles, d’abord sans bus puis avec bus. Il vérifie trois destinations par cas, marche directe et absence de solution comprises. Sur **3 600 comparaisons**, aucune différence de durée minimale avec le moteur. Ce résultat porte uniquement sur l’algorithme et les cas construits.

Le [protocole initial](https://github.com/nlz-adm/transitlab-idf/commit/0160f5128b14e0c9df295c678fb08fce0ee738c3) fixe les territoires et variantes. Le [choix et les coefficients](https://github.com/nlz-adm/transitlab-idf/commit/2f0bf4e6934f2ffe98e08c6eb7a212f36c4e901c) ont été enregistrés sur le développement avant l’évaluation des origines 77 et 93. Le [complément métro](https://github.com/nlz-adm/transitlab-idf/commit/983ffece66149724e298409dc9064df29a7da0c5) vient après les essais suburbains et précède le dépouillement des stations de contrôle M2 et M6. Ces témoins sont désormais connus. Une nouvelle sélection exigera d’autres témoins.

Les tableaux emploient l’erreur signée **calcul − observation**. La MAE est la moyenne des valeurs absolues, le biais la moyenne signée, la MdAPE la médiane de 100 × erreur absolue / observation lorsque celle-ci est positive. Les extrêmes sont le minimum et le maximum signés. Chaque paire, gare ou opération a le même poids au sein d’un tableau. Les bandes expérimentales ajoutent et retranchent le 90ᵉ centile empirique des erreurs absolues obtenues en retirant successivement un département ou une ligne du développement (rang supérieur). Bornes à zéro et, pour les parts, à 100 %. La référence métro conserve son enveloppe V9 d’origine. La couverture est vérifiée sur les témoins avec la largeur réelle après troncature. **Aucune garantie probabiliste.**

## 1. Couverture et qualité des données

### Domicile-travail et accès

[Insee, flux 2023](https://www.insee.fr/fr/statistiques/8998300) · [MOBPRO 2023](https://www.insee.fr/fr/statistiques/9004795) · [Réseau et hypothèses](MOBILITE_BETA10.md)

Le traitement conserve **120 918 relations internes positives**, y compris les déplacements dans une même zone. Les 5 653 560 actifs internes et les 432 271 entrants expliquent 6 085 831 actifs au lieu de travail. L’écart d’arrondi avant affichage est inférieur à 0,003 actif. Les 107 278 sortants sont comptés séparément. Ces flux déclarés ne sont ni des déplacements journaliers ni une matrice de montées.

Le graphe comporte 3 659 464 sommets et 8 108 470 arcs orientés. Sur 1 285 repères, 999 sont raccordés et 927 disposent d’un accès et d’une sortie. Les 286 raccordements manquants se répartissent entre 278 sommets trop éloignés et 8 raccordements coupant l’eau. Les distances en dehors du périmètre, la géométrie des voies et le point retenu dans chaque commune influencent ces refus.

Le tableau classe les relations par **résidence**. Une relation V10 est complète si les trois départs ont une solution, marche directe incluse. « Commun » exige la référence V9 et les deux variantes V10. La dernière colonne pondère la couverture commune par les actifs des seules relations admissibles.

| Dép. | Repères reliés | Relations ≥ 200 | V9 | V10 sans bus | V10 avec bus | Commun | Actifs représentés |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 75 | 19/20 | 664 | 642 | 507 | 524 | 507 | 76,1 % |
| 77 | 356/507 | 240 | 80 | 53 | 147 | 52 | 20,3 % |
| 78 | 215/259 | 396 | 251 | 178 | 352 | 175 | 44,6 % |
| 91 | 145/194 | 283 | 195 | 105 | 211 | 103 | 37,6 % |
| 92 | 34/36 | 780 | 722 | 633 | 683 | 633 | 83,9 % |
| 93 | 38/39 | 718 | 660 | 512 | 608 | 508 | 70,5 % |
| 94 | 43/47 | 631 | 588 | 478 | 522 | 476 | 71,4 % |
| 95 | 149/183 | 323 | 270 | 209 | 286 | 209 | 65,6 % |
| **IDF** | 999/1 285 | 4 035 | 3 408 | 2 675 | 3 333 | 2 663 | 69,2 % |

L’ajout du bus à V10 rend **658** relations complètes supplémentaires et réduit la durée médiane de **845** relations déjà couvertes sans bus. Comparée à V9, la variante avec bus couvre **454** nouvelles relations mais en perd **529**. L’écart de méthode combine les raccordements piétons, les horaires, le seuil de durée et l’offre. Il ne décrit pas une évolution réelle du service. L’échantillon commun privilégie les secteurs denses.

### Offre, trajets et correspondances

L’extrait [GTFS IDFM](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm) donne 31 716 points d’arrêt indexés, 25 182 courses de bus et 5 035 autres courses dans la fenêtre. Le traitement conserve 506 333 segments, écarte 12 courses incohérentes et 26 736 correspondances hors fenêtre. Il retient 166 313 règles orientées. Sur 32 944 points d’entrée ou de surface, 32 773 sont reliés. Un point ferroviaire manque de cheminement. Les 31 716 points sans règle de changement sur place emploient l’hypothèse commune de deux minutes.

Sur les **9 999** départs des 3 333 relations complètes avec bus, 99 trajets retenus se font à pied uniquement, 4 435 utilisent le bus, dont 1 656 avant le premier segment ferroviaire. On dénombre 6 995 trajets avec changement. Ces catégories se recoupent. Entre départ le plus rapide et le plus lent d’une même relation, l’amplitude médiane vaut 2 min et le 90ᵉ centile 8 min 10 s. Cela mesure la sensibilité à l’heure de départ sur trois horaires.

[Contrôle des cheminements](../tools/beta10/check-walk.mjs) sur les paires orientées bus-bus à 250 m à vol d’oiseau au maximum. Sur les candidats, 280 n’ont pas deux raccordements et 2 028 n’ont pas de chemin dans la limite. 97 964 sont comparables. Sur les 76 260 distantes d’au moins 50 m, le détour réseau / distance directe vaut 1,36 en médiane et 1,99 au 90ᵉ centile. La distance directe approximative emploie 111 320 m par degré de latitude et 73 200 m par degré de longitude dans ce seul contrôle.

| Comparaison au minimum GTFS, en secondes | n | MAE | MdAPE | Biais | Extrêmes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Approximation ferroviaire V9 appliquée au bus, 180 + 1,2 × distance / 1,25 | 97 964 | 15,8 | 3,36 % | −12,0 | −789 à 58 |
| Marche réseau seule à 1,25 m/s | 97 964 | 165,9 | 52,37 % | −158,1 | −391 à 835 |

Le minimum publié peut inclure une marge d’échange. Il entre lui-même dans le moteur. Cette comparaison ne mesure donc **aucune erreur de marche observée**. Elle ne sert ni à estimer une vitesse ni à prouver la supériorité de l’approximation. En correspondance le moteur garde le minimum publié, sans ajouter la marche réseau une seconde fois.

### Emplois et déplacement du point d’origine

Parmi les 5 264 IRIS, 5 208 sont habités et 4 797 raccordés, représentant 11 693 939 habitants sur 12 378 841 (94,5 %). Dans le scénario, les repères de 10 789 665 habitants sont à dix minutes ou moins d’un arrêt de bus et ceux de 4 639 420 habitants à dix minutes ou moins d’un arrêt hors bus. Un même habitant peut figurer dans les deux décomptes. La mesure des emplois à 8 h représente 11 421 600 habitants. Les repères de destination avec un accès en sortie représentent 5 534 668 actifs au lieu de travail, sur 6 085 831.

En comparant les médianes de trois départs, **649 des 927** origines calculées atteignent davantage d’emplois en 45 minutes avec le bus. Le gain médian est de 1 888 actifs pour les 927. L’importance du choix d’un seul point par commune a été testée séparément à 8 h, avec les mêmes destinations et l’offre complète. Pour chaque zone intégralement mesurée et comprenant au moins deux IRIS habités, comparer l’accessibilité au repère de zone à la moyenne des accessibilités des IRIS pondérée par leur population.

| Département | IRIS habités | Habitants raccordés | Origines avec gain bus à 45 min / calculées | Zones entièrement mesurées pour le test spatial | Écart spatial absolu médian |
| --- | ---: | ---: | ---: | ---: | ---: |
| 75 | 945 | 99,1 % | 12/18 | 8 | 184 085 |
| 77 | 758 | 84,4 % | 160/315 | 25 | 1 807 |
| 78 | 683 | 91,1 % | 161/206 | 34 | 12 313 |
| 91 | 505 | 90,4 % | 100/136 | 24 | 25 763 |
| 92 | 616 | 98,5 % | 33/34 | 19 | 106 491 |
| 93 | 613 | 96,4 % | 38/38 | 15 | 90 546 |
| 94 | 529 | 97,6 % | 41/42 | 22 | 28 682 |
| 95 | 559 | 95 % | 104/138 | 29 | 16 379 |
| **IDF** | 5 208 | 94,5 % | 649/927 | 176 | 23 132 |

Sur 176 zones entièrement couvertes, l’écart médian est de **23 132** actifs et l’écart moyen de **74 659**. Deux géographies simulées sont comparées. Il manque des adresses de travail et des temps porte à porte mesurés pour identifier l’erreur réelle. Les différences sont trop fortes pour appliquer sans réserve un repère communal à une station.

## 2. Part modale sur des origines réservées

### Échantillon et estimateur

La cible est la part déclarant les transports collectifs (`TRANS = 6`), toutes modalités au dénominateur, pondérée par `IPONDI`. L’origine est `COMMUNE`, remplacée par `ARM` pour Paris, et la destination `DCLT`. Au moins 200 actifs dans chaque fichier et 30 enregistrements bruts, hors même zone. La tolérance de rapprochement est le plus grand de 0,1 actif et 0,1 % du flux. Les 4 035 relations franchissent ce contrôle. Les deux fichiers reposent sur le même recensement. Leur accord vérifie la jointure, jamais la prédiction.

- Développement sur **2 103 des 3 077** relations des départements 75, 78, 91, 92, 94 et 95. Retrait successif de chaque département de résidence. Choix selon la moyenne des six MAE départementales. Les paramètres et la standardisation n’utilisent que les autres départements à chaque tour.
- Contrôle sur **560 des 958** relations de 45 origines de Seine-et-Marne et de Seine-Saint-Denis. Aucune origine commune avec le réglage. Certaines destinations et infrastructures sont communes. Un départ manquant exclut la relation pour toutes les variantes. Aucune imputation de temps.
- [Régression logistique fractionnelle](../tools/beta10/models.mjs). Minimiser la moyenne des pertes `−y log(p) − (1−y) log(1−p)` avec `p = 1/(1+exp(−Xβ))`, plus `0,01 × somme(β²) / 2` hors constante, `y` en fraction. Une voix par relation. Les variables de base sont `log(1+x)` de la distance projetée en km et des deux densités résidentielles par km². La durée éventuelle est transformée de même en minutes. L’ultime variante ajoute le nombre moyen de changements et la fraction des trois départs avec bus avant le rail. Les [coefficients, centrages, dispersions et bandes](../tools/beta10/selection.json) sont figés.
- La bêta 9 n’affichait pas de part modale prédite. « Durée V9 » désigne la même régression avec le temps de son moteur aux mêmes points, marche directe en concurrence. V10 utilise la médiane des trois durées. Aucune part observée ne participe au routage.

| Modèle | MAE moyenne des départements en développement | MAE sur 2 103 paires de développement hors département | Demi-largeur avant troncature |
| --- | ---: | ---: | ---: |
| Moyenne | 20,09 | 17,13 | 31,68 |
| Géographie | 10,56 | 9,66 | 19,99 |
| Géographie + durée V9 | 10,14 | 9,14 | 18,9 |
| V10 sans bus | 10,04 | 9,06 | 18,67 |
| **V10 avec bus** | 9,95 | 9,05 | 18,74 |
| V10 avec bus et changements | 9,97 | 9,08 | 18,75 |

La variante **avec bus** gagne sur le seul critère de choix préétabli. L’évaluation suivante n’intervient pas dans la sélection.

### Contrôle hors développement

Unités en points de pourcentage, sauf MdAPE et taux de couverture. Tous les dénominateurs de la MdAPE sont positifs.

| Variante | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande | Largeur moyenne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Moyenne | 560 | 16,81 | 22,74 % | -1,21 | -35,51 à 47,9 | 512/560 (91,4 %) | 63,36 |
| Géographie | 560 | 9,11 | 12,09 % | -0,51 | -41,25 à 38,87 | 515/560 (92 %) | 39,88 |
| Géographie + durée V9 | 560 | 8,33 | 10,81 % | -0,81 | -36,53 à 36,69 | 524/560 (93,6 %) | 37,74 |
| V10 sans bus | 560 | 8,48 | 11,22 % | -1,29 | -34,27 à 36,15 | 523/560 (93,4 %) | 37,27 |
| **V10 avec bus** | 560 | 8,48 | 11,3 % | -0,45 | -35,67 à 36,27 | 517/560 (92,3 %) | 37,39 |
| V10 avec bus et changements | 560 | 8,47 | 11,29 % | -0,42 | -35,61 à 36,39 | 517/560 (92,3 %) | 37,42 |

| Variante | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande | Largeur moyenne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 77 · durée V9 | 52 | 9,16 | 12,68 % | -2,21 | -23,86 à 36,69 | 46/52 (88,5 %) | 37,36 |
| 77 · V10 avec bus | 52 | 9,33 | 14,3 % | -1,94 | -25,29 à 36,27 | 47/52 (90,4 %) | 36,89 |
| 93 · durée V9 | 508 | 8,25 | 10,68 % | -0,67 | -36,53 à 33,42 | 478/508 (94,1 %) | 37,77 |
| 93 · V10 avec bus | 508 | 8,39 | 11,04 % | -0,3 | -35,67 à 32,86 | 470/508 (92,5 %) | 37,44 |

Le modèle retenu réduit l’erreur absolue sur 270 paires sur 560. La différence moyenne appariée de MAE, V10 moins V9, est de **+0,148 point**. Un [rééchantillonnage](../tools/beta10/validate.mjs) de 2 000 tirages avec remise des origines, séparément par département et en conservant toutes leurs destinations, donne des centiles à 2,5 et 97,5 % de **−0,092 à +0,433 point**. Graine 20270105. Ce résultat inclut zéro et ne mesure ni les erreurs de l’enquête, ni la dépendance entre destinations, ni le décalage temporel. Les origines de Seine-et-Marne ne fournissent que 52 relations sur 240, celles de Seine-Saint-Denis 508 sur 718. La couverture globale masque ce déséquilibre.

| Cinq plus grands écarts du modèle retenu | Part déclarée | Modèle | Erreur en points |
| --- | ---: | ---: | ---: |
| Roissy-en-Brie → Créteil | 17,51 % | 53,78 % | 36,27 |
| L’Île-Saint-Denis → Saint-Denis | 71,44 % | 35,76 % | -35,67 |
| Drancy → Gennevilliers | 22,86 % | 55,72 % | 32,86 |
| Le Blanc-Mesnil → Aubervilliers | 28,7 % | 59,87 % | 31,16 |
| Le Blanc-Mesnil → Nanterre | 48,35 % | 75,67 % | 27,32 |

Les parts déclarées moyennes des 560 relations sont 61,62 % transports collectifs, 28,67 % voiture, 4,50 % vélo, 2,55 % marche, 2,38 % deux-roues motorisés et 0,27 % sans déplacement. Moyenne de relations, sans pondération par leur taille. Le moteur met en concurrence marche et services collectifs, y compris les bus. Il manque les temps et coûts automobiles, le stationnement, le vélo et les parcs relais. Aucune part de report modal individuel ne peut être déduite des écarts.

## 3. Affectation aux gares

[Source IDFM 2025 et périmètre](ETALONNAGE.md) · [Calcul suburbain](../tools/beta10/stations.mjs) · [Calcul métro](../tools/beta10/metro.mjs) · [Affectation des actifs](MOBILITE_BETA10.md)

La cible est la médiane des validations des jours de semaine de 2025, en validations par jour, selon le périmètre de la gare ou de l’opération. Pour chaque famille et chaque variante, multiplier l’indice d’une gare par la médiane des rapports **validations / indice** du développement. Pour un prolongement, sommer les indices de ses stations avant ce calcul. Toute gare sans indice strictement positif empêche de chiffrer l’opération. Une valeur manquante ne devient jamais une fréquentation nulle. L’enveloppe V10 est calculée en retirant successivement chaque ligne du développement.

### RER D et Transilien J et N

Les [gares monolignes de la bêta 9](VALIDATION_SUBURBAIN.md) sont des contrôles connus. Les références résidentielles prennent 800 m pour le RER et 1 500 m pour le Transilien. Leur ajustement complet mobilise respectivement 99 et 82 gares de développement. Sur l’ensemble des témoins, leur MAE vaut 2 440 pour les 44 gares du D et 1 443 pour les 54 gares de J et N. Les observations admissibles changent d’une variante à l’autre. **Comparer chaque ligne V10 à la ligne V9 juste au-dessus.** Les paramètres V9 ne sont pas réestimés sur le sous-ensemble des témoins.

| Indice | Développement RER | Facteur RER | Témoins D | Développement Transilien | Facteur Transilien | Témoins J et N |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| hors bus | 64 | 0,72035 | 15/44 | 49 | 0,4894 | 37/54 |
| sans changement | 63 | 3,97461 | 14/44 | 45 | 2,67255 | 37/54 |
| avec bus autorisés | 93 | 0,81294 | 33/44 | 70 | 0,77673 | 52/54 |

La variante « hors bus » recalcule les trajets sans bus. « Sans changement » conserve seulement les trajets sans changement empruntant le rail parmi les meilleurs trajets de l’offre complète. « Avec bus autorisés » garde aussi les correspondances et le rabattement. Ces indices ne mesurent pas la part causale de chaque mode.

#### RER D

| Variante | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande | Largeur moyenne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| V9 appariée · hors bus | 15 | 3 031 | 47,74 % | -1 735 | -9 446 à 3 264 | 15/15 (100 %) | 16 778 |
| D · hors bus | 15 | 3 194 | 49,75 % | -2 895 | -12 095 à 1 409 | 14/15 (93,3 %) | 14 624 |
| V9 appariée · sans changement | 14 | 3 015 | 43,15 % | -2 092 | -9 446 à 2 703 | 14/14 (100 %) | 16 864 |
| D · sans changement | 14 | 4 386 | 54,01 % | -4 376 | -13 555 à 71 | 12/14 (85,7 %) | 12 934 |
| V9 appariée · avec bus autorisés | 33 | 2 841 | 50,46 % | -1 020 | -9 446 à 5 569 | 33/33 (100 %) | 16 078 |
| D · avec bus autorisés | 33 | 2 159 | 61,24 % | -1 292 | -9 948 à 6 647 | 33/33 (100 %) | 14 968 |

#### Transilien J et N

| Variante | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande | Largeur moyenne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| V9 appariée · hors bus | 37 | 1 013 | 50,93 % | -285 | -5 103 à 5 498 | 31/37 (83,8 %) | 3 401 |
| J et N · hors bus | 37 | 766 | 34,44 % | 332 | -1 908 à 9 059 | 36/37 (97,3 %) | 7 365 |
| V9 appariée · sans changement | 37 | 1 013 | 50,93 % | -285 | -5 103 à 5 498 | 31/37 (83,8 %) | 3 401 |
| J et N · sans changement | 37 | 1 333 | 64,44 % | 230 | -5 005 à 4 568 | 37/37 (100 %) | 8 906 |
| V9 appariée · avec bus autorisés | 52 | 1 477 | 55,09 % | -540 | -16 863 à 5 498 | 39/52 (75 %) | 3 479 |
| J et N · avec bus autorisés | 52 | 1 304 | 73,88 % | 389 | -7 169 à 4 523 | 51/52 (98,1 %) | 7 338 |

L’ouverture aux bus dans le moteur accroît le nombre de gares avec un indice positif. Sur ces gares, l’erreur absolue moyenne diminue par rapport à V9, mais l’erreur relative médiane **augmente dans les deux réseaux**. Pour J et N, la largeur moyenne de l’enveloppe fait plus que doubler. Les 11 gares du D et les 2 gares de J et N restées sans résultat, les erreurs par gare et les statistiques de développement figurent dans [le rapport](validation-mobilite.json) sous `suburban`. Le meilleur chiffre sur le seul sous-ensemble « hors bus » de J et N ne légitime pas une sélection après examen des témoins.

### Métro

La référence est le [modèle à 800 m de la bêta 9](VALIDATION_METRO.md). La correspondance avec le GTFS requiert le couple ligne et zone parente. Le rapprochement avec les stations de la carte exige la même ligne et une seule candidate à 150 m au plus. Parmi les huit opérations de développement, M11 et M12a manquent d’un indice positif sur tout leur périmètre. Il reste six opérations réparties sur cinq lignes. Facteur de conversion exploratoire 1,95362. Le 90ᵉ centile des erreurs absolues sur six opérations est simplement leur maximum, soit environ 81 995 validations. Cela explique la largeur des bandes.

| Variante | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande | Largeur moyenne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| V9 · M5, M7, M10 | 5 | 9 051 | 37,07 % | -9 051 | -20 880 à -141 | 2/5 (40 %) | 8 735 |
| V10 · M5, M7, M10 | 5 | 10 379 | 64,27 % | -10 379 | -19 324 à -2 599 | 5/5 (100 %) | 91 897 |
| V9 · M3, M9 | 1 | 13 013 | 31,16 % | -13 013 | -13 013 à -13 013 | 0/1 (0 %) | 20 591 |
| V10 · M3, M9 | 1 | 90 810 | 217,47 % | 90 810 | 90 810 à 90 810 | 0/1 (0 %) | 163 990 |
| V9 · M2, M6 | 4 | 17 250 | 242,65 % | 17 250 | 14 867 à 19 695 | 1/4 (25 %) | 24 633 |
| V10 · M2, M6 | 4 | 4 541 | 57,82 % | -4 541 | -7 510 à -732 | 4/4 (100 %) | 85 679 |

| Opération ou station | Médiane IDFM | Indice simulé | V9 | V10 | Erreur V10 |
| --- | ---: | ---: | ---: | ---: | ---: |
| M5 · Bobigny 1985 | 33 885 | 15 884,92 | 13 005 | 31 033 | -2 852 |
| M7 · Le Kremlin-Bicêtre 1982 | 8 930 | 3 240,47 | 8 774 | 6 331 | -2 599 |
| M7 · Villejuif 1985 | 30 067 | 5 499,02 | 18 920 | 10 743 | -19 324 |
| M7 · La Courneuve 1987 | 18 599 | 11,03 | 5 668 | 22 | -18 577 |
| M10 · Pont de Saint-Cloud 1981 | 9 927 | 708,76 | 9 786 | 1 385 | -8 542 |
| M9 · Pont de Sèvres 1934 | 41 757 | 67 857,1 | 28 744 | 132 567 | 90 810 |
| METRO 2 · Monceau | 4 993 | 2 181,12 | 22 788 | 4 261 | -732 |
| METRO 6 · Saint-Jacques | 6 745 | 693,32 | 21 612 | 1 354 | -5 391 |
| METRO 2 · Anvers | 13 726 | 3 181,81 | 30 370 | 6 216 | -7 510 |
| METRO 6 · Bel-Air | 7 435 | 1 487,08 | 27 130 | 2 905 | -4 530 |

Sur les cinq prolongements réutilisés, le rapprochement de Bobigny ne compense pas les erreurs de Villejuif et de La Courneuve. L’indice de cette dernière est presque nul malgré 18 599 validations. Un point par zone, la concentration des flux sur un seul itinéraire, l’absence des trajets internes et des motifs autres que le travail peuvent contribuer à ces écarts. Ce test n’en isole pas les causes. Sur les trois autres prolongements connus, M3-1937 et M9-1937 restent sans résultat. Le seul cas calculable, M9-1934, est surestimé de 217 %.

**Nouveau contrôle sur deux lignes écartées du réglage.** Parmi les stations M2 et M6, 22 sont écartées pour zone partagée ou absente, 2 pour correspondance statistique ambiguë ou absente, 1 pour code non recevable et 1 pour série incomplète. Les 27 stations admissibles ont une zone univoque et au moins 250 jours de semaine documentés. Quatre seulement permettent la comparaison. La référence V9 leur impose l’analogie fragile avec un prolongement à un arrêt. La baisse apparente de MAE sur **4/27** ne valide ni une création de ligne ni la fréquentation d’une ouverture. Les autres stations sont nommées sous `metro.newStations.refused`. Le tramway participe aux itinéraires. Aucun nouveau contrôle indépendant de trafic tramway n’est revendiqué ici.

## 4. Exemple reproductible de concurrence entre lignes

Trajet du repère d’Aubervilliers à celui de Saint-Denis. Suppressions **fictives** des courses des bus 249 puis 249 et 150. Seule l’offre varie. Les points, la marche, le calendrier, les règles de changement et la limite de 90 minutes sont identiques. [Fichiers et commandes des scénarios](MOBILITE_BETA10.md#expérimenter-sans-modifier-la-carte).

| Départ | Offre de référence | Sans 249 | Sans 249 et 150 | Temps perdu dans le dernier scénario |
| --- | ---: | ---: | ---: | ---: |
| 7 h 30 | 40 min 58 | 40 min 58 | 40 min 58 | 0 |
| 8 h | 41 min 26 | 41 min 26 | 48 min 18 | 6 min 52 |
| 8 h 30 | 41 min 26 | 41 min 26 | 53 min 18 | 11 min 52 |

La suppression d’une seule ligne peut ne rien changer à la meilleure arrivée si une alternative subsiste. Ces trois simulations ne renseignent ni la capacité restante des lignes ni la réaction des voyageurs.

## 5. Conditions pour aller plus loin

1. Mesurer des durées piétonnes et de correspondance sur des itinéraires indépendants, en conservant les échecs. Vérifier les accès, l’effet des coupures urbaines et l’hypothèse des 120 s.
2. Tester une offre correspondant à l’année de l’enquête avec des destinations d’emploi plus fines. Surveiller en priorité les exclusions en grande couronne. Introduire des temps et coûts concurrents seulement avec des données comparables.
3. Réserver de nouvelles lignes ou périodes avant tout changement de choix d’itinéraire ou de modèle. Mesurer ensemble la couverture, les erreurs, les largeurs et la stabilité spatiale. Exiger des ouvertures avec un avant et un après observés pour conclure sur une demande nouvelle.

Le rapport ne permet pas de publier des gains de fréquentation, de temps réalisés, de CO₂ évité ou de rentabilité supplémentaires. Les ordres de grandeur issus d’une simulation de service sont à utiliser pour comparer des hypothèses explicites.
