Momento utilise LiveKit Client 2.23.0 et LiveKit Track Processors 0.8.2, sous licence Apache-2.0 : https://github.com/livekit/client-sdk-js et https://github.com/livekit/track-processors-js.

Les arrière-plans utilisent MediaPipe Tasks Vision 0.10.14 et le modèle Selfie Segmenter distribué par Google, version float16/1 : https://github.com/google-ai-edge/mediapipe et https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter.

Les mentions des paquets sont conservées dans les bundles. Les fichiers d’exécution sont intégrés depuis les distributions officielles et servis par Momento, sans transmission d’images de caméra pour le calcul des effets.

## Portraits illustratifs de l’accueil

Les deux portraits déjà référencés dans le prototype sont fournis localement pour éviter les appels d’image tiers et respecter la politique de contenu du site. Ils illustrent le concept et ne représentent pas des comptes Momento. Sources Unsplash :

- `src/client/home-portrait-1.jpg` : https://images.unsplash.com/photo-1534528741775-53994a69daeb
- `src/client/home-portrait-2.jpg` : https://images.unsplash.com/photo-1500648767791-00dcc994a43e

Aucun témoignage, nom de membre ou nombre d’inscrits réel n’est attribué à ces portraits.

Carte des communes : API Découpage administratif (API Géo), données publiques récupérées le 30 décembre 2026.
https://geo.api.gouv.fr/communes?fields=nom,code,mairie,centre,population&format=json
Noms, coordonnées des mairies et classement par population, France métropolitaine et Corse.
Adaptation : scripts/refresh-atlas.py. Fond : Natural Earth (naturalearthdata.com).
