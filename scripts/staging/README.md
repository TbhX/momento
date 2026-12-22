# Essai local des permissions média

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
