# Essai local des permissions média

Option --circles de device-browser.py : Paris et Lyon simulés avec sélections de villes inversées, création et arrivée distante avec distance réciproque. Aucun appareil physique.

Avec python scripts/staging/device-browser.py /chemin/chromium --mock-media-link, seul le transport WebRTC est simulé en plus des appareils, comptes et services locaux. Contrôle les deux interfaces, votes, accord, passage et libération. Ne prouve pas la transmission. Ajouter `--revoke` à `--mock-media-link` pour faire expirer la session invitée dans PGlite après la prolongation au lieu de passer, puis vérifier l’arrêt des pistes et le retrait des flux dans les deux fenêtres.

## Diagnostic WebRTC de la carte

Après le build, lancer `python scripts/staging/device-browser.py /chemin/vers/chromium`. Deux navigateurs et appareils simulés, authentification locale simulée, contrôleur communauté et PGlite. Le test exige des images décodées dans les deux sens, la sourdine et le départ. Sur un banc sans interface réseau utilisable, `--no-network` vérifie uniquement les deux accords, l’erreur de connexion et la libération des pistes ; ce résultat ne valide pas les flux.

## Rotation depuis la carte

Après le build Pages : `python scripts/staging/rounds-browser.py /chemin/vers/chromium --zone`. Trois navigateurs à médias simulés, profils temporaires dans PGlite. Les routes de test utilisent le contrôleur communauté pour la table de zone et injectent la vue locale dans la carte. Chaque envoi et réception vérifie la visite, la session, la table, les blocages et le Premium via une transaction locale. Les clés des sièges remplacent l’authentification uniquement dans ce test. Ne jamais exposer ce serveur de boucle locale ni l’embarquer dans Pages.

Ce scénario démarre son propre LiveKit sur la boucle locale, avec deux identités et une clé éphémères. Il ne contacte ni le site Momento ni Supabase. Utiliser Linux avec une interface de boucle locale disponible et les ports 17880–17882 libres. Le serveur doit pouvoir lire les interfaces réseau via netlink.

Installer les dépendances Node du dépôt avec `pnpm install --frozen-lockfile` pour la fixture PGlite du départ. Depuis la racine du dépôt, avec Python 3.12 et le binaire officiel livekit-server 1.13.11 préinstallé :

```sh
python3.12 -m venv /tmp/momento-media-env
/tmp/momento-media-env/bin/pip install livekit==1.3.0 livekit-api==2.0.1 livekit-protocol==2.0.1
/tmp/momento-media-env/bin/python scripts/staging/media-permissions.py /chemin/vers/livekit-server
```

Le pair doit être abonné au micro synthétique. Une publication caméra sous permission micro seul doit être refusée. Après autorisation explicite par le serveur, le pair doit voir la publication caméra. Une mise à jour serveur retirant cette permission doit ensuite faire disparaître la publication distante, empêcher sa republication et préserver le micro. Un délai dépassé, une erreur de transport ou une caméra simplement masquée dans l’interface ne valident pas le scénario.

Après autorisation, le pair doit décoder une image rouge synthétique de 16 × 16 pixels. Le scénario journalise aussi une borne supérieure du délai entre la demande de retrait et le constat que la publication a disparu chez le pair. Il ne mesure pas la dernière image affichée sur un téléphone. La transition de permission est déclenchée par le test ; le raccordement aux droits Momento, les jetons renouvelés par le fournisseur et la coupure sur appareils restent à valider séparément.

Sur Linux x86_64, `bash scripts/staging/run-media-check.sh` prépare aussi le serveur (archive vérifiée par SHA-256) et l’environnement Python temporaires. Le workflow « Permissions média du binôme » exécute cette commande sur un runner Linux standard lorsque le scénario change sur main. Il est limité aux dépôts publics, sans secret de déploiement. Un workflow présent dans Git ne constitue pas une preuve de réussite : consulter le résultat du job pour le commit testé.

