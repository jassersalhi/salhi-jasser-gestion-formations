# API FormaClub

API NestJS pour la plateforme FormaClub. Elle utilise PostgreSQL via TypeORM et publie sa documentation Swagger sur `/swagger`.

## Configuration

La configuration se fait avec `DB_HOST`, `DB_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `JWT_SECRET`, `PORT`, `ADMIN_EMAIL` et `ADMIN_PASSWORD`. Les valeurs de démonstration sont définies dans `src/app.module.ts` et `src/seed.ts`.

## Lancement

```bash
npm ci
npm run start:dev
```

L'API écoute sur le port 3000 par défaut. En Docker Compose, elle utilise le service PostgreSQL et est accessible depuis l'hôte sur le port 5000.
