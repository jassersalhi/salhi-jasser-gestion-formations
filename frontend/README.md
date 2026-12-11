# Frontend FormaClub

Application Angular 19 pour parcourir les sessions, gérer les inscriptions et fournir les écrans d'administration.

Depuis ce dossier :

```bash
npm ci
npm start
```

Le serveur de développement est disponible sur http://localhost:4200. Le proxy défini dans `proxy.conf.json` relaie les appels `/api` vers l'API locale sur le port 3000. Pour construire l'application :

```bash
npm run build
```

Les tests utilisent le lanceur Karma configuré par Angular CLI et nécessitent Chrome ou Chromium.