## Réservations concurrentes du pilote audio

Depuis la racine, après installation des dépendances du dépôt, utiliser Linux sans droits root, avec PostgreSQL 17 installé (initdb, pg_ctl, postgres). Le client Node est temporaire, hors des dépendances de Pages :

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --ignore-scripts --no-audit --no-fund pg@8.16.3
NODE_PATH="$tools_dir/node_modules" node scripts/staging/pilot-races.mjs /usr/lib/postgresql/17/bin
```

Adapter uniquement le chemin des binaires. Le scénario crée deux bases successives dans des répertoires temporaires privés, avec un port aléatoire sur 127.0.0.1 et un mot de passe éphémère. Il vérifie le répertoire du serveur avant de charger le SQL. Aucune URL de base à fournir. Les rôles et sessions Auth sont simulés.

Résultat attendu : une ligne OK par source (schemas et migrations). Un départ ou un blocage validé pendant la sélection doit survivre à l’annulation du tour et empêcher le duo à la reprise. Deux réservations simultanées doivent aboutir à un seul reçu, une rencontre et deux affectations. Après réservation, un départ doit interdire la préparation malgré le reçu conservé. Le test échoue si le verrou attendu n’est pas observé ou si le délai du tour est dépassé.

## Essai à deux : PC et Android en USB

Ce test audio est indépendant des comptes et des salons. Utiliser uniquement ses propres appareils et des écouteurs. Aucun identifiant Momento à saisir. Le PC sert de relais temporaire sur la boucle locale, sans Wi-Fi ni serveur distant. Ce test ne valide ni une rencontre distante ni le réseau WebRTC.

1. Sur le PC, avec [Node.js](https://nodejs.org/) 22 ou plus récent, télécharger uniquement [duo.mjs](duo.mjs) avec le bouton de téléchargement du fichier GitHub. Dans le dossier du fichier ouvrir un terminal et lancer `node duo.mjs`. Deux codes privés différents s’affichent. Garder la fenêtre ouverte.
2. Sur Android, activer le débogage USB dans les options développeur. Relier le téléphone avec un câble de données, déverrouiller et n’autoriser que son propre PC. Dans Chrome du PC, ouvrir `chrome://inspect/#devices`, cocher **Discover USB devices**, puis **Port forwarding**. Ajouter le port **8787** et la destination **127.0.0.1:8787**, cocher **Enable port forwarding**, valider. Vérifier la détection du téléphone. [Guide Chrome](https://developer.chrome.com/docs/devtools/remote-debugging/local-server). Si ADB est déjà installé, alternative : `adb reverse tcp:8787 tcp:8787`.
3. Sur chacun, ouvrir **http://127.0.0.1:8787/** dans Chrome. Utiliser un code différent par appareil dans les cinq minutes. Cliquer sur **Rejoindre la table** et garder les deux pages visibles. Seul, attendre sans micro. Quand les deux appareils sont présents, chacun clique sur **Activer mon micro et commencer** et autorise son micro. Le tour de cinq minutes débute au second accord. En cas de refus, vérifier les permissions. Pour recommencer après un départ, relancer le programme et recharger les deux pages.
4. Parler à tour de rôle. Vérifier que le son arrive dans les deux sens, puis couper un micro : seul le son de cette personne doit cesser. Réactiver, puis quitter et vérifier la fermeture sur les deux appareils. Noter les éventuelles coupures sans communiquer les codes.
5. Fermer le programme (Ctrl+C si nécessaire), retirer la redirection dans Chrome ou avec `adb reverse --remove tcp:8787` selon la méthode utilisée, puis désactiver le débogage USB.

Limites : deux places à usage unique, cinq minutes à deux, arrêt au masquage, expiration après dix secondes sans nouvelles d’un appareil. Micro seul, données audio mono en mémoire (16 kHz, quatre blocs de 64 ms maximum en attente par destination), aucun fichier son. Ne pas exposer le port au réseau.

