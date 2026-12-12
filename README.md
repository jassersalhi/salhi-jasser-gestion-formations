# FormaClub

Plateforme de gestion des formations et ateliers d'un club universitaire, réalisée avec Angular, NestJS, TypeORM et PostgreSQL.

## Démarrage avec Docker

Prérequis : Docker et Docker Compose v2.

```bash
docker compose up --build
```

L'application est disponible sur http://localhost:4200, l'API sur http://localhost:5000 et Swagger sur http://localhost:5000/swagger. Par défaut, Compose utilise des identifiants de développement. Pour les modifier, copiez `.env.example` vers `.env` et adaptez les valeurs.

Les comptes de démonstration sont créés au démarrage de l'API : `admin@formaclub.tn` / `Admin123!` et `etudiant@formaclub.tn` / `Etudiant123!`. Le jeu de démonstration inclut des sessions à venir et passées, un parcours, ainsi que des inscriptions, un QR code, un favori et un avis pour le compte étudiant. Les données manquantes sont ajoutées sans dupliquer les exemples déjà présents. Les identifiants administrateur peuvent être changés avec `ADMIN_EMAIL` et `ADMIN_PASSWORD` lors de la création initiale de la base.

## Développement local

L'API locale écoute sur le port 3000 et le proxy Angular relaie `/api` vers `http://localhost:3000`. Compose publie PostgreSQL sur le port 5432 pour le backend lancé sur l'hôte.

```bash
docker compose up db -d
cd backend && npm ci && npm run start:dev
cd frontend && npm ci && npm start
```

## Structure

- `frontend/` : application Angular et configuration Nginx
- `backend/` : API NestJS, authentification et accès PostgreSQL
- `docs/` : suivi des travaux
- `rapport/` et `presentation/` : livrables du projet

Les routes principales couvrent l'authentification, les formateurs, les sessions, les inscriptions et les fonctions communautaires. Le détail des routes est publié dans Swagger.
