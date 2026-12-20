# Momento — parcours visiteur et membre

Référence du 20 décembre 2026. À lire avec ROADMAP_PRODUCTION.md avant chaque intervention sur le parcours. La première ligne incomplète et réalisable est prioritaire. Si elle est bloquée, noter le prérequis, travailler sur une tâche indépendante et revenir au blocage. Ne cocher une étape qu’après ses contrôles. Une simulation ne valide jamais le service réel.

## Ordre de livraison

- [x] **01 · Découvrir et essayer.** Un essai court en premier ; version Musique de 3 min identifiée comme démo. Concept en trois étapes, durées et commandes en détail. Premier match : préciser son caractère éphémère, proposer le profil gratuit ou la connexion selon disponibilité, puis un autre duo ou la table. Vérifier les trois personnes sans répétition, le retour au thème et l’absence de vote réel.
- [x] **02 · Revenir connecté.** Accueil personnalisé, accès aux salons et rendez-vous, Rencontres pour les liens et invitations, profil dans l’en-tête. Pas de tour visiteur connecté. Réglages, sécurité et offres en rubriques. Vérifier la conservation des champs, l’échappement du prénom, les droits et la navigation rapide.
- [x] **03 · Réduire les détours.** Depuis le Bar, une seule fiche par thème, distinguer démos permanentes et événements datés. Sur la fiche, présenter le mode et le quota avant confirmation. Réunir réservations et calendrier sans confondre création et participation. Séparer accueil de première visite et reprise avec prochaine réservation réellement confirmée. Tester retour arrière, invitation, inscription incomplète, absence de salon et annulation.
- [ ] **04 · Confiance et inscription.** Profil progressif avec aperçu, photo facultative, préférences modifiables. Compléter le résumé confidentialité avec les coordonnées publiques validées par l’éditeur. Configurer un expéditeur autorisé avant confirmation et récupération ; tester lien expiré, réutilisation, révocation, MFA et session sur un autre appareil. Pas de récupération implicite du second facteur.
- [ ] **05 · Donner envie de revenir.** Favoris et centre de notifications pour invitations, matchs, prochains salons. Prévoir un consentement distinct et révocable pour les rappels et l’intérêt pour une soirée ou un dîner. Aucune date, inscription, réservation physique ou alerte fictive. Vérifier préférences par compte, désinscription et absence de doublons. Aucun envoi sans autorisation.
- [ ] **06 · Entrer et parler.** Table ronde avec places visibles, fiche flottante, voisins anonymes hors Premium. Appel : personne et chrono prioritaires, micro, caméra, passer, aimer, quitter, sécurité accessibles ; options en second niveau, prolongation contextuelle. Valider écran sans défilement, clavier, refus caméra, swipe, départ et révocation sur deux appareils en préproduction. Ordonnanceur et jetons limités au binôme obligatoires.
- [ ] **07 · Musique et affinités.** Tester le lecteur avec un vrai compte autorisé. Un titre choisi sur 20, priorité à celui partagé par le binôme. Comparaison consentie avant le choix, compteur sans identité en gratuit, accès contrôlé côté serveur en Premium. Tester retrait du consentement, changement de pair, blocage, expiration et absence de fuite des bibliothèques. Ne pas déduire une compatibilité réelle de la démo.
- [ ] **08 · Après le duo.** Relier choix privés, matchs, récapitulatif, messagerie réciproque et deuxième rendez-vous à Rencontres. Vérifier refus, silence, consentement réciproque, blocage immédiat, signalement et reconnexion. Ne jamais enregistrer les matchs du tour visiteur.
- [ ] **09 · Premium et ouverture.** Offres contextuelles sans quitter le duo, récapitulatif avant engagement. Vérifier le retour au salon, les droits serveur, webhooks signés et idempotents, rejets et remboursements en test. Puis charge progressive, supervision, restauration et validation des conditions avant décision d’ouverture séparée. Aucun paiement réel par cette feuille de route.

## Revue du 20 décembre — état par parcours

03 est vérifié sur l’interface et en simulation locale. L’accueil ne parcourt que la première page, soit douze réservations maximum. Si les douze sont en attente et que la suite existe, il renvoie vers l’agenda complet sans conclure à l’absence de place. La fiche et l’export relisent le statut. Le fichier calendrier est une copie privée ponctuelle, sans alarme, identifiant du salon, participant ni URL d’invitation. L’utilisateur doit actualiser son calendrier en cas de changement.

| Étape | Acquis | Critère encore ouvert |
| --- | --- | --- |
| 04 | Aperçu du prénom, de l’âge et de la ville à la saisie ; retour à la destination après profil incomplet. | Coordonnées publiques de l’éditeur et expéditeur vérifié. Tester la récupération sans affaiblir la MFA. |
| 05 | Favoris de thèmes pour la visite ; demandes et invitations du compte à la demande ; agenda local. | Alertes facultatives, consentement et retrait, notification de match réel. Aucune inscription implicite. |
| 06–07 | Répétition : test facultatif avant entrée, niveau et cadrage, choix des sources repris sur activation manuelle dans le duo, vérifiés en simulation. Pilote local : arrêt de l’affichage des affinités à échéance, refus des réponses tardives. | Environnement de préproduction isolé, deux appareils, compte Spotify autorisé, tests de lecture et coupure médias. |
| 08 | Contrat SQL isolé de messagerie après deux votes et deux accords explicites ; lecture par 12, retrait de consentement, blocage, signalement et envoi idempotents, export personnel et effacement du texte sans restauration par rejeu. | Avant tout raccordement : durée de conservation, traitement par la modération, intégration à l’export du compte, conformité et essais avec deux sessions en préproduction. Aucun message accessible via Pages. |
| 09 | Revue des tests existants de signature, rejouabilité et remboursements du laboratoire historique. | Le laboratoire ne valide pas les droits Supabase. Vérifier bout en bout les webhooks du nouvel adaptateur, la charge, les alertes et un exercice de restauration. |

Prochaine reprise : étape 04 si expéditeur et coordonnées disponibles ; sinon poursuivre la modération et l’interface de messagerie de l’étape 08 en base isolée. Ne jamais appliquer le SQL de development/thematic au projet hébergé.

## Contrôle à chaque livraison

1. Vérifier le dernier main et relire les règles du dépôt. Préserver les données existantes et les accès. Pas de fixture hébergée.
2. Tester les routes touchées, visiteur, membre gratuit et Premium selon le cas, clavier et largeurs 320, 390 et 1280 px. Respecter les animations réduites. Relever les erreurs, les écrans sans issue et le défilement horizontal.
3. Exécuter pnpm test puis pnpm run build:pages. Documenter les résultats, les limites et la prochaine ligne dans ROADMAP_PRODUCTION.md. Publier sans force avec contrôle de concurrence ; vérifier le commit Cloudflare et le contenu servi.
4. Suivre le parcours essai → premier choix → ouverture de l’inscription → profil complété. Mesurer d’abord en test ; pas de collecte nominative ni d’instrumentation de production sans revue. Distinguer clic sur une offre et achat confirmé.
