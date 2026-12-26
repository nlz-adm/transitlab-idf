# Bilan socio-économique conditionnel

[Ouvrir la bêta](https://nlz-adm.github.io/transitlab-idf/beta/?v=8) · [Audit et résultats](AUDIT_SCIENTIFIQUE.md) · [Coûts et hypothèses](BETA_ETUDES.md) · [Mobilités](MOBILITES.md)

**Aucune rentabilité automatique.** Choisir une variante de travaux dans **Modifier les hypothèses**, puis saisir dans **Ajuster le bilan** les écarts entre deux situations cohérentes, avec et sans projet. Documenter les sources du scénario séparément. Les réglages de l’onglet sont temporaires. Un champ vide est inconnu, y compris si la case correspondante valait zéro dans une autre étude. La comparaison entre projets reprend le dernier état de chaque tracé. Vérifier les hypothèses avant de comparer.

## Charges directes

La longueur directe en kilomètres est multipliée par le facteur du devis (100 % au départ), puis par le coût annuel au km. Ajouter le nombre d’arrêts neufs multiplié par le supplément par arrêt. Ce sont des simulations de charges brutes avant restructuration des bus. Ne pas ajouter deux fois les installations.

| Mode | M€/km/an | M€/arrêt/an | Justification |
| --- | ---: | ---: | --- |
| Métro | 2,69 | 0 | [M13 vers Les Courtilles, bilan LOTI p. 16](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/011857-01_rapport_cle2c4ded-1.pdf#page=16) · 3,94 M€ de charges directes en 2009, pour 1,9 km. |
| Tramway | 2,19 | 0 | [T2 vers Porte de Versailles, bilan LOTI p. 11](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015101-01_rapport_2__cle794f1e.pdf#page=11) · 3,95 M€ aux prix de janvier 2010 pour 2,3 km. |
| RER et Transilien | indéterminé | 0 | Coût au km requis, devis à fournir. |

Les deux observations incluent exploitation, énergie et entretien du matériel et des installations. Le supplément par arrêt est donc nul au départ. Pour une première conversion aux prix 2025, les variations annuelles de l’[IPC Insee](https://www.insee.fr/fr/statistiques/4268033) donnent des multiplicateurs d’environ 1,296 depuis 2009 et 1,277 depuis 2010. Cette approximation assimile janvier à la moyenne annuelle. L’IPC général ne retrace pas précisément les salaires, les contrats ni les prix de traction. Un seul exemple par mode renseigne mal les écarts de fréquence, de longueur des trains, de profondeur des stations ou d’automatisation.

## Temps et demande

- Le trafic journalier saisi est un nombre de voyages simples. La simulation suppose 290 jours équivalents par an par convention, entre 1 et 366. Ce paramètre exige un calendrier et des comptages. Ni la population, ni les validations directes, ni les actifs ne permettent de le déduire.
- Sur N voyages annuels, indiquer en pourcentage du même total la part A issue de la voiture et la part X des autres flux sans comparaison, dont la demande induite. Ces groupes disjoints ne peuvent excéder 100 % ensemble. L’absence de règle du demi-surplus implique que les avantages des nouveaux usagers restent hors bilan.
- Heures annuelles = N × (1 − (A + X) / 100) × gain moyen signé en minutes / 60. Inclure les pertes et trajets inchangés dans la moyenne représentative des usagers comparables. Un gain nul est connu. Si aucun trajet n’est comparable, le terme vaut zéro. Les reports de la voiture restent exclus du temps faute de simulation routière.
- À titre de diagnostic seulement, une relation domicile-travail orientée reçoit une fois l’effectif Insee. Moyenne arithmétique des accès de la paire dont les gains sont renseignés, puis moyenne des paires pondérée par effectif. Les gains sont plafonnés à 60 min pour ce diagnostic exploratoire, les gains négatifs à zéro car l’ancien trajet reste disponible. Cette moyenne ne détermine aucun avantage annuel.

## Carbone additionnel

Le [guide du ministère sur les émissions de GES](https://www.ecologie.gouv.fr/sites/default/files/documents/Prise%20en%20compte%20des%20%C3%A9missions%20de%20gaz%20%C3%A0%20effet%20de%20serre%20dans%20les%20%C3%A9tudes%20d%E2%80%99impact.pdf#page=16) motive la distinction des postes sur le cycle de vie. Il ne valide aucun facteur propre à cette application.

| Poste | Calcul ou données à renseigner |
| --- | --- |
| Route évitée R | N × A / 100 × kilomètres routiers évités par voyage transféré × gCO₂e/voyageur-km / 10⁶. Si aucun report, R = 0. |
| Chantier C | Différence initiale en tCO₂e, y compris matériaux, fret, terrassements, gares, dépôts et fabrication initiale des rames. |
| Service S | tCO₂e/an supplémentaires à l’offre retenue, traction et gares, amont de l’énergie et restructuration des autres transports collectifs inclus. Ne pas réintégrer R. |
| Entretien M | tCO₂e/an supplémentaires d’entretien et renouvellement, réparties uniformément, sans achat initial ni double compte avec S. |
| Fin F | tCO₂e en dernière année, démantèlement et fin de vie sur le périmètre retenu. Zéro explicite si aucun écart à cet horizon. |

Le [facteur routier SNCF Voyageurs 2026](https://data.sncf.com/api/datasets/1.0/info-ges/attachments/sncf_voyageurs_methodologie_generale_infoges_v2026_definitive_pdf/#page=5) de 114 g inclut déjà 1,4 personne par voiture. Il impute des émissions moyennes et ne démontre pas la suppression effective d’un véhicule. Adapter ce facteur et la distance aux déplacements réellement évités, au covoiturage et au parc de référence. Une variation de service doit venir des trains-km, consommations et facteurs d’énergie du scénario. Aucun facteur ferroviaire par passager ne s’y ajoute. S et M peuvent être négatifs. C et F sont limités aux surcroîts ou valeurs nulles.

Gain annuel physique G = R − S − M. Bilan physique sur H ans = H × G − C − F, sans actualisation des tonnes. Un solde négatif est un surplus d’émissions. Si G est positif, le délai C / G concerne le seul chantier, avant fin de période. Sans inventaire complet, le solde de période reste indisponible. Un inventaire rempli n’est pas un inventaire vérifié. Ni la décarbonation future, ni la circulation induite sur la voirie libérée, ni l’effet foncier ne sont simulés.

## Valeurs et actualisation

Les calculs supposent des prix constants proches de 2025. Les valeurs 2023 sont multipliées par 1,02 puis 1,009 suivant l’IPC. Les coûts de travaux restent des [scénarios paramétriques](ETALONNAGE.md).

- Temps de 15,18 €/h et taux réel de 3,2 % d’après le [dossier IDFM Bus Bords de Marne, tableau 8](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/Z3gJPpbqstJ99Bpc_G_Evaluation_socio_economique.pdf#page=25), qui indique 14,75 € de 2023 pour une heure en 2030. Le taux et le montant sont des repères ajustables.
- Carbone de 263 €/tCO₂e après conversion de la valeur 2025 de 256 € de 2023 dans la [synthèse de la commission Quinet, mars 2025](https://www.strategie-plan.gouv.fr/files/files/Publications/2025/2025-03-20%20-%20Valeur%20de%20l%27action%20pour%20le%20climat/FS-2025-NS-Quinet19mars11h.pdf#page=7).

Sur H = 30 ans par convention (10 à 60 dans l’interface), r = taux réel en fraction, P = euros par tonne. Les charges et avantages sont constants, versés en fin d’année dès l’ouverture. Montants en M€.

- Facteur a = (1 − (1 + r)⁻ᴴ) / r, ou H à taux nul.
- Temps annuel T = heures × valeur horaire / 10⁶. Climat annuel K = G × P / 10⁶. Dépense initiale I = travaux + C × P / 10⁶. Dette finale actualisée D = F × P / (10⁶ × (1 + r)ᴴ).
- VAN partielle = a × (T + K − charges) − I − D. Bénéfices = a × (max(T,0) + max(K,0)). Coûts = I + D + a × (charges + max(−T,0) + max(−K,0)). B/C est le quotient des deux si le dénominateur est positif. Un flux défavorable n’apparaît qu’une fois.
- Gain minimal non négatif en minutes = max(0, (I + D) / a + charges − K) × 60 × 10⁶ / (voyages comparables × valeur horaire), si dénominateur positif. Les variantes modifient seulement le devis. TRI par dichotomie sur la VAN si le décaissement initial et le flux net constant sont positifs et si le coût terminal est nul. Sinon, aucun TRI publié.

Cette VAN ne couvre pas les coûts financiers des rames et renouvellements, la valeur résiduelle, le phasage des travaux, la montée en charge, le coût des fonds publics, la fiabilité, la sécurité, le bruit, la pollution locale, les effets de réseau, d’agglomération ou de décongestion. Les recettes tarifaires ne sont pas ajoutées aux bénéfices collectifs. Les valeurs constantes ne reproduisent pas une trajectoire tutélaire. Toute conclusion sur la rentabilité collective complète est suspendue.
