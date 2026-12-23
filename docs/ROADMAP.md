# Feuille de route de TransitLab Île-de-France

[Carte publique](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html) · [Historique](../CHANGELOG.md) · [Préparer une version](RELEASING.md) · [Contribuer](../CONTRIBUTING.md)

État au 23 décembre 2026. **La première priorité est de pouvoir retrouver une ligne après un changement de navigateur.** La suite du travail porte sur la qualité des données, puis sur la carte 3D et les estimations de position. Les jalons indiquent un ordre proposé. Les dates dépendent des résultats et des retours.

## v0.1.0 · Première version de référence

**En préparation** · [Notes proposées](releases/v0.1.0.md)

La [carte déjà en ligne](https://github.com/nlz-adm/transitlab-idf/tree/3c23736c789e1dbfb5a5b489bbed85fb8039e38e) permet de comparer le réseau ferré aux projets du Grand Paris Express, de dessiner une ligne et d’en exporter le tracé ou le plan. Avant d’annoncer la version, il reste à relier la publication à une révision précise et à décrire ses limites.

| Travail | Condition pour clôturer le point |
| --- | --- |
| [Documentation et participation · nº 10](https://github.com/nlz-adm/transitlab-idf/pull/10) | Le README mène aux sources, aux licences, au guide de contribution et au canal de sécurité. Les modèles d’issues sont accessibles sur GitHub. |
| [Sécurité et CI · nº 11](https://github.com/nlz-adm/transitlab-idf/pull/11) | La CI valide la révision retenue et les contributions sont contrôlées en lecture seule. La tâche de publication des tracés reste réservée à `main`. |
| Éditeur et fichiers | Une personne peut créer une ligne simple, exporter ses arrêts et les retrouver dans un autre profil. Les limites des embranchements et des deux exports GeoJSON sont visibles avant le transfert. |
| Données et droits | Les millésimes des couches figurent dans les notes. Les droits encore incertains sur les fichiers à redistribuer sont traités avant la diffusion de l’archive. |

## v0.2.0 · Conserver et échanger les projets

**Prochain jalon proposé.** Cas de référence : une ligne de tramway avec trois arrêts, une correspondance et un embranchement depuis l’arrêt du milieu.

1. Décrire le format de sauvegarde et distinguer l’export cartographique de la sauvegarde complète.
2. Conserver l’ordre, les noms, le mode, la couleur, les correspondances et le point de départ de chaque branche. Signaler une donnée que l’importeur ne sait pas préserver avant de modifier le projet.
3. Relire les fichiers déjà exportés et documenter les limites des anciennes versions. Une information absente d’un fichier ancien ne peut pas être reconstituée automatiquement.

**Critère de sortie** — Dans un profil vierge, le cas de référence retrouve le même parcours et le même embranchement après export et réimport. Une ancienne ligne simple reste lisible et un fichier invalide laisse les projets existants intacts.

## Qualité des données · À chaque version

- **Gares.** Examiner les 30 points qui restent à rapprocher après [comparaison à précision égale](DATA_SOURCES.md#réseau-embarqué-et-arrêts), en commençant par [Arcueil-Cachan](https://github.com/nlz-adm/transitlab-idf/issues/13). Distinguer renommage, déplacement et changement de desserte. Associer une source datée à chaque correction.
- **Population.** Comparer les codes des 5 264 IRIS embarqués à ceux de la publication régionale de 5 265 objets. Documenter les écarts de millésime et les éventuelles zones sans population.
- **Droits de réutilisation.** Retrouver les fichiers d’origine des gares et des établissements, les conditions des tracés métropolitains, des fonds de plan et des pictogrammes. Mettre à jour [l’inventaire](DATA_SOURCES.md) et les [mentions tierces](../THIRD_PARTY_NOTICES.md).

Ces écarts sont des points à examiner. Aucun déplacement de station ni ajout de polygone ne se déduit du seul décompte.

## Carte 3D et suivi des rames · En expérimentation

La [branche expérimentale](https://github.com/nlz-adm/transitlab-idf/tree/codex/refresh-leaflet-interface) contient des travaux distincts de la première version. Chacun pourra rejoindre la carte indépendamment.

| Chantier | Avant de proposer une intégration |
| --- | --- |
| Vue inclinée et grandes gares | Documenter la source et les droits des volumes de bâtiments. Vérifier la lisibilité des correspondances en vue inclinée et le retour à la carte 2D quand le rendu 3D est indisponible. |
| Fluidité | Comparer les mêmes déplacements sur ordinateur et mobile, notamment autour des grandes gares. Publier le scénario, les appareils et les mesures avant et après. |
| Rames miniatures | Vérifier le sens de parcours, les embranchements et le choix des modèles par ligne. Préciser quand le matériel roulant est représentatif et non identifié pour la course. |
| Estimations PRIM | Indiquer la source, la fraîcheur et le caractère estimé des positions. Gérer les annonces périmées, l’absence de données et les quotas. Vérifier les licences et la gestion des clés avant une diffusion publique. |

## Participer

Les [premières contributions](../CONTRIBUTING.md#faire-une-première-contribution) portent sur le nom d’une gare, la navigation au clavier et les exports. Les [exemples](../examples/README.md) permettent d’essayer la carte sans données personnelles et de comparer un réseau à un export IDFM.

Lors de chaque publication, déplacer les travaux livrés dans l’[historique](../CHANGELOG.md), puis réexaminer les priorités à partir des problèmes reproduits et des retours des utilisateurs.
