# Bêta 11 · audit des sources de mobilité

[Protocole](PROTOCOLE_BETA11.md) · [Résultats et décisions](AUDIT_BETA11.md) · [Manifeste des entrées V10](../tools/beta10/idf.json) · [Empreintes des intermédiaires repris](../tools/beta11/inputs.json)

Les sources ont été examinées pour une question précise. Peut-on observer le nombre de personnes qui prennent telle ligne, à telle station, pour tel motif, au départ de tel quartier ? Les fichiers chargés ici en décrivent des dimensions différentes. Les réunir par proximité ne crée pas une observation commune.

## Données effectivement traitées

| Producteur et accès | Unité, date et licence | Usage, qualité et possibilités de contrôle |
| --- | --- | --- |
| [Insee, mobilités professionnelles 2023](https://www.insee.fr/fr/statistiques/8998300) | Actifs occupés, commune ou arrondissement municipal, RP 2023 publié le 25 juin 2026, géographie 2026. Licence Ouverte 2.0. | Volumes dirigés, pas de fréquence effective de travail, de gare ou d’heure. Les flux de moins de 200 sont fragiles. Contrôler les totaux de départ, d’arrivée et le volume conservé. La cohérence avec [MOBPRO](https://www.insee.fr/fr/statistiques/9004795) vérifie une agrégation du même recensement. Elle ne valide pas les trajets. |
| [Insee, mobilités scolaires 2023](https://www.insee.fr/fr/statistiques/8998322) · [CSV](https://www.insee.fr/fr/statistiques/fichier/8998322/base-flux-mobilite-domicile-lieu-etude-2023_csv.zip) | Population scolarisée de 2 ans ou plus, commune ou arrondissement, RP 2023, publication du 25 juin 2026, géographie 2026. [Licence Ouverte 2.0](https://www.insee.fr/fr/information/2008466?page=copyright.htm). | Champ `NBFLUX_C23_SCOL02P`. Sensibilité aux études sur les seuls flux interzones internes à la région. Les très petits flux et la diversité des âges limitent l’interprétation. Ni établissement, ni station, ni titre validé. Un étudiant peut travailler. Le total additionné n’est pas un décompte de personnes distinctes. |
| [Population infracommunale Insee et périmètres Insee–IGN](DATA_SOURCES.md#population-par-iris) | Habitants 2022, polygones IRIS 2024, Licence Ouverte 2.0. | Répartition au lieu de résidence. Contrôler la somme par zone, la couverture et le poids des points non raccordés. Aucun lien individuel avec un lieu de travail. Réutiliser ces poids à destination constitue une hypothèse volontairement fragile. |
| © [Contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright) via [Geofabrik](https://download.geofabrik.de/europe/france/ile-de-france/index.html) et [hydrographie](DATA_SOURCES.md#hydrographie) | Nœuds, chemins et obstacles de janvier 2026, hydrographie simplifiée d’octobre 2026. ODbL 1.0. | Déterminer la distance à pied sur le graphe orienté. Des restrictions, obstacles et temps de franchissement manquent. Un relevé de terrain indépendant est nécessaire pour valider des durées. |
| Île-de-France Mobilités, [horaires GTFS](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm) et [gares](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/emplacement-des-gares-idf) | Arrêt, course et seconde pour le service du 5 janvier 2027, export du 23 décembre 2026 sous Licence Mobilité. Référentiel du 21 décembre 2026, ligne et zone, Licence Ouverte 2.0. | Vérifier les correspondances, les identifiants et la conservation des arrivées de V10. Un horaire théorique postérieur à la cible ne reconstitue pas l’offre effectivement réalisée en 2025. Les minima GTFS utilisés par le calcul ne peuvent pas servir de référence indépendante. |
| Île-de-France Mobilités, [historique des validations ferrées 2015–2025](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/histo-validations-reseau-ferre) | Quatre trimestres 2025 de l’archive historique, volumes par jour et code d’arrêt, profils par heure et catégorie de jour. ODbL. [Licences IDFM](https://prim.iledefrance-mobilites.fr/fr/licences). | Cible externe au routage. Somme des titres par jour, puis médiane sur les seuls jours renseignés. Les profils horaires viennent de la même archive. Leur rôle est descriptif. Une validation ne fournit ni destination, ni parcours, ni correspondances complètes, ni motif. Les coupures de service et la validation partielle peuvent aussi peser. |

## Sources supplémentaires vérifiées sur catalogue

L’accès public à une fiche ne garantit pas l’accès au fichier individuel. Aucune source du tableau suivant ne sert de cible dans le calcul.

| Source et accès | Résolution, licence et limite | Utilité envisageable et contrôle requis |
| --- | --- | --- |
| Insee, [établissements Sirene](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) et [géolocalisation statistique](https://www.data.gouv.fr/datasets/geolocalisation-des-etablissements-du-repertoire-sirene-pour-les-etudes-statistiques) | SIRET, point, IRIS, indicateur de qualité. Stock géolocalisé mensuel. Licence Ouverte 2.0. Les tranches d’effectifs ne sont pas un comptage exact, certaines informations manquent. L’adresse administrative peut différer du site de travail. | Permettrait un contrôle local de la concentration des activités. Examiner d’abord les établissements dominants et les absences de tranche. Une contrainte de total communal ne valide jamais la distribution entre IRIS. Il faudrait des comptages locaux distincts à une date comparable. |
| Insee, [Flores](https://www.insee.fr/fr/information/4996967) et [accès aux comptages de postes par le CASD](https://www.casd.eu/source/fichier-localise-des-remunerations-et-de-lemploi-salarie-comptages-de-postes/) | Établissement et emploi salarié, millésimes annuels. Microdonnées sous accès encadré par le secret statistique. Aucune licence ouverte supposée pour ce niveau de détail. | Un contrôle agrégé autorisé pourrait tester une ventilation des emplois salariés. Champ différent des actifs occupés, emploi non salarié et jours de présence à traiter séparément. Non accessible à cette chaîne ouverte. |
| SDES, [enquête mobilité des personnes 2018–2019](https://www.data.gouv.fr/datasets/donnees-detaillees-de-lenquete-mobilite-des-personnes-2018-2019) et [notice d’anonymisation](https://www.statistiques.developpement-durable.gouv.fr/media/5050/download?inline=#page=1) | Individu et déplacement, motifs, horaires, modes, zonages larges dans les tables publiques, sans identifiant communal ou départemental exploitable pour les trajets. Licence Ouverte 2.0. Enquête nationale antérieure à la crise sanitaire. | Permet d’étudier les motifs et les chaînes de déplacements au niveau compatible avec le plan de sondage. Ne fournit pas une part de motif fiable pour chacun des quatre sites. |
| Île-de-France Mobilités, [premiers résultats de l’EGT H2020](https://www.iledefrance-mobilites.fr/medias/portail-idfm/28371be1-5940-44f0-a657-c31dda354055_RAPPORT-BAILLY_POUR_ANNEE_2018_DIGITAL.pdf#page=7) | Indicateurs franciliens de mobilité quotidienne en 2018. Rapport public, aucune autorisation de réutilisation de microdonnées déduite du rapport. | Ordres de grandeur par mode et motif. Une tabulation autorisée par secteur, motif et heure avec effectifs d’enquête permettrait de contrôler les hypothèses à cette échelle. Impossible de valider des parcours individuels par station avec le seul rapport. |
| Institut Paris Region, [enquête Mobilité par GPS](https://www.institutparisregion.fr/mobilite-et-transports/deplacements/enquete-regionale-sur-la-mobilite-des-franciliens/) | Entre octobre 2022 et avril 2023, 3 337 résidents de 16 à 80 ans suivis pendant sept jours. Résultats agrégés publics, accès aux traces et licence de réutilisation des microdonnées non établis. | Contrôle d’ordres de grandeur régionaux sur les motifs et les trajets internes. Les visiteurs et les plus jeunes sont hors champ. Les résultats publiés ne permettent pas d’identifier la station d’entrée de chaque déplacement. Les pourcentages tous modes ne sont pas transposés au métro. |
| [IDFM, profils horaires du premier trimestre 2026](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-profils-horaires-par-jour-type-1er-trimestre) | Arrêt, type de jour, tranche horaire, trimestre. ODbL sur cette fiche. | Contrôle de stabilité temporelle d’un profil une fois le modèle figé. Les mêmes stations restent dépendantes dans le temps. Les comptages 2026 déjà consultés dans l’audit 9 ne deviennent pas des témoins neufs. |

## Contrôle des pondérations géographiques

Source : Insee, activité des résidents 2022 et quartiers du Grand Paris Express, mises à jour du 16 octobre 2025 et du 24 septembre 2026. Calculs de TransitLab IDF.

**Vérification descriptive postérieure à la comparaison.** Les deux sources ci-dessous restent hors du moteur. Aucune entrée observée en station n’est lue par [ce contrôle](../tools/beta11/geography.py). Les tableaux vérifient la plausibilité des hypothèses et ne départagent pas les modèles de fréquentation.

### Les habitants indiquent-ils où se trouvent les actifs ?

L’Insee diffuse l’[activité des résidents en 2022](https://www.insee.fr/fr/statistiques/8647006) par IRIS, géographie du 1ᵉʳ janvier 2024, publication du 16 octobre 2025 sous [Licence Ouverte 2.0](https://www.insee.fr/fr/information/2008466?page=copyright.htm). Cette édition correspond à l’année et aux mailles des populations de V10. L’[édition 2023](https://www.insee.fr/fr/statistiques/9040859) utilise le découpage 2025 et un autre format. Les 522 codes des dix territoires concordent en 2022, y compris les neuf mailles sans habitant. Les distributions sont comparées avant raccordement au graphe.

Dans chaque zone, former les parts par IRIS dans trois totaux distincts. Comparer la part des habitants `p` à celle des actifs occupés de 15 ans ou plus `q` (P22_ACTOCC15P), puis à celle des actifs du même âge déclarant les transports collectifs comme mode principal pour se rendre au travail (C22_ACTOCC15P_TCOM). La distance en variation totale vaut `50 × Σ |pᵢ − qᵢ|` en pourcentage si les parts somment à un. Elle mesure la fraction minimale du poids qu’il faudrait déplacer entre IRIS pour faire coïncider les deux distributions.

| Zone | IRIS | Habités | Écart aux actifs occupés | Écart aux actifs en transports collectifs |
| --- | ---: | ---: | ---: | ---: |
| Paris 11ᵉ | 63 | 63 | 3,53 % | 6,29 % |
| Paris 13ᵉ | 73 | 71 | 4,51 % | 7,38 % |
| Paris 14ᵉ | 59 | 59 | 5,39 % | 7,15 % |
| Paris 16ᵉ | 83 | 79 | 3,03 % | 7,41 % |
| Paris 19ᵉ | 75 | 72 | 5,38 % | 6,76 % |
| Paris 20ᵉ | 73 | 73 | 6,12 % | 6,54 % |
| Boulogne-Billancourt | 42 | 42 | 3,51 % | 7,36 % |
| Bobigny | 19 | 19 | 4,61 % | 8,73 % |
| La Courneuve | 14 | 14 | 4,84 % | 7,21 % |
| Villejuif | 21 | 21 | 5,32 % | 8,74 % |

Ces distributions du recensement comportent des incertitudes de sondage, notamment pour l’exploitation complémentaire du mode de transport. Elles incluent aussi les actifs qui travaillent dans leur zone et ceux qui quittent la région. Les parts diffèrent de 3,0 à 6,1 % pour les actifs occupés et de 6,3 à 8,7 % pour les actifs en transports collectifs. Aucune de ces distances ne borne l’erreur par station. Même un petit déplacement du poids peut changer le meilleur itinéraire. Les [enquêtes annuelles du recensement](https://www.insee.fr/fr/information/2383265) entrant dans les millésimes 2022 et 2023 se recoupent. Ces marges ne sont donc pas des témoins indépendants.

### Peut-on localiser les emplois à partir des résidences ?

Dans le [dossier Insee du 24 septembre 2026](https://www.insee.fr/fr/statistiques/8687967), le tableau complémentaire du [classeur](https://www.insee.fr/fr/statistiques/fichier/8687967/FST2026_D2.xlsx) publie des agrégats du RP 2022 et de Flores 2022, sous Licence Ouverte 2.0. Pour les trois pôles homonymes des sites examinés, diviser les emplois salariés au 31 décembre par la population et multiplier par cent. Les comptes d’emploi excluent les salariés des particuliers employeurs, les intérimaires et la défense. Les valeurs d’emploi du tableau complémentaire sont plus précises que les valeurs arrondies de la figure 3.

| Quartier du Grand Paris Express à 800 m | Habitants | Emplois salariés | Emplois salariés pour 100 habitants |
| --- | ---: | ---: | ---: |
| Bobigny – Pablo Picasso | 23 000 | 26 198 | 113,9 |
| Pont de Sèvres | 23 940 | 34 256 | 143,1 |
| Villejuif – Louis Aragon | 26 700 | 9 543 | 35,7 |

Un quartier de gare peut chevaucher plusieurs communes et d’autres quartiers. Son centre est celui du projet Grand Paris Express. Il ne se superpose pas nécessairement à l’accès actuel du métro. La Courneuve Six Routes a été exclue car elle est distincte de La Courneuve 8 Mai 1945. Les valeurs ne sont ni additionnées ni attribuées à une phase historique.

Le nombre d’emplois salariés pour cent habitants varie d’un facteur quatre entre deux de ces quartiers. Cette observation motive un contrôle des destinations. Elle ne réfute pas à elle seule une proportionnalité **à l’intérieur** de chaque commune, car les totaux d’emplois varient déjà entre communes. Un contrôle plus fort exige des périmètres identiques, des effectifs par lieu de travail et des observations distinctes des données utilisées pour construire la répartition. Arrêt ici, sans changement de poids. [Résultats et empreintes](../tools/beta11/geography.json) · [Reproduction](REPRODUCTION_BETA11.md).

## Ce qu’on peut identifier

Des poids de population conservés, une variation de desserte et un écart entre volumes simulés et entrées comptées sont vérifiables. Au contraire, deux répartitions domicile–travail différentes à l’intérieur des mêmes zones peuvent présenter exactement les mêmes marges communales. Plusieurs chemins peuvent produire les mêmes volumes à l’entrée. Aucune optimisation sur ces seules marges ne détermine alors les adresses, les itinéraires et les motifs réels.

L’observation la plus utile pour départager les hypothèses serait un échantillon de trajets documentant ensemble secteur d’origine, secteur de destination, motif, heure, station d’entrée et lignes empruntées, avec pondérations et effectifs suffisants. Une enquête agrégée respectant la confidentialité pourrait aussi répondre à une partie de ces questions. L’audit n’a pas identifié de fichier public couvrant conjointement ces champs pour les stations étudiées. Cela ne préjuge pas des données internes des opérateurs.

Les licences des données s’appliquent séparément de celle du code. Les contrôles et les sorties conservent les millésimes et les attributions. Les diagnostics n’exposent aucune microdonnée.
