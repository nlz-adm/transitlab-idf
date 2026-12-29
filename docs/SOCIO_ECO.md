# Bilan socio-économique conditionnel

> **Bêta 10** · [Calcul des itinéraires et données dérivées](MOBILITE_BETA10.md) · [Contrôles sur les observations](VALIDATION_BETA10.md). Ces diagnostics expérimentaux restent séparés des estimations affichées ci-dessous.

[Ouvrir la bêta](https://nlz-adm.github.io/transitlab-idf/beta/?v=13) · [Audit et résultats](AUDIT_BETA9.md) · [Coûts et hypothèses](BETA_ETUDES.md) · [Mobilités](MOBILITES.md)

**Aucune rentabilité automatique.** L’orientation géographique et la comparaison des ouvrages s’affichent sans saisie. Pour calculer en plus un bilan sur dossier, sélectionner **Examiner une variante**, renseigner **Facultatif · avis et devis**, puis saisir dans **Ajuster le bilan** les écarts entre deux situations cohérentes, avec et sans projet. Les réglages sont propres à chaque insertion et temporaires. Préciser les sources dans les champs dédiés et conserver les justificatifs hors de l’application. Les [règles de comparaison](ARBITRAGE_BETA.md) portent sur les contraintes, les travaux et le carbone physique. La VAN partielle en est exclue. Un champ vide est inconnu, y compris si la case correspondante valait zéro dans une autre étude. La comparaison entre projets reprend le dernier état de chaque tracé. Vérifier les hypothèses avant de comparer.

## Charges directes

La longueur directe en kilomètres est multipliée par le facteur du devis (100 % au départ), puis par le coût annuel au km. Ajouter le nombre d’arrêts neufs multiplié par le supplément par arrêt. Ce sont des simulations de charges brutes avant restructuration des bus. Ne pas ajouter deux fois les installations.

| Mode | M€/km/an | M€/arrêt/an | Justification |
| --- | ---: | ---: | --- |
| Métro | 2,69 | 0 | [M13 vers Les Courtilles, bilan LOTI p. 16](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/011857-01_rapport_cle2c4ded-1.pdf#page=16) · 3,94 M€ de charges directes en 2009, pour 1,9 km. |
| Tramway | 2,19 | 0 | [T2 vers Porte de Versailles, bilan LOTI p. 11](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015101-01_rapport_2__cle794f1e.pdf#page=11) · 3,95 M€ aux prix de janvier 2010 pour 2,3 km. |
| RER et Transilien | indéterminé | 0 | Coût au km requis, devis à fournir. |

Les deux observations incluent exploitation, énergie et entretien du matériel et des installations. Le supplément par arrêt est donc nul au départ. Pour une première conversion aux prix 2025, les variations annuelles de l’[IPC Insee](https://www.insee.fr/fr/statistiques/4268033) donnent des multiplicateurs d’environ 1,296 depuis 2009 et 1,277 depuis 2010. Cette approximation assimile janvier à la moyenne annuelle. L’IPC général ne retrace pas précisément les salaires, les contrats ni les prix de traction.

### Témoins supplémentaires, hors réglage

Ces références documentent la dispersion des charges sans changer les tarifs ci-dessus. Les ratios sont bruts, aux prix de leur source ; les conversions en euros 2025 restent à recalculer avec une méthode unique avant tout recalage.

| Cas | Statut | Montant annuel | Linéaire | Brut M€/km/an |
| --- | --- | ---: | ---: | ---: |
| [M14 Olympiades, bilan LOTI](https://www.vie-publique.fr/files/rapport/pdf/164000244.pdf) | constaté 2008 | 2,5 M€ CE janv. 1999, 2,1 à méthodologie constante | 0,7 à 0,9 km, 1 station | 2,33 à 3,57 |
| [M8 Pointe du Lac, bilan LOTI](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015448-01_rapport_publie_cle51f8d7.pdf) | ex post estimé | 1,88 M€2012 | 1,8 km, 1 station | 1,04 |
| M11 Rosny, fiche projet IDFM 2018 | prévision | 27 M€ | 6 km, 6 stations | 4,50 |
| M14 Saint-Ouen, budget IDFM 2020 | prévision | près de 40 M€ | 5,8 km, 4 stations | environ 6,9 |
| [T5 Saint-Denis – Garges-Sarcelles, bilan LOTI](https://portail.documentation.developpement-durable.gouv.fr/pub/CGE00001141-avis-sur-bilan-economique-social-loti-creation-sit.html) | constaté | 9,11 M€2014 décomposés | 6,6 km, 16 stations | 1,38 |
| [T7 Villejuif – Athis-Mons, bilan LOTI](https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0013852/015757-01%20-%20Rapport_publie.pdf) | constaté à la mise en service | 10,01 M€ HT CE 01/2014 hors effet bus, 11,17 avec réseau bus non réduit | 11,2 km, 18 stations | 0,89 hors bus |
| T9 Porte de Choisy – Orly, IDFM 2018 | prévision | 10 M€ | 10 km, 19 stations | 1,00 |
| [T13 phase 2 Saint-Germain – Achères, dossier IDFM](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/bf0ba8a6-9b72-4590-b703-cb8728dd2166_16.pdf) | prévision tram-train | 13,8 M€ | 10,5 km, 4 stations | 1,31 |
| [T12 Massy – Évry, avant-projet IDFM](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/63d2e5a6-7fc7-42c2-a850-a2d671bf3428_SYNTHESE-AVANT-PROJET.pdf) | objectif maximal | 18,00 € HT/train.km, péages inclus | 20,4 km, 16 stations | — |

Lecture : le tarif métro de 2,69 M€/km/an paraît plutôt bas pour un prolongement récent à forte fréquence, au vu des prévisions M11 et M14 Saint-Ouen, dont les périmètres ne sont toutefois pas décomposés comme ceux des bilans LOTI. Le tarif tramway de 2,19 M€/km/an paraît prudent, voire haut, pour une ligne complète, tous les témoins constatés T5 et T7 ressortant en dessous ; il reste défendable pour un prolongement court. Aucun bilan constaté transposable à un prolongement RER lourd n’a été trouvé : T13 et T12 ne documentent que le tram-train, en borne basse du suburbain léger, et le devis reste requis pour le RER. Le ratio au km dépend d’abord de l’offre en train.km ; le €/train.km est l’unité la plus transférable.

## Temps et demande

- Le trafic journalier saisi est un nombre de voyages simples. La simulation suppose 290 jours équivalents par an par convention, entre 1 et 366. Ce paramètre exige un calendrier et des comptages. Ni la population, ni les validations directes, ni les actifs ne permettent de le déduire.
- Sur N voyages annuels, indiquer en pourcentage du même total la part A issue de la voiture et la part X des autres flux sans comparaison, dont la demande induite. Ces groupes disjoints ne peuvent excéder 100 % ensemble. L’absence de règle du demi-surplus implique que les avantages des nouveaux usagers restent hors bilan.
- Heures annuelles = N × (1 − (A + X) / 100) × gain moyen signé en minutes / 60. Inclure les pertes et trajets inchangés dans la moyenne représentative des usagers comparables. Un gain nul est connu. Si aucun trajet n’est comparable, le terme vaut zéro. Les reports de la voiture restent exclus du temps faute de simulation routière.
- À titre de diagnostic seulement, une relation domicile-travail orientée reçoit une fois l’effectif Insee. Moyenne arithmétique des accès de la paire dont les gains sont renseignés, puis moyenne des paires pondérée par effectif. Les gains sont plafonnés à 60 min pour ce diagnostic exploratoire, les gains négatifs à zéro car l’ancien trajet reste disponible. Cette moyenne ne détermine aucun avantage annuel.

## Carbone additionnel

Le [guide du ministère sur les émissions de GES](https://www.ecologie.gouv.fr/sites/default/files/documents/Prise%20en%20compte%20des%20%C3%A9missions%20de%20gaz%20%C3%A0%20effet%20de%20serre%20dans%20les%20%C3%A9tudes%20d%E2%80%99impact.pdf#page=16) motive la distinction des postes sur le cycle de vie. Il ne valide aucun facteur propre à cette application.

| Poste | Calcul ou données à renseigner |
| --- | --- |
| Route évitée R | ΔV × facteur en gCO₂e/véhicule-km / 10⁶, en tCO₂e/an. ΔV est la différence annuelle signée de véhicules-km entre référence et projet. |
| Chantier C | Différence initiale en tCO₂e, y compris matériaux, fret, terrassements, gares, dépôts et fabrication initiale des rames. |
| Service S | tCO₂e/an supplémentaires à l’offre retenue, traction et gares, amont de l’énergie et restructuration des autres transports collectifs inclus. Ne pas réintégrer R. |
| Entretien M | tCO₂e/an supplémentaires d’entretien et renouvellement, réparties uniformément, sans achat initial ni double compte avec S. |
| Fin F | tCO₂e en dernière année, démantèlement et fin de vie sur le périmètre retenu. Zéro explicite si aucun écart à cet horizon. |

Le [facteur SNCF Voyageurs 2026, p. 5](https://data.sncf.com/api/datasets/1.0/info-ges/attachments/sncf_voyageurs_methodologie_generale_infoges_v2026_definitive_pdf/#page=5) reprend la Base Empreinte de l’ADEME pour un parcours court en voiture moyenne, données 2023. **159 g par véhicule-km** correspondent à environ 114 g par voyageur-km si le véhicule transporte 1,4 personne. Ne pas diviser une seconde fois les kilomètres des véhicules par le taux d’occupation. Cette moyenne, modifiable, n’est pas le facteur marginal d’un parc local. Ne pas imputer automatiquement une économie de fabrication d’une voiture lors d’un changement de mode. Voir les [postes séparés dans Impact CO₂](https://impactco2.fr/outils/transport/voiture-citadine-essence).

Pour documenter ΔV, comparer à périmètre et période identiques les distances annuelles parcourues par les voitures sans et avec projet. Préférer une enquête de mobilité complétée par des comptages ou une affectation routière. Compter une fois le trajet supprimé d’un conducteur. Le départ d’un passager d’une voiture qui roule encore ne supprime aucun kilomètre. Déduire les détours, le rabattement, les déposes et le trafic réinduit sur les axes libérés. Une valeur négative indique un surcroît net de circulation. Ne pas déduire ΔV des seuls pourcentages A et X ou de la longueur du projet. Si ces effets ne sont pas suffisamment renseignés, laisser la case vide. La bêta ne les observe pas.

S repose sur le différentiel de trains-km, de consommations et de facteurs d’énergie à l’offre retenue. Un départ de bus maintenu ne peut être retiré du bilan au seul motif qu’il transporte moins de monde. Ne pas ajouter un facteur ferroviaire par passager quand le service est déjà compté. S et M peuvent être négatifs, C et F sont limités aux surcroîts ou valeurs nulles. Il faut vérifier que les achats et renouvellements de rames ne sont pas comptés deux fois.

Le gain physique annuel est G = R − S − M. Le solde en tonnes à H ans est H × G − C − F, sans actualisation physique. Un solde négatif est un surplus d’émissions. Le délai C / G est calculable avant fin de vie si C est connu et G strictement positif. Au-delà de H, la bêta indique que la compensation n’est pas atteinte pendant la période. F peut annuler la compensation en dernière année. Sans F, le solde de période reste inconnu. L'inventaire physique se calcule indépendamment de la demande et des prix. Ni la décarbonation future ni l’effet foncier ne sont simulés.

Le seuil de compensation physique à H ans, en véhicules-km évités nets par an, vaut (S + M + (C + F) / H) × 10⁶ / f pour un facteur routier f strictement positif. Au seuil, le solde physique est nul. Son calcul exige les postes d’émissions et la durée, indépendamment de la demande. Les bornes de trafic modifient seulement ΔV. Les autres hypothèses restent constantes.

## Valeurs et actualisation

Les calculs supposent des prix constants proches de 2025. Les valeurs 2023 sont multipliées par 1,02 puis 1,009 suivant l’IPC. Les coûts de travaux restent des [scénarios paramétriques](ETALONNAGE.md).

- Temps de 15,18 €/h et taux réel de 3,2 % d’après le [dossier IDFM Bus Bords de Marne, tableau 8](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/Z3gJPpbqstJ99Bpc_G_Evaluation_socio_economique.pdf#page=25), qui indique 14,75 € de 2023 pour une heure en 2030. Les deux valeurs restent ajustables.
- Prix du carbone P₀ de 263 €/tCO₂e après conversion de 256 € de 2023. L’[avis du Conseil scientifique du 21 mai 2025, p. 1](https://www.strategie-plan.gouv.fr/files/files/Publications/ESE%20-%20Juin%202025/Avis%20du%20CS%20ESE%20FS%20du%2021%20mai%202025%20-%20VAC%20V2bis.pdf#page=1) prévoit une progression réelle de 3,2 % par an jusqu’en 2060 puis un plateau. Le taux de croissance de ce prix est indépendant du taux d’actualisation testé. La capitalisation annuelle au taux publié arrondi conduit à 771,0 € de 2023 contre 771,3 dans le tableau institutionnel en 2060.

L’année zéro conventionnelle est 2025. Les travaux et C sont comptés immédiatement. Les flux annuels sont versés en fin d’année dès 2026. H = 30 ans par convention, de 10 à 60 dans l’interface. Les montants suivants sont en M€ et r est un taux réel en fraction.

- Prix de l’année t, Pₜ = P₀ × 1,032^min(t,35). Facteur a = (1 − (1 + r)⁻ᴴ) / r, ou H à taux nul.
- Temps annuel T = heures × valeur horaire / 10⁶. Climat actualisé K = somme de G × Pₜ / (10⁶ × (1 + r)ᵗ) de t = 1 à H. Dépense initiale I = travaux + C × P₀ / 10⁶. Dette finale D = F × Pₕ / (10⁶ × (1 + r)ᴴ).
- VAN partielle = a × (T − charges) + K − I − D. Bénéfices = a × max(T,0) + max(K,0). Coûts = I + D + a × (charges + max(−T,0)) + max(−K,0). B/C est le quotient des deux si le dénominateur est positif. Un flux défavorable n’apparaît qu’une fois. La VAN par euro de travaux est distincte du ratio B/C.
- Gain requis en minutes = max(0, (I + D − K) / a + charges) × 60 × 10⁶ / (voyages comparables × valeur horaire), si dénominateur positif. Dans le tableau de sensibilité de la VAN d’une insertion, seul le montant du devis varie.
- TRI par 80 itérations de dichotomie sur la VAN avec les flux annuels variables, F déduit la dernière année. Il faut I positif, aucun flux annuel négatif et au moins un flux positif. Dans les autres cas la carte s’abstient pour éviter une interprétation ambiguë. Un TRI négatif reste possible.

### Écarts au cadre français

Le [référentiel ministériel d’évaluation des projets de transport](https://www.ecologie.gouv.fr/politiques-publiques/evaluation-projets-transport) demande une comparaison de situations et d’acteurs. Le [calcul de surplus, p. 2](https://www.ecologie.gouv.fr/sites/default/files/documents/FdR_Articulation_calcul_de_surplus-modelisation.pdf#page=2) précise les hypothèses de la règle de la moitié. Les variations de demande et de coût généralisé nécessaires ne sont pas identifiées ici. Les recettes tarifaires ne sont pas ajoutées aux bénéfices collectifs. La part automobile exclut des voyages du calcul du temps, sans créer d’économie de carburant monétaire supplémentaire. Les coûts et temps de rabattement doivent faire partie du différentiel de parcours lorsqu’il est comparable.

Contrairement à l’évaluation IDFM citée, la valeur horaire reste constante, sans évolution avec le PIB. Le calendrier 2025 + H ne modélise ni une date réelle de mise en service, ni la montée en charge, ni une période résiduelle jusqu’en 2140. Les coûts financiers des rames et renouvellements, la valeur résiduelle, le phasage des travaux, le coût des fonds publics, la fiabilité, la sécurité, le bruit, la pollution locale, les effets de réseau, d’agglomération et de décongestion restent absents. Aucune conclusion de rentabilité collective complète n’est autorisée par le modèle.

## Validation et sensibilité

[Contrôles du premier audit](AUDIT_SCIENTIFIQUE.md) · [Calcul du deuxième audit](../tools/research-beta-balance.mjs) · [Chiffres complets](validation-balance.json)

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Charges brutes · M€/an | 2 | 3,03 | 27,5 % | 3,03 | 1,45 à 4,6 | n.d. |
| Métro · min | 16 | 4,46 | 12,2 % | -1,15 | -6,28 à 21,91 | n.d. |
| RER · min | 5 | 5,97 | 8,5 % | 1,97 | -8,48 à 9,47 | n.d. |
| Transilien · min | 9 | 7,86 | 20,8 % | 2,45 | -6,18 à 24,19 | n.d. |
| Tram · min | 15 | 10,99 | 14,8 % | 7,97 | -10,81 à 29,27 | n.d. |

Les deux versions donnent les mêmes écarts pour les charges directes de T3 Sud et T2 Nord et les durées à bord de 45 parcours types GTFS, un par ligne. **Aucun** de ces horaires ne mesure le temps gagné par rapport à une situation sans projet. Aucun intervalle n’est disponible. Les charges sont surestimées sur les deux contrôles. Leur petit nombre et les écarts de service ne permettent pas de transférer une correction au kilomètre. Les bilans du [T3 Sud, p. 26–27](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/no_010205-01_cle725f85.pdf#page=26) et du [T2 Nord, p. 35](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015447-01_rapport-publie_cle564c8c.pdf#page=35) ne donnent pas un inventaire différentiel complet et comparable de la demande, des temps et de la circulation routière. Pour les gains causaux, le carbone complet, le délai de compensation, la VAN, le B/C et le TRI, n = 0 projet apparié. MAE, médiane, biais, extrêmes et couverture sont indéterminés.

### Scénarios fictifs, aucune observation de projet

Reproduire les 31 essais par `node tools/research-beta-balance.mjs --json`. Le scénario central de 4 km et trois arrêts suppose 800 M€ de travaux, 10,76 M€ de charges annuelles, 60 000 voyages sur 290 jours, A = 5 %, X = 10 %, 8 minutes gagnées, 8 km par trajet reporté, C = 50 000 t, S = 400 t/an, M = 100 t/an, F = 1 000 t. Les autres paramètres viennent des réglages décrits plus haut.

Pour la seule comparaison, le script exécute la [copie exacte du calcul V8](../tools/fixtures/beta-socioeco-v8.mjs) à 114 g/voyageur-km et valeur carbone constante. L’ancienne fonction renvoyait un délai même au-delà de H et aucun TRI en présence d’une charge terminale. Le délai V8 hors horizon n’était pas affiché dans la carte. Il fournit à V9 un scénario de kilomètres nets égal aux voyageurs-km transférés × fraction de circulation retirée / 1,4 − km routiers ajoutés. La fraction vaut 1 dans le scénario de départ. Ce scénario optimiste ne sert jamais de valeur par défaut dans la carte.

| Hypothèse modifiée | VAN V8 en M€ | VAN V9 en M€ | Gain physique V9 en t sur H |
| --- | ---: | ---: | ---: |
| Base | -445,47 | -444,82 | -42 286 |
| Gain de 4 min | -731,4 | -730,74 | -42 286 |
| Gain de 12 min | -159,55 | -158,89 | -42 286 |
| 90 000 voyages/j | -157,55 | -155,77 | -30 429 |
| Charges de 4 M€/km/an | -545,57 | -544,92 | -42 286 |
| Aucun véhicule supprimé | -445,47 | -451,05 | -66 000 |
| Moitié seulement | -445,47 | -447,94 | -54 143 |
| 1 million de km routiers ajoutés/an | -445,47 | -446,07 | -47 056 |
| Chantier de 5 000 t | -433,64 | -432,98 | 2 714 |
| Taux nul | -235,85 | -234,7 | -42 286 |
| Taux de 5 % | -517,26 | -516,77 | -42 286 |
| 600 M€, 12 min et 90 000 voyages/j | 471,34 | 473,12 | -30 429 |
| 1 000 M€, 4 min et 30 000 voyages/j | -1 076,36 | -1 076,83 | -54 143 |

Quatre minutes de plus ou de moins changent la VAN de près de 286 M€. À hypothèses centrales, il faudrait environ 14,22 minutes ou un coût initial de travaux limité à 355,2 M€. Même annuler les charges ne suffirait pas. Les combinaisons extrêmes montrent une inversion de signe possible, sans constituer des bornes probabilistes.

Le bilan annuel devient positif au-delà de 3,145 millions de véhicules-km évités par an. Pour compenser aussi les travaux et la fin de vie sur 30 ans, il en faudrait 13,836 millions. Dans le scénario central les 4,97 millions de véhicules-km ne suffisent pas, malgré un gain annuel. À 5 000 t de chantier, le délai devient 17,2 ans. La dette dépend donc des quantités de matériaux et des kilomètres véritablement supprimés.
