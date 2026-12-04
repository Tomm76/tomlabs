# Site Tomlabs

Site statique (HTML, CSS, JS), sans étape de build. Hébergement prévu : Vercel (`vercel.json` : URLs propres, en-têtes de sécurité).

- Pages : `/`, `/prestations`, `/contact`, `/mentions-legales`, `/confidentialite`, `404.html`.
- Styles : `assets/css/site.css` (tokens de DESIGN.md). Scripts : `assets/js/main.js` (menu, apparitions, formulaire), `assets/js/scene.js` (scène 3D three.js 0.160.0, chargée après la page, désactivée si « réduire les animations »).
- Polices (Albert Sans, Newsreader, Alex Brush) et three.js servis par jsDelivr, versions figées.
- Formulaire de devis : ouvre la messagerie du visiteur avec un email prêt vers tomcrea.pro@gmail.com (pas de serveur). À remplacer plus tard par un service d'envoi si Tom le souhaite.
- À compléter : nom et prénom dans `mentions-legales/index.html`, URL définitive du site (canonical, sitemap, robots), image de partage (og:image), vraies réalisations.
- Fichiers .md de ce dossier : à exclure du déploiement si besoin (`.vercelignore`).
