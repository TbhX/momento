# Supabase dans Momento

Migration 30 : 20270102102607_theme_picks appliquée et archivée. Ne pas rejouer. Choix facultatifs liés à la présence dans private.theme_lobby, sans historique de goûts. Le wrapper public.theme_picks_action est INVOKER, l’implémentation privée vérifie les clés et conserve les contrôles de session, blocage et table. L’ancien contrat reste utilisable sans choix.

Migration 29 : 20270101192124_private_theme_calls appliquée et archivée. Ne pas rejouer. Essai privé existant limité aux deux visites de la même table thématique, contrôles administrateur et MFA conservés. Les salons locaux temporaires ne sont pas inclus.

Migration 27 : 20261229085346_local_map_circles appliquée et archivée. Ne pas rejouer. Salons locaux temporaires, sans ouverture des admissions, des ventes ou des médias.

Migration 26 : 20261229082908_remove_table_greetings appliquée et archivée. Les trois fonctions privées de présence refusent les anciennes phrases et ne les renvoient plus. Colonne historique laissée en place, sans suppression de données. Ne pas rejouer.

Migration 25 : 20261228070916_private_zone_choices appliquée et archivée. Choix temporaires liés au ticket privé, sans droit de rencontre. Ne pas rejouer.

Migration 24 : 20261228061624_private_device_checks appliquée et archivée, ne pas rejouer. Signalisation privée, deux visites seulement, administrateur vérifié en AAL2, environnement de test et admissions fermées. Aucun droit média pour le service public.

Migration 23 : 20261227194123_zone_tables appliquée et archivée, ne pas rejouer. Placement par format et portée réciproque de tous les membres. Les tables de zone ne créent ni admission ni droit média.

Migration 22 : `20261227090512_zone_radar` appliquée et archivée, ne pas rejouer. Centre de rendez-vous choisi et rayon réciproque, sans GPS. Les autorisations de photo tiennent compte de la portée des deux membres. Contrôles SQL : accès anonyme et lecture directe membre refusés, RLS maintenue. Advisors : 17 tables RLS sans politique (INFO) et protection des mots de passe compromis désactivée (WARN).

Migration 21 : `20261226141013_table_greetings` appliquée et archivée. Message prédéfini lié à la visite active, avec les mêmes restrictions de visibilité que le prénom.

Migration 20 : `20261226133643_theme_portraits` appliquée et archivée, ne pas rejouer. Placement par numéro croissant et consultation des portraits sur demande pour les membres Premium présents à la même table. Droits relus ; catégories des advisors sécurité inchangées.

Migration 19 : `20261226075350_theme_tables` appliquée et archivée, ne pas rejouer. Placement sous verrou transactionnel par thème et capacité, sélection de table vérifiée côté serveur. Les paramètres de rencontre restent fermés.

Migration 18 : `20261226074520_theme_lobby` appliquée et archivée, ne pas rejouer. Table privée RLS sans accès direct membre, RPC INVOKER réservé aux membres avec contrôle de session, blocages et budget communautaire. Présence temporaire distincte des admissions. Les catégories des advisors sécurité restent RLS sans politique et protection des mots de passe compromis désactivée.

La migration additive `20261117202651_joined_rooms_page` est appliquée et archivée : 17 migrations au 17 novembre 2026. Ne pas la rejouer sur le projet hébergé. Déclaratif `98_joined_rooms.sql` : lecture des propres réservations à venir, par pages de 12, Auth/session et visibilité imposées ; wrapper public INVOKER réservé aux membres. Delta rejoué localement sur déclarations et historique ; permissions et RLS relues après application.

Supabase est utilisé pour les comptes Auth, profils et consentements, médias privés, catalogue des salons, relations, invitations, blocages et signalements. Les services non raccordés restent fermés et la démonstration est présentée comme telle.

Le schéma déclaratif et les migrations versionnées se trouvent dans `supabase/`. Les derniers ajouts couvrent les accords de prolongation et les salons créés par les membres, avec tables privées et droits séparés. Les contrôles d’accès entre comptes et la révocation des sessions demeurent requis.

Le site suit désormais les réglages Auth natifs pour l’e-mail et la création de nouveaux comptes. La fermeture des inscriptions doit préserver la connexion existante. Le mode simple sans confirmation d’adresse est choisi pour démarrer ; aucune récupération par e-mail n’est proposée. Google et SMS restent reportés.

Les paramètres sensibles sont configurés dans les services et conservés dans le suivi privé. Ne copier aucune clé ou donnée personnelle dans ce dépôt public. Vérifier le projet cible dans ce suivi avant toute opération distante.

318 tests locaux et build Pages réussis pour la livraison des salons personnalisables. La lecture réelle d’Auth confirme que l’inscription simple est autorisée ; vérifier ensuite le formulaire effectivement publié. Les essais SQL et API des livraisons précédentes sont distincts. Les appels, admissions et ventes restent fermés.

## Salons créés par les membres

Les schémas `60_hosted_rooms.sql` et `70_community_directory.sql` ajoutent les brouillons, liens, réservations et droits de publication privés, ainsi que les répertoires paginés. Le drapeau de publication est désactivé par défaut, indépendant des autorisations d’appels et de paiement. Les nouveaux droits `room_host` ne peuvent venir du navigateur ; le versement après achat reste à relier aux webhooks avant toute vente. Les tests `hosted-rooms.test.mjs` rejouent les règles sur le schéma déclaré et l’historique des migrations, uniquement en local. Voir `PRICING_AND_CAPACITY.md` pour les règles et limites.