Contrôle automatisé depuis la racine avec Python et Playwright installés : `python scripts/staging/duo-browser.py /chemin/vers/chromium`. Deux processus Chromium utilisent des micros simulés. Le test vérifie les échantillons non silencieux programmés en lecture, la coupure, la reprise et la fermeture. Il ne valide pas les haut-parleurs physiques.

### Vérifier le départ dans la vue de table

Après le build Pages, lancer `python scripts/staging/table-duo-browser.py /chemin/vers/chromium`. Le test local démarre son propre duo sur le port 8787, injecte ses commandes dans le panneau et simule les deux profils et leur présence. Les paquets de micros synthétiques transitent sur la boucle locale uniquement. L’option `--screens` écrit deux captures dans le dossier parent du dépôt. Ne pas assimiler ce contrôle à une autorisation Supabase ou à un appel public.

### Trois places : vidéo, passage et prolongation

Depuis la racine, lancer `node scripts/staging/rounds.mjs`. Ouvrir les trois liens temporaires dans trois fenêtres visibles du même ordinateur, une seule fois chacun, dans l’ordre. Ne pas partager les liens. Le serveur écoute uniquement sur la boucle locale, port 8790. Utiliser Chromium avec WebM, MediaRecorder et MediaSource. Préférer les appareils simulés pour éviter le retour sonore.

1. Rejoindre seul : aucun appareil demandé. Rejoindre avec la deuxième fenêtre puis la troisième.
2. Choisir la vidéo dans les deux premières fenêtres (Premium simulé). Le tour de cinq minutes commence au deuxième accord. Vérifier la sourdine et la caméra.
3. Proposer trois minutes sans débit. Seul le destinataire peut accepter, une fois par tour, dans les trente secondes.
4. Passer : arrêt des deux flux. La troisième place est en audio uniquement. Choisir à nouveau le mode des deux côtés. Masquer ou quitter ferme la place.

Test reproductible avec Playwright Python : `python scripts/staging/rounds-browser.py /chemin/vers/chromium`. Trois Chromium et appareils simulés. Le relais HTTP garde de courts fragments WebM en mémoire pendant la session locale, sans fichier média. Arrêter le processus après le test ; les liens expirent après 30 minutes. Ni authentification ni contrôle du contenu média : réservé aux participants locaux de confiance, ne jamais exposer ce serveur. Ce scénario ne relie pas deux appareils physiques et ne délivre aucun droit Momento.

Option locale à quatre : `python scripts/staging/rounds-browser.py /chemin/vers/chromium --four`. Deux duos synthétiques, puis séparation du second pour donner deux choix au premier. Le glissement à droite ouvre la nouvelle proposition, sans vote ni reprise du micro. Ajouter `--zone` pour jouer ce scénario sur la carte via les présences de la base PGlite isolée. Avec ou sans carte, aucun compte hébergé. La vérification des rayons, des blocages et des sessions pendant un changement est couverte par `node --test tests/rounds-lab.test.mjs`.

Dans les deux modes, confirmer le genre recherché et l’intention avant de rejoindre le pilote. Les âges limites (18 à 100 ans inclus) sont modifiables. Un intérêt commun est facultatif et sert au classement seulement. Aucun critère n’est déduit du prénom. Avec --zone, les profils synthétiques sont relus dans PGlite ; sans --zone, les mêmes profils proviennent du jeu local. Les souhaits sont fixes pour la visite. La caméra et le micro font toujours l’objet d’un accord distinct par duo.

Option à trois : `python scripts/staging/rounds-browser.py /chemin/vers/chromium --zone --idle`. Laisser passer les 30 secondes sans deuxième accord, vérifier la mise en pause et la libération des pistes, puis la reprise volontaire et le décodage audio du nouveau duo. Ne pas combiner avec `--four`.
