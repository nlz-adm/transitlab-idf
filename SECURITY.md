# Signaler une vulnérabilité

**Gardez les détails confidentiels.** Évitez les issues, commentaires, pull requests et branches publiques pour décrire une faille, joindre une preuve ou proposer un correctif qui la révèle.

## Obtenir un canal privé

Connectez-vous à GitHub et ouvrez [Sécurité de TransitLab](https://github.com/nlz-adm/transitlab-idf/security). Si GitHub propose **Report a vulnerability** (« Signaler une vulnérabilité »), utilisez ce formulaire privé. Transmettez-y les informations décrites ci-dessous.

**Si le bouton est absent**, recherchez une [demande de contact déjà ouverte](https://github.com/nlz-adm/transitlab-idf/issues?q=is%3Aissue%20is%3Aopen%20%22Contact%20confidentiel%22). À défaut, [ouvrez une issue vide](https://github.com/nlz-adm/transitlab-idf/issues/new/choose) avec uniquement ce titre et ce message. **Cette demande de contact est publique.**

> **Contact confidentiel**
>
> Bonjour, pourriez-vous m’indiquer comment joindre la personne responsable de la sécurité de TransitLab en privé ?

Attendez que le mainteneur indique un moyen de contact privé avant de transmettre les détails. Cette procédure suit les [consignes de GitHub pour les signalements privés](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately). La présence de ce fichier ne garantit pas que le formulaire privé soit activé.

## Périmètre

Le suivi porte en priorité sur la branche `main` et la [carte publiée](https://nlz-adm.github.io/transitlab-idf/carte-interactive-ile-de-france.html). Il inclut le traitement des imports GeoJSON, les sauvegardes dans le navigateur, les exports, les scripts de données et les automatisations du dépôt.

Pour une branche expérimentale, une ancienne révision ou une copie locale, précisez laquelle. Aucune maintenance séparée des anciennes révisions n’est annoncée. Si vous ignorez la version, indiquez simplement l’adresse de la page sans paramètres sensibles et la date de l’observation.

## Informations à envoyer en privé

- Une brève description du problème et de son impact potentiel.
- La fonctionnalité touchée, le navigateur, le système et, si possible, la révision du code.
- Les étapes minimales pour reproduire le problème avec des données fictives.
- Les pistes de correction éventuelles et vos préférences de crédit lors d’une publication.

Retirez les jetons, clés, cookies, adresses et trajets personnels des exemples. Si une clé vous appartenant a été exposée, révoquez-la auprès du fournisseur.

## Traitement proposé

Le mainteneur examine le signalement en privé, demande les précisions nécessaires et évalue les versions et usages concernés. Il coordonne ensuite la correction et sa vérification avec la personne qui a signalé le problème. Après la mise à disposition du correctif, il détermine quelles informations publier pour que les utilisateurs puissent se protéger. Aucun délai de réponse ou de correction n’est garanti.

Pour une erreur de tracé, un problème de rendu ou une suggestion sans enjeu de sécurité, utilisez les [formulaires publics](https://github.com/nlz-adm/transitlab-idf/issues/new/choose).