### Publication réservée aux tests administrateur

`80_admin_test_rooms.sql` ajoute une publication dédiée, liée à Auth, au rôle privé admin activé et à l’environnement de test. Les salons concernés portent `is_test`, sont accessibles par lien uniquement et ne consomment aucun crédit ni création Premium incluse. La fonction d’admission les refuse systématiquement. Les participants peuvent vérifier des réservations explicitement marquées comme tests ; aucun token média n’est créé. Les tests rejouent aussi la révocation du rôle et de la session, la propriété, l’idempotence et la fermeture des publications ordinaires. Les tables privées gardent RLS et aucun accès direct membre.

### Photos des salons

`90_salon_photos.sql` ajoute une fonction privée de résolution liée à la session et au Premium natif, exposée par un wrapper SECURITY INVOKER. Elle vérifie salon visible, présence active, compte actif et blocages, et limite les lectures. L’image n’est téléchargée via le serveur que si ce contrôle retourne une référence autorisée. Les vignettes gratuites sont un fichier neutre, sans copie de la photo nette. Aucun droit sur Storage n’est ajouté aux membres. Les tests rejouent le schéma et l’historique dans des bases isolées.

### Places et présences

`95_room_capacity.sql` fournit des agrégats par lots bornés de salons découvrables. Les confirmations et l’attente viennent des réservations privées ; les présents viennent des présences actives récentes. Les inscrits attendus sont les confirmations restantes sans présence. Les anciens formats sans réservation équilibrée retournent des quotas inconnus plutôt que des nombres inventés. La session, le profil et le budget de lecture sont vérifiés au RPC membre. Les contrôles de réservation et d’admission restent distincts des compteurs, qui n’accordent aucun accès. L’interface relit ces indicateurs toutes les dix secondes uniquement pendant la consultation, sans abonnement Realtime public aux tables privées.

### Double authentification et administration

La déclaration de session exige AAL2 dès qu’un facteur natif est vérifié. Les politiques restrictives existantes protègent donc aussi la Data API directe. L’administration et la modération exigent toujours un facteur actif, y compris pour le laboratoire et la publication de test. La migration remplace seulement les contrôles de session/administration et ajoute un wrapper INVOKER borné pour le laboratoire ; aucun accès membre aux tables Auth n’est ajouté.

Le delta est rejoué sur les déclarations et l’historique en bases locales isolées, puis archivé sous sa version réellement attribuée. Les lectures distantes confirment les gardes, les droits du wrapper et RLS ; les autorisations de rencontres, de publication ordinaire et de prolongation restent fermées. Aucun facteur n’est créé sur le compte du propriétaire : il doit associer sa propre application depuis Sécurité du compte. Les appels réels et la récupération de facteur perdu ne sont pas validés par ces tests.

### Aperçu des participants réduit

La fonction native d’aperçu ne retourne plus les valeurs d’âge, ville ou profession : les colonnes historiques sont conservées à null pour compatibilité. Le Worker ne transmet que l’identifiant technique nécessaire aux actions autorisées et le prénom. Le changement ne touche ni les rôles, ni la découverte, ni les budgets, ni le contrôle de session. Le delta du déclaratif est rejoué deux fois sur les déclarations et l’historique isolés avant application, puis archivé sous la version native attribuée ; RLS et droits sont relus. Aucun participant de test n’est créé dans le projet hébergé.

### Préparation d’un binôme

`96_call_readiness.sql` ajoute les réglages fermés par défaut et les préparations privées liées à une rencontre, une session et une entrée natives. RLS interdit tout accès direct membre aux tables ; seuls les RPC Auth-bound sont exposés via wrappers INVOKER. Le reçu commun n’est jamais un droit média. Les retraits sont persistants et l’export personnel masque les références de session et d’entrée. Le schéma et l’historique avec delta sont testés en local isolé. Le delta a été appliqué le 17 novembre 2026 et archivé sous sa version native dans les migrations. Les autorisations de préparation et d’admission restent fermées. L’export personnel appelle désormais le RPC membre de préparation ; il échoue sans fichier partiel si celui-ci est indisponible ou trop volumineux. Voir [CALL_READINESS.md](CALL_READINESS.md).

### Durées des nouveaux salons

Le déclaratif de publication décrit désormais le format version 2 : capacités 20/50/100, durées 60/75/150 minutes, échanges 330/150/150 secondes et transitions de 30 secondes. Le DTO ajoute version et nombre de tours. Les remplacements de fonctions n’altèrent aucun salon publié. Le delta de durée est appliqué et archivé sous sa version native, puis les droits et RLS contrôlés ; les admissions, publications ordinaires et prolongations restent fermées. La préparation du binôme ci-dessus demeure un delta distinct en attente.

## Unicité des affectations de tour

Le déclaratif `97_round_assignments.sql` et sa migration native archivée ajoutent une table privée RLS maintenue exclusivement par déclencheur sur les rencontres. Aucun accès membre ni écriture directe de service ajouté ; les binômes restent uniques par événement et les personnes par salon/tour. Annuler ne libère pas une place pour le même tour. L’historique comporte seize migrations ; ne pas rejouer celles déjà appliquées. Le planificateur persistant et sa concurrence restent à valider.
