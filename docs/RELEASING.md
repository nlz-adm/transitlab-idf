# Préparer une version de TransitLab

[Feuille de route](ROADMAP.md) · [Historique](../CHANGELOG.md) · [Brouillon v0.1.0](releases/v0.1.0.md) · [GitHub Releases](https://github.com/nlz-adm/transitlab-idf/releases)

Une version associe une révision du code et des données à une note destinée aux utilisateurs. Le site GitHub Pages suit sa propre publication. Son contenu peut changer après la création d’un tag.

## Choisir un numéro

Convention proposée pour la phase de développement initial, inspirée de la [gestion sémantique de version](https://semver.org/lang/fr/). Le préfixe `v` fait partie du tag Git.

| Exemple | Quand l’utiliser |
| --- | --- |
| `v0.1.0` | Première référence publiée de la carte. |
| `v0.1.1` | Correction compatible, par exemple un défaut d’alignement ou une erreur de données affectant la lecture du réseau. |
| `v0.2.0-beta.1` | Version d’essai identifiée comme préversion sur GitHub. Donner le scénario à essayer et les limites connues. |
| `v0.2.0` | Nouvelle fonctionnalité ou évolution du format de sauvegarde pendant la phase 0.x. Décrire toute rupture de compatibilité et le chemin de migration. |
| `v1.0.0` | À envisager lorsque le format des projets, les garanties de compatibilité et la procédure de mise à jour sont définis et vérifiés. |

Un rafraîchissement hebdomadaire des tracés peut rester dans l’historique des données. Publier une version lorsqu’un changement mérite une annonce pour les utilisateurs ou les projets qui réutilisent les fichiers.

## Préparer le brouillon

1. **Délimiter le contenu.** Relever le commit cible sur `main` et le tag précédent, s’il existe. Comparer les changements intégrés depuis ce tag. Pour la première version, partir de la première publication du site. Écarter les PR encore ouvertes et les fonctions de branches expérimentales.
2. **Écrire les notes.** Créer un fichier dans [releases/](releases/) en reprenant la structure de la première version. Résumer les nouveautés par usage, les corrections, les données avec leur date et leur attribution, les effets sur les projets locaux et les limites connues. Utiliser des liens absolus pour le texte destiné à GitHub Releases.
3. **Vérifier les sources.** Contrôler les fichiers effectivement présents dans la révision retenue, y compris les mises à jour automatiques, avec [l’inventaire](DATA_SOURCES.md) et les [mentions tierces](../THIRD_PARTY_NOTICES.md). Une date de commit n’est pas le millésime d’une couche.
4. **Préparer l’historique.** Relier le brouillon à la rubrique « En préparation » du [journal](../CHANGELOG.md). Garder les travaux futurs dans la [feuille de route](ROADMAP.md).

## Examiner la révision candidate

- [ ] Les contrôles de code, de données et de rendu ont réussi sur la révision visée. Reporter le lien vers l’exécution dans la PR de préparation.
- [ ] Le site permet d’ouvrir la carte, de rechercher une gare et de dessiner une ligne avec une correspondance.
- [ ] Un export GeoJSON est relu dans un profil distinct sans effacer l’original. Les éventuelles pertes d’information sont décrites, y compris pour les embranchements.
- [ ] Les aperçus et les exports PNG, SVG et PDF correspondent au projet. Les changements de cache et les effets sur les projets enregistrés sont documentés.
- [ ] Les crédits et les conditions de réutilisation correspondent aux fichiers diffusés. Les captures et pièces jointes ne contiennent ni données privées ni clés.
- [ ] La page de publication affiche le bon numéro et la bonne cible. Si `main` a avancé, réexaminer les différences avant de valider la version.

## Utiliser GitHub Releases

Ouvrir [GitHub Releases](https://github.com/nlz-adm/transitlab-idf/releases) avec un compte disposant des droits d’écriture. Si un brouillon existe déjà, ouvrir sa page de modification et comparer son contenu aux notes du dépôt. Les deux copies ne se synchronisent pas automatiquement.

Pour une nouvelle version sans brouillon, choisir [Nouvelle version](https://github.com/nlz-adm/transitlab-idf/releases/new), préciser le tag et la révision cible, puis renseigner le titre et les notes. Pour un essai, sélectionner **Pre-release**. Utiliser **Save draft** pour conserver le brouillon. Si le tag est nouveau, GitHub le créera lors de la publication.

La [configuration des notes automatiques](../.github/release.yml) regroupe les PR fusionnées selon leurs étiquettes. La dernière rubrique récupère les PR sans catégorie. **Generate release notes** fournit un point de départ. Ajouter les changements directs de données, les migrations et les limites qui ne figurent pas dans les PR. Conserver une copie du texte rédigé avant de générer des notes.

Après validation, publier depuis le brouillon. Relier ensuite le tag et sa date réelle à l’historique, retirer la mention de brouillon dans la documentation et actualiser la feuille de route. Conserver les tags publiés. Si une correction est nécessaire, préparer une nouvelle révision avec son propre numéro.

Voir les guides GitHub sur la [gestion des versions](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository) et les [notes générées automatiquement](https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes).
