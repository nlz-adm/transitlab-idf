# Audit scientifique de la faisabilité · bêta 8

> Archive de la bêta 8. Les formules historiques et les comparaisons V7–V8 sont conservées pour la reproduction. Voir le [deuxième audit et les nouvelles méthodes](AUDIT_BETA9.md).

[Ouvrir la bêta actuelle](https://nlz-adm.github.io/transitlab-idf/beta/?v=9) · [Audit de départ](AUDIT_REFERENCE.md) · [Résultats numériques par cas](audit-beta.json) · [Calcul hors ligne](../tools/audit-beta.mjs)

**Portée.** Cette pré-étude permet de comparer des hypothèses et de localiser des besoins d’investigation. Elle ne démontre ni la faisabilité technique, ni la fréquentation future, ni la rentabilité d’une infrastructure. Les résultats pour le tram sont meilleurs à 800 m sur les lignes retenues. Sur de véritables lignes de métro extérieures au réglage, la demande reste sous-estimée. Aucun intervalle de confiance ou de prédiction à 95 % n’est revendiqué.

## 1. Ce qui peut être affirmé

| Statut | Contenu et règle de lecture |
| --- | --- |
| Observé ou publié | Comptages de validations, coûts et enquêtes rétrospectives. Les dépenses annoncées, prévisions d’enquête publique et horaires théoriques restent identifiés séparément. |
| Estimé | Recensement et flux Insee, comptage surfacique des populations, indices d’exposition, conversions monétaires et agrégations. Les emplois sont localisés à la commune. |
| Simulé | Temps entre gares repères, barèmes, captation, validation par analogie et bilan sous hypothèses. Activer explicitement les analogies dans **Modifier les hypothèses**. |
| Extrapolé ou non identifié | Une station nouvelle au milieu d’un pôle, une autre exploitation, une autre époque ou un ouvrage exceptionnel ne sont pas assimilables à la médiane des références. L’interface ne publie aucun pronostic de constructibilité, de mode recommandé ou de rentabilité complète. |

**Règles de refus.** Pas de trafic par analogie pour une création de métro, un prolongement de tram, une branche, le réseau lourd, un rayon non étudié, moins de 95 % de cellules renseignées, un arrêt non localisé, un potentiel inconnu ou nul, ou une taille différente des références (1–6 arrêts métro, 13–24 tram). Les 95 % sont un filtre de complétude, sans signification probabiliste. Un lieu exceptionnel peut passer ces contrôles. Les valeurs sont alors intransposables sans étude propre. Une analogie n’alimente jamais le bilan. Une simulation EGT optionnelle est disponible indépendamment du mode, sous condition de couverture. Pas de calcul de VAN sans saisies suffisantes, même si des temps sont disponibles pour des salariés.

## 2. Protocole et fréquentation

[Référence immuable](https://github.com/nlz-adm/transitlab-idf/tree/7d3861f21fdce8bd9934ad82e9480564042cf516), puis corrections de la grille, des points de gare et des conditions de support. Le sens du dessin et l’emplacement du raccordement ne doivent pas déplacer les mailles. On projette x = longitude × 111 320 × cos(48,85°), y = latitude × 111 320, en mètres approchés. Grille de 75 m à origine fixe. Chaque cellule de l’union est comptée une fois. Le coût des tronçons colinéaires dupliqués est refusé. [Formules de population et d’EGT](BETA_ETUDES.md), [coefficients et tarifs](ETALONNAGE.md), [flux et durée](MOBILITES.md).

**Métriques.** Pour une observation positive y et une simulation p, e = p − y. Le biais est la moyenne des e, la MAE celle des |e|, la RMSE la racine de la moyenne des e². MAPE et MdAPE sont la moyenne et la médiane de 100 × |e| / y, WAPE = 100 × somme |e| / somme y. Les opérations ont le même poids dans la MAE. Les observations en journées entières restent des mesures imparfaites de la validation. Une entrée ne représente ni un usager unique ni un trajet supplémentaire. Les cas refusés ne valent jamais zéro. Le fichier JSON conserve les écarts signés, absolus et relatifs, et les prédictions des deux versions.

### Comparaison à périmètre commun

Retirer toute la ligne testée avant de calculer la médiane des rapports entre validations et potentiel. Le terme de recouvrement par défaut vaut 0,5. Les calculs internes utilisent les validations IDFM du lundi au vendredi de 2025. En métro, huit prolongements correspondent à six lignes. Le T3a et le T3b sont retirés de la version 8 car Montempoivre, Porte de Versailles et Épinettes – Pouchet n’ont pas de rattachement dans le fond IRIS simplifié. Ils ne sont pas remplacés par des zéros. Cette exclusion réduit la représentation de Paris et peut modifier le résultat du choix de modèle. Les neuf cas initiaux figurent dans `internal.beforeAll`.

| Contrôle à 800 m | N | MAE/j | Biais/j | MdAPE % | WAPE % |
| --- | ---: | ---: | ---: | ---: | ---: |
| Métro 2025 · avant | 8 | 3 043,57 | 854,32 | 9,96 | 16,74 |
| Métro 2025 · après | 8 | 3 088,68 | 776,94 | 11,36 | 16,99 |
| Tram 2025 · avant | 7 | 7 250,25 | -5 003,72 | 13,82 | 14,82 |
| Tram 2025 · après | 7 | 3 445,1 | 528,03 | 5,73 | 7,04 |
| Métro S1 2026 · avant | 8 | 3 470,38 | -574,99 | 21,86 | 17,7 |
| Métro S1 2026 · après | 8 | 3 494,44 | -652,37 | 22,88 | 17,82 |
| Tram S1 2026 · avant | 7 | 9 126,41 | -7 109,15 | 16,98 | 17,88 |
| Tram S1 2026 · après | 7 | 2 609,19 | -1 577,4 | 3,02 | 5,11 |

Les lignes de comparaison sont identiques dans chaque paire. Les prédictions antérieures du tram restent celles de la version 7 réglée sur neuf lignes, évaluées sur les sept conservées. En version 8, les emplois sont testés avec un poids de 1 avant application de la mobilité locale. Ils constituent un indice d’attractivité et ne s’ajoutent pas aux résidents dans le bilan. À 800 m, un contrôle imbriqué retire chaque ligne puis sélectionne, sur les six autres, le modèle avec ou sans emplois qui minimise la somme des erreurs absolues en retirant encore une ligne. Le modèle avec emplois est retenu sept fois sur sept, MAE externe à cette boucle de 3 445 validations. Le choix reste exploratoire car le domaine et les variantes ont déjà été étudiés. Les emplois sont proposés à 800 m pour le tram et aux trois rayons pour le métro. La baisse de MAE tram de 7 250 à 3 445 recouvre à la fois le changement de grille, d’échantillon de réglage et de modèle.

**Contrôle temporel.** Sources PRIM [fer T1](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-nombre-validations-par-jour-1er-trimestre), [fer T2](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/validations-reseau-ferre-nombre-validations-par-jour-2eme-trimestre), [surface T1](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-surface-nombre-validations-par-jour-1er-trimestre) et [surface T2](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/validations-reseau-surface-nombre-validations-par-jour-2eme-trimestre). Comparer les prédictions par ligne exclue de 2025 aux médianes de janvier à juin 2026, sans réestimation sur 2026. Vérifier la période, normaliser le suffixe décimal .0 du second trimestre, sommer toutes les catégories par jour et conserver uniquement les jours avec tous les arrêts. Seuil de 95 % des 129 jours de semaine. M8 en a 127, les autres 129. [Agrégats, adresses et empreintes](../tools/fixtures/idfm-2026-s1.json). Les quatre fichiers sont publics et peuvent changer en place. © Île-de-France Mobilités, données de validation et agrégats dérivés sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Ce test temporel porte sur les mêmes projets, avec une saisonnalité différente. Il ne valide pas un nouveau territoire. À 500 et 1 000 m la MAE tram au S1 2026 augmente respectivement de 14 354 à 15 732 et de 7 534 à 8 009. La version 8 avec résidents seuls à 800 m donnerait 10 085. Les rayons sont des hypothèses d’accessibilité et ne doivent pas être choisis a posteriori pour minimiser une erreur.

### Transfert à des lignes de métro extérieures

Les [cas et identifiants](../tools/audit-beta-holdout.mjs) sont étrangers aux lignes et arrêts du réglage. Historique [M1](https://www.ratp.fr/decouvrir/patrimoine/histoire-metro-ligne-1), [M5](https://www.ratp.fr/decouvrir/patrimoine/histoire-metro-ligne-5), [M7](https://www.ratp.fr/decouvrir/patrimoine/histoire-metro-ligne-7), [M10](https://www.ratp.fr/decouvrir/patrimoine/histoire-metro-ligne-10). En 2025, M1 1992 a seulement 245 jours complets sur les 250 exigés. Elle reste en sensibilité. Sur les six autres phases, l’ancienne MAE atteint 8 377, le biais −6 604, la MdAPE 39,35 % et la couverture 2/6. M10 1980 a 99,72 % de cellules renseignées mais Boulogne – Jean Jaurès ne tombe dans aucun IRIS. La nouvelle règle refuse ce cas. Aucun coefficient n’est ajusté aux témoins.

| Ligne et phase à 800 m | Entrées observées | Simulation V8 | Écart signé | Écart relatif % |
| --- | ---: | ---: | ---: | ---: |
| M5-1985 | 33 885 | 13 004,87 | -20 880,13 | -61,62 |
| M7-1982 | 8 930 | 8 774,47 | -155,53 | -1,74 |
| M7-1985 | 30 067 | 18 919,79 | -11 147,21 | -37,07 |
| M7-1987 | 18 599 | 5 667,7 | -12 931,3 | -69,53 |
| M10-1981 | 9 927 | 9 785,59 | -141,41 | -1,42 |

Sur ces cinq cas communs, MAE 8 994 → 9 051, biais −8 984 → −9 051 et erreur médiane 36,75 % → 37,07 %. Le comparateur de 8 741,75 entrées par arrêt donne une MAE de 6 295. Il serait injustifié de remplacer le modèle et de l’évaluer sur ces mêmes témoins. Trois phases de M7 ne sont pas trois lignes indépendantes. Les quartiers et le réseau sont ceux d’aujourd’hui, le contrôle mesure un transfert spatial rétrospectif, pas une prévision à l’ouverture. Aucun témoin géographique indépendant comparable pour le tram n’a été identifié.

**Incertitude.** Pour chaque prévision de validation croisée, prendre le rapport observation / prédiction. Inclure 1 et les extrêmes, puis retirer à nouveau chaque ligne, recalculer la médiane et les extrêmes internes et les ramener à l’échelle de la médiane globale. L’enveloppe est l’union des scénarios, sans hypothèse gaussienne. Elle ne couvre que 2/5 en transfert métro à 800 m. Elle est présentée comme sensibilité uniquement. Sur le bassin fictif du JSON (12 000 unités résidentielles nouvelles et 16 000 partagées, 4 000 et 6 000 unités d’emploi), passer le poids des zones déjà desservies de 0 à 0,5 puis 1 déplace la simulation métro de 6 901 à 11 645 puis 16 389. Ces coefficients n’ont pas été mesurés.

## 3. Travaux et exploitation

Comparer à longueur publiée, sans supplément de distance, pour isoler l’erreur du barème de celle du dessin. Les anciens 110 % deviennent 100 % pour le devis et les charges. Sur un dessin, les courbes et contraintes peuvent imposer une longueur supérieure. Le test de ±35 % reste arbitraire et n’a aucune probabilité associée. La règle de prix et les [huit références, dont deux de contexte](ETALONNAGE.md) sont inchangées. Sur trois tunnels de métro, MAE 96,76 M€, biais +88,33 M€, erreur médiane 11,02 % mais erreur M13 +96,30 %. Sur trois tramways de surface, MAE 31,47 M€, biais −31,47 M€, médiane 8,43 %. La médiane seule cache donc des erreurs importantes.

Deux opérations réalisées hors des six chantiers de réglage, sur des périmètres imparfaitement comparables. T2 Nord appartient à la même ligne que T2 Sud. Le T3 Sud historique diffère du T3a actuel. Les montants ne sont pas des devis de remplacement. Travaux actualisés avec TP01, charges par IPC général, sans économie de bus.

| Témoin | Travaux publiés ramenés à décembre 2025 | Barème HT | Écart | Charges ramenées à 2025 | Simulation/an | Écart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| T3 Sud · 7,9 km, 17 stations | 345,14 M€ | 320,80 M€ | −7,05 % | 12,70 M€ | 17,30 M€ | +36,27 % |
| T2 Nord · 4,2 km, 7 stations | 336,21 M€ | 162,40 M€ | −51,70 % | 7,75 M€ | 9,20 M€ | +18,65 % |

- [IGEDD 010205-01, p. 12 et 16](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/no_010205-01_cle725f85.pdf#page=16) · Pont du Garigliano – Porte d’Ivry. Janvier 2007, Ville 119,64 + RATP 110,28 M€, hors requalification et rames. TP01 ancien 567,2. [Charges et enquête, p. 25–27](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/no_010205-01_cle725f85.pdf#page=25) · 9,52 M€ directs en 2007 avant 5,85 M€ d’économies de bus. Les 27,21 millions de voyages annuels ne sont pas des validations journalières de la ligne actuelle.
- [IGEDD 015447-01, p. 8, 14 et 16](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015447-01_rapport-publie_cle564c8c.pdf#page=14) · La Défense – Pont de Bezons. Janvier 2013, 278,5 M€ hors rames, foncier inclus, TP01 ancien 705,3. Charges directes 2,40 + 1,81 + 1,81 + 0,36 = 6,38 M€ avant 4,17 M€ d’économies de bus.
- Pour chaque prix, montant × 130,3 × 6,5345 / indice historique. Pour chaque charge, produit des [hausses annuelles de prix Insee](https://www.insee.fr/fr/statistiques/4268033) depuis l’année suivante jusqu’en 2025. Les valeurs sont inscrites dans le script. Année assimilée à la moyenne annuelle, panier de consommation différent des dépenses de traction. Les références M13 et T2 Sud de charges sont détaillées dans [le bilan](SOCIO_ECO.md).

MAE externe de 99,07 M€ et biais −99,07 pour les travaux, MAE annuelle de 3,03 M€ et biais +3,03 pour l’exploitation. Une seule opération sur deux entre dans la sensibilité de travaux. Il manque des décomptes indépendants de tunnels, des trains-km, le service de pointe, les moyens de maintenance et les coûts nets des lignes restructurées. Aucun barème validé pour le viaduc, le RER ou le Transilien. Les repères non étalonnés nécessitent un choix manuel, et les charges ferroviaires lourdes ne sont plus préremplies.

## 4. Temps de parcours et flux

[Calcul des horaires et du graphe](MOBILITES.md). Le contrôle choisit, pour chaque ligne du GTFS figé au 23 décembre 2026, la séquence orientée de quais la plus fréquente en nombre de départs du lundi au vendredi de 7 h inclus à 20 h exclues. Une ligne, un poids. Comparaison entre médiane du temps à bord de bout en bout et somme de max(45 s, 1,1 × mètres directs × 3,6 / vitesse en km/h), sans attente. Il s’agit du même code de simulation que dans la carte. La variante concurrente utilise la médiane des vitesses implicites de toutes les autres lignes du même mode. Durées en minutes.

| Mode | N | MAE | Biais | MAPE | MAE variante |
| --- | ---: | ---: | ---: | ---: | ---: |
| Métro | 16 | 4,46 | −1,15 | 12,95 % | 4,72 |
| Tramway | 15 | 10,99 | +7,97 | 44,08 % | 9,64 |
| RER | 5 | 5,97 | +1,97 | 8,50 % | 6,63 |
| Transilien | 9 | 7,86 | +2,45 | 22,44 % | 9,18 |

Une vitesse commune reste fragile sur des systèmes aussi hétérogènes que les tramways urbains et express. Aucun recalage général. Châtelet – Rosny-Bois-Perrier en M11 donne 26,67 min simulées, 24,33 min au GTFS et [24 minutes annoncées par IDFM](https://www.iledefrance-mobilites.fr/actualites/prolongement-ligne-metro-11-rosny-bois-perrier). Les [12 minutes du prolongement seul](https://www.iledefrance-mobilites.fr/le-reseau/projets/metro11-prolongement-rosny-bois-perrier) décrivent une autre section.

Ces durées programmées ne mesurent ni la ponctualité ni le gain causal d’un voyageur. Les bus, contraintes de service, entrées de gare, trajets réels et changements d’habitudes manquent. Les huit principaux flux dirigés par territoire ne représentent pas tous les voyageurs. Les seuils de 200 actifs et 5 minutes servent uniquement à signaler une relation à vérifier. Les boucles ambiguës ne sont plus routées et deux points consécutifs identiques ne génèrent plus 45 secondes fictives. Un seul trajet de huit minutes de gain ne déclenche plus de VAN (−851,91 M€ auparavant dans le cas synthétique). Voir les [paramètres et règles de pondération](SOCIO_ECO.md).

## 5. Géologie, topographie et mode

Le [RGA 2026 de Géorisques](https://www.georisques.gouv.fr/donnees/bases-de-donnees/retrait-gonflement-des-argiles-version-2026) renseigne une exposition de surface. Les [sources IGN, Paris, OSM et méthodes de discrétisation](BETA_ETUDES.md) ne permettent pas d’inférer la tenue d’un tunnel. Les secteurs de gypse et de carrière peuvent se superposer. Ne pas additionner ces longueurs entre elles ou aux classes d’argile. Les sondages, les nappes, la couverture rocheuse, la capacité de pointe et les largeurs de voirie ne sont pas disponibles.

- Le contrôle numérique compare la grille IGN aux bandes stockées. Sur 981 025 centres valides, MAE de quantification 0,25022 m, biais −0,00052 m, maximum 0,50 m, aucune divergence après arrondi. L’ancienne interpolation écartait 10 219 centres parce qu’un voisin de poids nul était inconnu. Après correction, zéro centre valide écarté et aucune extrapolation dans les lacunes. Cela ne mesure pas l’erreur altimétrique sur le terrain.
- Contrôle RGA face aux tuiles sources au zoom 12. Sur les 2 203 078 cellules classées, 51 désaccords aux centres. Déplacer les points d’un quart de cellule vers les quatre angles donne 166 744 différences sur 8 812 312 comparaisons (1,89 %). Parmi elles, 51 251 points de classe forte sont manqués. Les 63 différences du masque parisien rappellent l’incertitude aux bords. Ces tests portent sur la discrétisation de la même source, sans vérité géotechnique indépendante.
- Pentes échantillonnées du sol sur 250 et 500 m. Aucune valeur quand la portée manque. Trois profils synthétiques insuffisants recevaient les réponses tunnel, aérien et surface. Les trois restent à arbitrer. Les anciens seuils de densité, pente de 4 % et creux de 8 m ne décident plus du type d’ouvrage ni du budget. Le mode est une entrée du scénario. Aucun jeu de projets comparés à service et contraintes identiques ne permet de chiffrer un taux de réussite du choix modal.

## 6. Climat et valeur collective

[Équations, coefficients, unités et sources](SOCIO_ECO.md). L’ancienne part de report uniforme de 10 % dépasse de 8 et 3 points les repères du [T3 Sud](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/no_010205-01_cle725f85.pdf#page=26) et du [T2 Nord](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015447-01_rapport-publie_cle564c8c.pdf#page=28). Les enquêtes ne recouvrent pas la même définition, notamment la voiture exclusive pour le T2. Ces écarts ne sont pas transférables à d’autres projets. La distance routière de 10 km et le parcours ferroviaire de 60 % du tracé n’avaient pas de mesure locale. Ces trois hypothèses automatiques sont retirées.

Le [dossier d’évaluation Bus Bords de Marne, tableau 8](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/Z3gJPpbqstJ99Bpc_G_Evaluation_socio_economique.pdf#page=25) fournit des valeurs de scénario. Les dossiers d’enquête et les bilans après mise en service ne mesurent pas les mêmes périmètres. Aucune MAE honnête du bilan carbone total, des heures annuelles et de la VAN n’est disponible. Elle demanderait, par alternative, les métrés et facteurs de construction, le plan de service, le devenir des bus, les kilomètres réellement évités, les enquêtes origine-destination et des comptes socio-économiques comparables.

**Sensibilités, aucune valeur observée.** Cas fictif de 4 km et trois arrêts, 800 M€ de travaux, charges de 10,76 M€/an, 60 000 voyages sur 290 jours, gain de 8 min, 5 % de report et 10 % d’autres trajets exclus. Distance de 8 km, 114 g par voyageur-km, travaux de 50 000 t, service de 400 t/an, entretien de 100 t/an, fin de période de 1 000 t. Sur 30 ans à 3,2 %, les 293,44 t évitées par an s’accompagnent d’un surplus de 42 197 t sur le cycle étudié. Avec 15 % de report, le solde devient +5 410 t évitées. En gardant la première hypothèse, un gain de 4, 8 puis 12 min donne des VAN partielles de −731, −445 et −160 M€. Le seuil d’équilibre vaut 14,23 min. À service inchangé, même sans voyageur le service et l’entretien émettent encore 500 t/an. Le JSON détaille les 14 essais, un paramètre à la fois. Ils ne décrivent ni une loi de probabilité ni les corrélations entre coûts, trafic et exploitation.

## 7. Reproduction et intégrité

Sous Node 22 récent ou ultérieur, à la racine d’une copie propre du dépôt. Le rapport utilise les fichiers locaux, sans clé et sans mise à jour réseau. Les données de validation dérivées conservent leur attribution et leur licence ODbL 1.0. Les autres sources ont leurs propres [conditions](DATA_SOURCES.md).

```sh
node tools/snapshot-beta.mjs chemin/vers/7d3861f
node tools/audit-beta-holdout.mjs --json
node tools/check-beta-attractors.mjs
node tools/audit-beta-times.mjs
node tools/audit-beta.mjs
node --test tools/test-beta.mjs tools/test-beta-mobility.mjs tools/test-beta-socioeco.mjs
```

La première commande est facultative. Pour reproduire le contrôle extérieur de départ, copier le seul script audit-beta-holdout.mjs dans tools de la copie 7d3861f et comparer les prédictions aux [résultats gelés](../tools/fixtures/holdout-7d3861f.json). Les champs de diagnostic de couverture ont été ajoutés depuis. Les tests comparent le résultat de l’audit au [rapport JSON](audit-beta.json) arrondi à six décimales pour la reproductibilité, sans prétention de précision physique. La section sha256 identifie les artefacts utilisés. Les contrôles reconstruisent les potentiels à partir des géométries, vérifient les exclusions et recalculent les écarts. Réviser le rapport avec les sources à chaque nouveau millésime.

Pour remonter aux sources, utiliser les instructions de [préparation des validations](ETALONNAGE.md), [des flux](MOBILITES.md) et [du terrain](BETA_ETUDES.md). Enregistrer les quatre CSV avec les noms du [manifeste semestriel](../tools/fixtures/idfm-2026-s1.json) dans sources. L’ordre de diffusion des lignes d’un export en ligne peut varier. En cas de changement d’empreinte, vérifier le schéma, les effectifs et les agrégats. Les PDF et archives sources ne sont pas republiés.

```sh
uv run --no-project --python 3.13 --with polars --with fastexcel python tools/audit-beta-holdout.py sources
uv run --no-project --python 3.13 python tools/audit-beta-semester.py sources
uv run --no-project --python 3.13 --with numpy --with shapely --with pmtiles --with mapbox-vector-tile python tools/audit-beta-terrain.py sources
```

| Fichier source contrôlé | SHA-256 |
| --- | --- |
| cal-ferre.zip | 4d2ad8d00d974cf6e4d24bcf4256e658acd160d68a32272c7286b6bf765eaefc |
| cal-surface.zip | 3401047487abe2ef79472b0b6df140d8fc9f9d61478f925c321049a014264059 |
| ile-relief.bil | 15bd94e2687c00f7839fb1c4ec2228035f807fd4735985c14a84716aebd6b964 |
| argile.pmtiles | 7899e7834058c6506cfb97a9ed106a8907cca9c38fcfd0a3a9f4a6f3c6e88593 |
| cal-oldtp.xml | 70c440fe45e9943f79cb90ebbc5330f8e82b72d106b5048ad6730253f660e6b2 |
| cal-tp.xml | f3a0e3cff825386cbf6270171cc83c77a673b82e8dd72879af13841a1bcf7fed |
| cmp.zip | 6d7fff2db2be0fe499ae18426c807e82ab458bf21941d627dd64e427816254b0 |
| flux2023.zip | ab658d314dca0ad7e15aa21cf50deca8153c29d86c8a9adb95cb4b5a8d68a25c |
| carriere.geojson | 893394926852829d846d963418a28945f37c45b94d2fa905e111aba9e54cc7e6 |
| gypse.geojson | 1acc3a4892ae5085a6b1ce4bcfe5a2a6da3e51a3c3696673d5557203748cec0d |

Vérification de la bêta uniquement. Le code et les données de la carte principale, le service temps réel et ses quotas ne sont pas modifiés.
