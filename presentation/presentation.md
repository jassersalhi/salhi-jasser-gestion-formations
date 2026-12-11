---
title: "FormaClub"
subtitle: "Plateforme de gestion de formations et d'ateliers — Salhi Jasser"
---

# Problème et solution
- Formulaires dispersés, messages de groupe, feuilles Excel
- Une application unique : sessions, formateurs, inscriptions
- Règle clé : une session ne dépasse jamais sa capacité

# Utilisateurs et fonctionnalités
- Visiteur : catalogue, recherche, détail
- Participant : inscription, annulation, mes inscriptions
- Administrateur : formateurs, sessions, inscrits, tableau de bord

# Architecture
- Angular 19 + NestJS + PostgreSQL
- Swagger UI sur /swagger
- Docker : db, api, frontend (Nginx)

# Principes Angular
- Composants @Input / @Output, @if / @for, pipe seatsLeft
- Services + DI, routage, formulaires réactifs + validateur
- HttpClient CRUD, Signals (signal, computed)
- Bonus : Guards et Interceptors

# Règles de gestion et API
- RG1 : 409 si session pleine (transaction + verrou)
- RG3 : validateur personnalisé des dates
- RG5 : RolesGuard côté API, adminGuard côté Angular

# Démonstration
- docker compose up --build
- Parcours visiteur, participant, admin
- Swagger UI

# Tests, Git et gestion de projet
- Tests : service, composant, pipe, validateur
- Kanban, issues, branches, Pull Requests

# Conclusion
- Tous les principes obligatoires + bonus
- Perspectives : liste d'attente, e-mails, migrations
