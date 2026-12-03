# TON PWA INSTALL SYSTEM v1.0

Système réutilisable d'installation PWA depuis le navigateur (sans Play Store).

## Fichiers
- `ton-pwa-config.js` : nom, libellé et consignes propres au site.
- `ton-pwa-install.js` : logique commune de détection et d'installation.
- `manifest.webmanifest` : identité PWA, URL de départ, affichage et icônes.
- `sw.js` : cache hors ligne et cycle de vie du service worker.
- `icon-192.png`, `icon-512.png`, `icon.svg` : icônes du site.

## Intégration
Dans la page HTML, conserver le bouton configuré par `installButtonId` et charger les scripts :
```html
<script src="./ton-pwa-config.js" defer></script>
<script src="./ton-pwa-install.js" defer></script>
```

Le site doit être servi en HTTPS. Les chemins du manifeste, des icônes et du service worker doivent respecter le dossier et le scope du site.

## Personnalisation
Pour chaque nouveau site, modifier seulement `ton-pwa-config.js`, le manifeste, les icônes et la liste de ressources du service worker. Garder `ton-pwa-install.js` commun.

## Compatibilité
- Android/Chrome : invite native si le navigateur la propose ; sinon instructions via le menu du navigateur.
- iPhone/iPad : instructions Safari > Partager > Sur l'écran d'accueil.
- Ordinateur : invite native si disponible.
- Hors ligne : dépend des ressources mises en cache par le service worker. Les API externes ne deviennent pas disponibles hors ligne.

## Limites de vérification
Le code et les fichiers doivent être contrôlés sur le site publié et sur de vrais appareils/navigateurs. L'événement d'installation natif n'est pas disponible dans tous les navigateurs.
