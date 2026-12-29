# Coûts · comparaison des opérations franciliennes

[Registre des montants et des postes](../tools/fixtures/costs-beta.json) · [Calcul](../tools/research-beta-costs.mjs) · [Résultats V8 et V9](validation-costs.json) · [Premier étalonnage](ETALONNAGE.md)

**Aucun prix réajusté sur les contrôles.** Le registre passe de dix à dix-huit opérations documentées. Deux nouveaux cas historiques éclairent le souterrain, six lignes du tableau décrivent des enveloppes financières à un stade antérieur au décompte final. Ni une révision du budget ni une opération sur une ligne déjà utilisée ne fournissent un nouveau test indépendant du coût à terminaison. Deux références de contexte supplémentaires, hors réglage et hors statistiques, sont décrites en fin de page.

## Base commune

Le lien de chaque opération renvoie à la source du montant. Les deux premières colonnes monétaires donnent des M€ du millésime indiqué. Le matériel roulant, quand il est identifié, reste séparé. La cible désigne le périmètre d’infrastructure retenu, pas toujours le coût complet du projet. Les deux dernières colonnes monétaires sont ramenées à décembre 2025 ou exprimées sur cette base pour le barème.

| Opération | Rôle | Insertion | km / arrêts | Prix | Infra. | Rames | Cible 2025 | Calcul V8 et V9 | Écart |
| --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| [M13](https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0010615/011857-01_rapport-publie.pdf#page=15) | référence | souterrain | 1,9 / 2 | 2009-01 | 177,8 | 0 | 245,8 | 482,5 | 96,3 % |
| [M12](https://www.iledefrance-mobilites.fr/medias/portail-idfm/cc160097-fa78-4c3f-bff9-374416027e8c_Rapport%2Benvironnemental%2B2023.pdf#page=12) | référence | souterrain | 1,5 / 2 | 2006 | 243 | n.d. | 371,56 | 412,5 | 11 % |
| [M14](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/no_010335-01_cle76428d.pdf#page=9) | référence | souterrain | 0,7 / 1 | 1999-01 | 100,7 | n.d. | 210,15 | 197,5 | -6 % |
| [T2](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015101-01_rapport_2__cle794f1e.pdf#page=11) | référence | surface | 2,3 / 4 | 2010 | 108,7 | 35,9 | 142,58 | 89,6 | -37,2 % |
| [T5](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015446-01_rapport-publie_cle5945ac.pdf#page=13) | référence | surface | 6,6 / 16 | 2014 | 227 | 48 | 277,02 | 275,2 | -0,7 % |
| [T7](https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0013852/015757-01%20-%20Rapport_publie.pdf#page=11) | référence | surface | 11,2 / 18 | 2014-01 | 389,5 | 54,2 | 470,01 | 430,4 | -8,4 % |
| [T3Sud](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/no_010205-01_cle725f85.pdf#page=16) | contrôle antérieur | surface | 7,9 / 17 | 2007-01 | 229,92 | 69,23 | 345,14 | 320,8 | -7,1 % |
| [T2Nord](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015447-01_rapport-publie_cle564c8c.pdf#page=13) | contrôle antérieur | surface | 4,2 / 7 | 2013-01 | 278,5 | 37,8 | 336,21 | 162,4 | -51,7 % |
| [M8](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015448-01_rapport_publie_cle51f8d7.pdf#page=16) | contexte | aérien | 1,8 / 1 | 2012-01 | 108,1 | 0 | 132,74 | 185 | 39,4 % |
| [EOLE](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/RER_E_cle2ea181-1.pdf#page=23) | contexte | souterrain | 4 / 2 | 2003 | 1 185 | n.d. | 2 077,59 | 1 050 | -49,5 % |
| [Meteor](https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0004635/004956-01_avis-delibere_et_rapport.pdf#page=19) | ajout historique | souterrain | 8,8 / 8 | 2003 | 1 186 | 133 | 2 079,34 | 2 140 | 2,9 % |
| [RERD](https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0004635/004956-01_avis-delibere_et_rapport.pdf#page=19) | hors domaine | souterrain | 2,5 / 0 | 2003 | 321 | 21 | 562,79 | 525 | -6,7 % |
| [T9](https://www.iledefrance-mobilites.fr/medias/portail-idfm/18692ddc-1333-4091-93be-d73e948c54b3_raa_no108_r1-pages_1_a_295.pdf#page=258) | avant-projet | surface | 10 / 19 | 2013-01 | 404 | n.d. | 487,71 | 396 | -18,8 % |
| [T10](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/df9f1118-a342-4bf5-b23d-ecb0bd27257d_avp_synthese_20170301_vfinale.pdf#page=19) | avant-projet | surface | 8,2 / 14 | 2011-12 | 351 | 35 | 435,33 | 318,4 | -26,9 % |
| [M14SaintOuen](https://www.ccomptes.fr/sites/default/files/2024-10/20241016-S2024-1197-Gestion-infrastructures-par-RATP.pdf#page=69) | engagé | souterrain | 5,8 / 4 | 2012 | 1 331 | n.d. | 1 620,6 | 1 315 | -18,9 % |
| [M14Orly](https://www.ccomptes.fr/sites/default/files/2024-10/20241016-S2024-1197-Gestion-infrastructures-par-RATP.pdf#page=69) | objectif | souterrain | 14 / 7 | 2012 | 2 661 | n.d. | 3 239,99 | 2 975 | -8,2 % |
| [M14Pleyel](https://www.ccomptes.fr/sites/default/files/2024-10/20241016-S2024-1197-Gestion-infrastructures-par-RATP.pdf#page=69) | objectif | souterrain | 1,6 / 1 | 2012 | 169 | n.d. | 205,77 | 355 | 72,5 % |
| [M11](https://www.iledefrance-mobilites.fr/medias/portail-idfm/d0bdecf7-a575-483f-96ed-6a4feed9d8b8_RAA%2B132.pdf#page=134) | avant-projet | mixte | 6 / 6 | 2014-01 | 1 084 | n.d. | 1 308,06 | 1 403 | 7,3 % |

La conversion multiplie chaque montant par 130,3 × 6,5345 / TP01 de la période d’origine. Sources et convention pour les moyennes annuelles dans [l’étalonnage](ETALONNAGE.md). Les indices historiques sont stockés dans le registre. Le même index appliqué aux rames et au foncier dans le détail JSON est un rapprochement comptable très approximatif. Il ne chiffre pas un futur marché de matériel ou d’acquisition foncière.

Le devis central est la somme sur les tronçons de **longueur publiée × prix au km + nombre d’arrêts neufs × supplément par arrêt**. Les couples en M€ sont 175 et 75 pour le métro souterrain, 85 et 32 pour l’aérien, 32 et 4 pour le tram de surface, 210 et 105 pour le RER souterrain. La dispersion minimale de ±35 % peut s’élargir aux écarts des références de réglage. Ces prix sont des hypothèses globales. Le supplément par arrêt ne représente pas un bordereau de prix de station. Aucune ventilation ne se rajoute à ce devis.

## Mesure par insertion et par statut

Même résultat avant et après, les tarifs et bandes restent identiques. Les unités des erreurs signées et de la MAE sont les M€ de décembre 2025. Les deux premières lignes incluent les opérations ayant servi à fixer les bandes. Leurs couvertures sont mécaniquement favorables.

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| M13 + M12 + M14 · souterrain | 3 | 96,76 | 11 % | 88,33 | -12,65 à 236,7 | 3/3 |
| T2 + T5 + T7 · surface | 3 | 31,47 | 8,4 % | -31,47 | -52,98 à -1,82 | 3/3 |
| T3Sud + T2Nord · surface | 2 | 99,07 | 29,4 % | -99,07 | -173,81 à -24,34 | 1/2 |
| M8 · aérien | 1 | 52,26 | 39,4 % | 52,26 | 52,26 à 52,26 | 1/1 |
| EOLE · souterrain | 1 | 1 027,59 | 49,5 % | -1 027,59 | -1 027,59 à -1 027,59 | 0/1 |
| Meteor · souterrain | 1 | 60,66 | 2,9 % | 60,66 | 60,66 à 60,66 | 1/1 |

- **Surface.** T3 Sud et T2 Nord sont les deux seuls anciens contrôles. T2 Nord partage une ligne avec une référence. Les aménagements routiers et les acquisitions ne sont pas constants d’une opération à l’autre.
- **Souterrain.** Meteor, de Saint-Lazare à Bibliothèque, comprend huit stations. Le rapprochement avec les 1 186 M€ de 2003 reste lié à la ligne 14 déjà présente. L’interconnexion du RER D entre Châtelet et Gare de Lyon, avec zéro nouvelle station, est un exercice forcé hors du domaine de la carte. EOLE et cette interconnexion ne suffisent pas à estimer un tarif suburbain.
- **Aérien.** Pointe du Lac est le seul repère du barème aérien. L’infrastructure inclut des rétablissements de voiries. Ce n’est pas une validation du coût au km d’un viaduc. Il manque un échantillon de projets comparables.

### Écarts indicatifs restant hors validation

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RERD · hors domaine | 1 | 37,79 | 6,7 % | -37,79 | -37,79 à -37,79 | 1/1 |
| T9 + T10 · avant-projet | 2 | 104,32 | 22,8 % | -104,32 | -116,93 à -91,71 | 2/2 |
| M14SaintOuen · engagé | 1 | 305,6 | 18,9 % | -305,6 | -305,6 à -305,6 | 1/1 |
| M14Orly + M14Pleyel · objectif | 2 | 207,11 | 40,4 % | -57,88 | -264,99 à 149,23 | 2/2 |
| M11 · avant-projet | 1 | 94,94 | 7,3 % | 94,94 | 94,94 à 94,94 | 1/1 |

La branche RER D sans arrêt est conservée à titre diagnostique. Les montants des projets M14 récents proviennent de la Cour des comptes, au stade indiqué. Pour M11, le calcul illustratif partage le linéaire en 5,4 km et cinq stations en tunnel, 0,6 km et une station en aérien. Cette décomposition de calcul ne vaut pas métré des ouvrages. T10 conserve les quatorze stations de l’avant-projet et non les treize de la ligne ouverte. La comparaison d’une simulation avec une autre prévision ne mesure aucune erreur de réalisation.

## Quels postes sont identifiables ?

Le tableau `breakdown` du résultat conserve par projet les lots connus, la partie non ventilée, les sommes exclues, les rames et le détail en prix 2025. Une case absente ou nulle au sens JSON est inconnue. Un zéro explicite de dépense ne signifie pas que le parc n’a aucune valeur. Les lots sont repris sans additionner un total et ses sous-postes. Un dépassement de plus de 0,11 M€ déclenche une erreur de contrôle. Les petits écarts d’arrondi sont identifiés séparément.

- M13, janvier 2009, en M€ · 118,4 de génie civil **stations incluses**, 19,3 d’aménagement des stations, 15,8 d’équipements, 5,1 de voie, 1,4 de foncier, 0,1 de pôle bus et 17,8 d’études, contrôle et maîtrise d’ouvrage. Le total publié de 177,8 est conservé malgré 0,1 d’écart. Ouragan reste séparé.
- T5, 2014 · 184,8 de transport et 42,2 d’amélioration urbaine. Le T7 isole notamment 24,6 d’ouvrages, 40,7 de dépôt et plusieurs postes fonciers. Ces catégories ne sont pas directement interchangeables.
- M8, janvier 2012 · 61,5 de ligne et station, 2,3 de rétablissements et 44,3 de voirie et ouvrages. Le total élargi publié de 109,7 inclut aussi le foncier et le redressement. Les montants affichés sont arrondis.
- M11, avant-projet de janvier 2014 · les 1 084 incluent notamment 496 de génie civil avec stations, 90 d’équipements des stations, 38 de foncier et 84 de provisions. Les 214 d’adaptation de la ligne existante restent en dehors. Les postes non séparables ne sont pas imputés par prorata kilométrique.

## Sensibilité au périmètre à barème constant

| Projet | Cible alternative | M€ 2025 | Écart initial | Écart modifié |
| --- | --- | ---: | ---: | ---: |
| T5 | Sans amélioration urbaine non nécessaire au transport | 225,52 | -0,7 % | 22 % |
| T3Sud | Avec requalification | 397,11 | -7,1 % | -19,2 % |
| M13 | Avec système Ouragan | 294,74 | 96,3 % | 63,7 % |
| M8 | Total officiel avec foncier et redressement | 134,7 | 39,4 % | 37,3 % |
| EOLE | Hors terrains et indemnités | 1 909,28 | -49,5 % | -45 % |
| T2Nord | Sans les deux postes fonciers isolés | 295,4 | -51,7 % | -45 % |

Ces variantes mettent en évidence l’effet d’une convention de périmètre. Aucun choix n’est effectué en minimisant ces écarts. Pour reproduire le registre calculé, exécuter `node tools/research-beta-costs.mjs --json`, puis `node --test tools/test-beta-audit9.mjs`.

## Références de contexte hors réglage

Ces deux entrées du registre (`contextReferences`) sont converties en euros de décembre 2025 par `contextReferences()` dans le calcul. Elles ne règlent aucun barème, n'entrent dans aucune statistique de contrôle et ne font passer aucune case mode × insertion au seuil de trois références comparables : le métro aérien et le tramway souterrain restent « sans barème » dans l'interface.

- **T10 Clamart, tramway souterrain, opération complète.** Schéma de principe approuvé le 2 juillet 2026 par Île-de-France Mobilités : environ 730 M€ HT en conditions économiques de juillet 2024, hors matériel roulant de 40,5 M€, tracé souterrain d'environ 3,8 km et 3 stations, enquête publique prévue en 2027. Converti avec TP01 de juillet 2024 (129,9 en base 2010) : environ 732,2 M€ de décembre 2025. L'hypothèse de matrice tramway souterrain (130 M€/km + 42 M€/arrêt, soit 620 M€ pour ce cas) ressort environ 15 % sous ce schéma de principe. Ne pas comparer au scénario de concertation 2023 (3,1 km, 700 M€) sans signaler le changement de définition du kilométrage : le ratio brut passe de 226 à 192 M€/km sans baisse de coût.
- **Ligne 18, métro aérien, section courante.** Contre-expertise du 27 février 2020 : 50 à 60 M€ HT 2012 par km, génie civil et équipements inclus, hors gares, centre d'entretien et acquisitions foncières, pour 13,8 km dont 11,8 km de viaduc. Converti : 61 à 73 M€/km en euros de décembre 2025, section courante seule. L'hypothèse de matrice métro aérien (85 M€/km + 32 M€/arrêt) paraît donc prudente, sans pouvoir être recalibrée sur ce seul cas, car un barème complet doit aussi porter les gares.
