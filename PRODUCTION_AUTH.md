# Comptes utilisateurs Momento

La connexion par mot de passe propose « Se souvenir de moi sur cet appareil », décoché par défaut. Sans ce choix, les cookies de connexion sont des cookies de session du navigateur. Avec ce choix, ils persistent au maximum 30 jours à compter de la connexion ; le renouvellement ne repousse pas cette échéance. La déconnexion efface ce choix.

Supabase Auth assure les comptes e-mail/mot de passe et les sessions ; les profils et médias privés sont associés à l’utilisateur. Aucun compte ChatGPT ou Cloudflare n’est requis pour les membres.

Le site suit l’activation du fournisseur e-mail et l’autorisation native de créer des comptes dans Supabase. Le double interrupteur historique de l’hébergement a été retiré pour cette cible. Une fermeture des nouvelles inscriptions n’interrompt pas la connexion des membres existants.

Le thème d’un tour public est repris après une connexion par mot de passe, y compris après la double authentification, seulement une fois la session relue. Le profil reste requis.

Le démarrage choisi utilise une inscription immédiate sans vérification d’adresse. La récupération par e-mail n’est pas encore disponible et le formulaire le précise. Google et SMS restent reportés. Passer ultérieurement à la confirmation et à la récupération exigera la configuration et les essais d’un expéditeur réel.

Les protections de session, les limites de tentative et les contrôles d’accès sont conservés. Des réglages manquants, incohérents ou indisponibles ne permettent aucune création. Le formulaire et l’accueil distinguent l’inscription ouverte, les inscriptions fermées avec connexion disponible et le service indisponible.

L’accès administrateur est attribué dans les données privées du serveur. Un code privé, expirant et utilisable une seule fois, permet au propriétaire de choisir son mot de passe sur le site. Un compte en attente d’activation n’a aucun accès organisateur. Les paramètres de rôle ou de formule envoyés par le navigateur ne donnent aucun droit. L’administration ne confère pas Premium.

Validation locale : 318 tests et build Pages réussis pour la livraison des salons personnalisables. Les scénarios couvrent notamment les rôles, sessions révoquées, accès entre comptes et limites d’inscription. L’état d’activation de l’organisateur est relu côté serveur ; il ne doit pas être recréé ou réinitialisé lors d’une mise à jour. Les essais sur téléphone physique et les appels réels à deux appareils restent à valider.

Les identifiants de projet, paramètres de sécurité détaillés et informations d’exploitation sont conservés dans le suivi privé.

La double authentification par application TOTP se configure depuis Mon profil → Sécurité et double authentification. L’ajout demande le mot de passe actuel, puis un code valide de l’application. Les autres sessions AAL1 sont refusées pour un compte protégé ; les contrôles du Worker et les politiques RLS couvrent aussi un accès direct à la Data API. La déconnexion de tous les appareils utilise la révocation native globale.

Le second facteur est obligatoire pour les opérations administrateur/modérateur, le laboratoire illimité et la publication des salons de test. Le propriétaire doit effectuer lui-même l’association sur son appareil ; aucun code ne lui est demandé en discussion. Le rôle et le mot de passe existants restent inchangés. Conserver la clé dans un gestionnaire ou prévoir un secours avant activation : aucune récupération automatique d’un facteur perdu n’est encore disponible.

## Import Spotify facultatif

Le membre peut autoriser `user-library-read` par PKCE avec retour `/spotify`. Les routes `/api/spotify/connect`, `/api/spotify/likes` et `/api/spotify/disconnect` exigent Auth frais, session active et MFA si configurée. État chiffré lié au compte/session, consommé une seule fois avec le mécanisme de claims existant ; compteurs compte/IP et contrôle Origin pour les écritures. Le jeton reste chiffré dans un cookie HttpOnly/Secure/SameSite=Lax pendant dix minutes maximum ; aucun refresh token conservé. La liste de vingt titres maximum est lue sur demande, filtrée localement puis effacée à la fermeture de la liste. Un seul morceau à la fois apparaît pendant l’essai. Un lien de morceau peut aussi être collé sans connecter Spotify. Seul un geste explicite ouvre Spotify ou partage le lien canonique du morceau choisi. Le lecteur officiel s’ouvre sur demande dans une fenêtre Spotify isolée pour le seul identifiant de morceau validé. Momento ne diffuse pas son audio. Aucun partage automatique ni stockage des goûts dans la base. Si le navigateur le permet, l’autorisation se déroule dans une fenêtre séparée sans accès à la fenêtre d’origine. Après validation du retour, seul un statut est transmis par BroadcastChannel sur un canal aléatoire par tentative, sans code, jeton ni titre. Après succès, le sélecteur encore actif peut relire la liste demandée via la session. En repli, retour fixe au salon Musique et ouverture manuelle de la liste. La suppression locale des cookies ne révoque pas l’autorisation dans Spotify. Les tests locaux utilisent des réponses simulées ; l’autorisation réelle reste à valider avec un utilisateur autorisé en mode développement. Aucun assouplissement de la CSP nécessaire.
