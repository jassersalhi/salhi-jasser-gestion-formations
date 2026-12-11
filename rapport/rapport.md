---
title: "FormaClub — Rapport de projet Angular"
author: "Salhi Jasser"
date: "Décembre 2026"
---

# 1. Introduction

FormaClub est une application web de gestion de formations et d'ateliers pour un club universitaire. Elle remplace les formulaires dispersés, messages de groupe et feuilles Excel par une plateforme unique qui centralise sessions, formateurs et inscriptions, avec une règle essentielle : **une session ne peut pas dépasser sa capacité**.

# 2. Analyse des besoins

**Acteurs** : visiteur (consulte le catalogue), participant (s'inscrit, annule, consulte ses inscriptions) et administrateur (gère formateurs, sessions, inscriptions, tableau de bord).

**Entités** : User, Trainer, Session, Registration. Un formateur anime plusieurs sessions ; une session reçoit plusieurs inscriptions ; un utilisateur a plusieurs inscriptions. Trois entités disposent d'un CRUD complet (Trainer, Session, Registration).

**Règles de gestion** : RG1 capacité (409 Conflict), RG2 pas de doublon, RG3 fin postérieure au début, RG4 capacité supérieure ou égale à 1, RG5 écriture réservée à l'admin, RG6 formateur non supprimable s'il a des sessions, RG7 annulation = place libérée.

# 3. Conception et architecture

| Couche | Technologie |
|---|---|
| Frontend | Angular 19 (composants standalone, Signals, formulaires réactifs) |
| Backend | NestJS + TypeORM |
| Base de données | PostgreSQL 16 |
| Documentation | Swagger UI (`/swagger`) |
| Déploiement | Docker, docker compose, Nginx |

Le navigateur appelle `/api/*` ; Nginx relaie vers l'API, ce qui évite la configuration CORS en production. L'API est découpée en modules (auth, trainers, sessions, registrations). L'authentification utilise des jetons JWT et un `RolesGuard` applique la règle RG5.

# 4. Réalisation : principes Angular mis en œuvre

- **Composants** réutilisables avec `@Input` / `@Output` : `session-card`, `seat-indicator`, `confirm-dialog`.
- **Contrôle de flux** `@if` / `@for` / `@empty` et pipe personnalisé `seatsLeft`.
- **Services et injection de dépendances** : `AuthService`, `SessionService`, `TrainerService`, `RegistrationService`, `NotificationService`, injectés avec `inject()`.
- **Routage** avec paramètres (`/sessions/:id`, `/admin/sessions/:id/edit`) et routes imbriquées `/admin/**`.
- **Formulaires réactifs** avec validateurs intégrés et personnalisés (`dateRangeValidator` pour RG3, `passwordMatchValidator`).
- **HttpClient** : CRUD complet sur trois ressources.
- **Gestion d'état** par `signal` et `computed` (liste, filtres, état d'authentification).
- **Bonus Guards** : `authGuard`, `adminGuard`. **Bonus Interceptors** : ajout du jeton et gestion centralisée des erreurs avec notifications.
- **Tests** : service (HttpTestingController), composant, pipe, validateur.

# 5. API REST et Swagger

Toutes les routes sont documentées (description, paramètres, corps, codes 200/201/400/401/403/404/409) grâce à `@nestjs/swagger` et à un décorateur utilitaire `@Doc`. *(Insérer ici la capture de Swagger UI.)*

# 6. Conteneurisation

`docker compose up --build` démarre trois services : `db` (PostgreSQL avec healthcheck), `api` (build multi-étapes Node) et `frontend` (build Node puis Nginx). Les secrets sont lus depuis `.env` (modèle : `.env.example`). Les données de démonstration sont insérées au premier démarrage.

# 7. Gestion de projet

Kanban GitHub Projects, une issue par tâche, branches par fonctionnalité, Pull Requests et commits réguliers. *(Ajouter une capture du tableau et de l'historique Git.)*

# 8. Difficultés et solutions

- **Concurrence sur la capacité** : deux inscriptions simultanées pouvaient dépasser la capacité. Solution : transaction avec verrou pessimiste sur la session.
- **Appels API en Docker** : utilisation de Nginx comme reverse proxy.
- **Cohérence du statut** : le statut `full` / `open` est recalculé à l'inscription, l'annulation et la modification de capacité.

# 9. Conclusion et perspectives

Le projet couvre l'ensemble des principes obligatoires et les deux bonus. Évolutions possibles : liste d'attente, notifications par e-mail, migrations TypeORM au lieu de `synchronize`.
