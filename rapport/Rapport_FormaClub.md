# RAPPORT DE PROJET ANGULAR

# FormaClub
## Application web de gestion de formations et d’ateliers pour un club universitaire

**Salhi Jasser**  
**Décembre 2026**  
Angular 19 · NestJS · PostgreSQL · Docker

---

# Sommaire

1. [Introduction](#1-introduction)
   - 1.1 Contexte et problématique
   - 1.2 Objectifs du projet
   - 1.3 Le projet en chiffres
2. [Analyse des besoins](#2-analyse-des-besoins)
   - 2.1 Acteurs et fonctionnalités
   - 2.2 Entités et relations
   - 2.3 Règles de gestion
3. [Conception et architecture](#3-conception-et-architecture)
   - 3.1 Pile technologique
   - 3.2 Architecture d’ensemble
   - 3.3 Backend et sécurité
   - 3.4 Parcours d’une inscription
4. [Réalisation côté Angular](#4-réalisation-côté-angular)
5. [API REST et Swagger](#5-api-rest-et-swagger)
6. [Conteneurisation](#6-conteneurisation)
7. [Gestion de projet](#7-gestion-de-projet)
8. [Difficultés et solutions](#8-difficultés-et-solutions)
9. [Conclusion et perspectives](#9-conclusion-et-perspectives)
   - 9.1 Bilan
   - 9.2 Perspectives
A. [Annexe : glossaire](#a-annexe--glossaire)

---

# 1 Introduction

## 1.1 Contexte et problématique

FormaClub est une application web de gestion de formations et d’ateliers destinée à un club universitaire. Jusqu’ici, l’organisation reposait sur des formulaires dispersés, des messages de groupe et des feuilles Excel : des informations éparpillées, difficiles à croiser et à tenir à jour.

FormaClub les remplace par une plateforme unique qui centralise les sessions, les formateurs et les inscriptions. Le projet est construit autour d’une règle essentielle, qui structure toute l’application :

> **RÈGLE ESSENTIELLE**  
> Une session ne peut jamais dépasser sa capacité. Cette garantie est assurée par l’API, et non par l’interface seule, afin de rester vraie même lorsque plusieurs personnes s’inscrivent au même instant.

## 1.2 Objectifs du projet

- Centraliser sessions, formateurs et inscriptions dans une seule application.
- Garantir la capacité de chaque session, même en cas d’inscriptions simultanées.
- Distinguer trois profils (visiteur, participant, administrateur) avec des droits différents.
- Exposer une API REST documentée, testable depuis Swagger UI.
- Déployer en une commande grâce à Docker Compose.
- Mettre en œuvre les principes Angular du cahier des charges, bonus compris.

## 1.3 Le projet en chiffres

| Nombre | Description |
|---:|---|
| **3** | acteurs : visiteur, participant, administrateur |
| **4** | entités : User, Trainer, Session, Registration |
| **7** | règles de gestion, de RG1 à RG7 |
| **3** | services Docker : db, api, frontend |

Le rapport suit la démarche du projet : analyse des besoins (section 2), conception et architecture (3), réalisation côté Angular (4), API et documentation (5), conteneurisation (6), gestion de projet (7), difficultés rencontrées (8), puis bilan et perspectives (9). Un glossaire en annexe définit les termes techniques.

---

# 2 Analyse des besoins

## 2.1 Acteurs et fonctionnalités

L’application distingue trois profils, dont les droits s’élargissent du visiteur à l’administrateur.

| Acteur | Rôle | Fonctionnalités |
| --- | --- | --- |
| Visiteur | Consulte l’offre de formations sans engagement. | Catalogue des sessions, recherche, détail d’une session. |
| Participant | Suit les formations auxquelles il s’inscrit. | S’inscrire, annuler une inscription, consulter ses inscriptions. |
| Administrateur | Pilote l’offre de formations du club. | Gérer les formateurs, les sessions et les inscriptions ; tableau de bord. |

## 2.2 Entités et relations

Le modèle de données repose sur quatre entités : **User, Trainer, Session et Registration**. Un formateur anime plusieurs sessions ; une session reçoit plusieurs inscriptions ; un utilisateur a plusieurs inscriptions. Une inscription fait donc le lien entre un utilisateur et une session.

**Figure 1 — Modèle de données : entités, relations (1 – N) et règles de gestion associées.**

- **Trainer** : CRUD complet ; non supprimable s’il a des sessions (RG6).
- **Session** : CRUD complet ; début et fin (RG3) ; capacité d’au moins 1 (RG4) ; statut : `full` ou `open`.
- **Registration** : CRUD complet ; pas de doublon (RG2) ; annulation : place libérée (RG7).
- **User** : rôle participant ou admin ; authentification par JWT.
- Relations : un Trainer anime plusieurs Session ; une Session reçoit plusieurs Registration ; un User effectue plusieurs Registration.

Trois entités disposent d’un **CRUD complet** (Create, Read, Update, Delete) : Trainer, Session et Registration. Chacune est donc gérée de bout en bout, de l’API jusqu’aux écrans Angular.

## 2.3 Règles de gestion

Sept règles encadrent le comportement de l’application. RG1 est la plus critique : elle protège l’intégrité des inscriptions.

| Code | Règle | Détail et mise en œuvre |
| --- | --- | --- |
| RG1 | Capacité | Une session ne dépasse jamais sa capacité. Une inscription sur une session pleine est refusée avec le code **409 Conflict** (transaction avec verrou, voir section 8). |
| RG2 | Pas de doublon | Un utilisateur ne s’inscrit qu’une seule fois à une même session. |
| RG3 | Dates cohérentes | La date de fin est postérieure à la date de début. Contrôlé dans les formulaires par le validateur personnalisé `dateRangeValidator`. |
| RG4 | Capacité minimale | La capacité d’une session est supérieure ou égale à 1. |
| RG5 | Écriture réservée à l’admin | Seul l’administrateur peut écrire. `RolesGuard` côté API, `adminGuard` côté Angular. |
| RG6 | Formateur protégé | Un formateur qui a des sessions ne peut pas être supprimé. |
| RG7 | Annulation | Annuler une inscription libère la place correspondante. |


# 3 Conception et architecture

## 3.1 Pile technologique

Chaque couche s’appuie sur une technologie choisie pour son rôle précis.

| Couche | Technologie | Rôle dans le projet |
| --- | --- | --- |
| Frontend | Angular 19 (composants standalone, Signals, formulaires réactifs) | Interface monopage (SPA) exécutée dans le navigateur. |
| Backend | NestJS + TypeORM | API REST découpée en modules ; TypeORM relie les entités TypeScript aux tables SQL. |
| Base de données | PostgreSQL 16 | Stockage relationnel, transactions et verrous nécessaires à RG1. |
| Documentation | Swagger UI (/swagger) | Documentation interactive de toutes les routes de l’API. |
| Déploiement | Docker, docker compose, Nginx | Conteneurs reproductibles ; Nginx sert le frontend et relaie l’API. |


## 3.2 Architecture d’ensemble

**Figure 2 — Les trois services Docker et leur échange avec le navigateur.**

```text
                         DOCKER COMPOSE

CLIENT                 FRONTEND                 API                 DB
Navigateur             Angular 19               NestJS              PostgreSQL
Appelle /api/*  HTTP→  Interface SPA      /api/*→ Modules auth, SQL→ Version 16,
sur la même            servie par Nginx          trainers, sessions, accès via
origine que            qui relaie /api/*         registrations       TypeORM
l’interface            vers l’API                JWT, RolesGuard,     Healthcheck
                                                Swagger             au démarrage
```

Le navigateur n’appelle jamais directement l’API : il envoie ses requêtes à `/api/*`, sur la même origine que l’interface. Nginx les relaie ensuite vers le conteneur de l’API. Comme le navigateur ne voit qu’une seule origine, il n’y a pas de requête cross-origin : aucune configuration CORS n’est à maintenir en production.

## 3.3 Backend et sécurité

L’API est découpée en modules : `auth`, `trainers`, `sessions` et `registrations`. Chaque module regroupe ses routes, sa logique et ses accès à la base, ce qui garde le code lisible et testable.

L’authentification utilise des jetons **JWT** : à la connexion, l’API délivre un jeton signé que le frontend joint à ses requêtes. Un `RolesGuard` lit le rôle de l’utilisateur et applique la règle RG5 : les routes d’écriture sont refusées (403) à tout utilisateur non administrateur.

| Module | Responsabilité | Règles concernées |
| --- | --- | --- |
| auth | Connexion, émission et vérification du jeton JWT. | RG5 (rôles) |
| trainers | Gestion des formateurs (CRUD complet). | RG6 |
| sessions | Gestion des sessions (CRUD complet), dates, capacité et statut full / open. | RG3, RG4 |
| registrations | Inscriptions et annulations (CRUD complet), contrôle de la capacité. | RG1, RG2, RG7 |


## 3.4 Parcours d’une inscription

L’inscription à une session illustre la collaboration entre Angular, l’API et la base de données, ainsi que la protection de la règle RG1.

1. **Le participant clique sur « S’inscrire » — ANGULAR**  
   Le composant appelle le `RegistrationService`, qui envoie la requête avec `HttpClient`.
2. **L’intercepteur ajoute le jeton JWT — ANGULAR**  
   Chaque requête sortante porte automatiquement le jeton d’authentification.
3. **L’API vérifie l’identité — API**  
   Le jeton est contrôlé avant tout traitement ; sans jeton valide, la réponse est 401.
4. **Transaction et verrou pessimiste — BASE**  
   Une transaction s’ouvre et la session est verrouillée : les inscriptions concurrentes patientent.
5. **Contrôle des règles — API**  
   Pas de doublon (RG2). Capacité atteinte (RG1) : la transaction est annulée et l’API répond 409 Conflict.
6. **Inscription créée, statut recalculé — BASE**  
   L’inscription est enregistrée et le statut de la session passe à `full` si la capacité est atteinte.
7. **Réponse 201 et mise à jour de l’écran — ANGULAR**  
   Angular met à jour son état avec les signals ; en cas d’erreur, l’intercepteur affiche une notification.

**Figure 3 — Déroulement d’une inscription, de l’interface jusqu’à la base.**

---

# 4 Réalisation côté Angular

Le projet met en pratique l’ensemble des principes Angular obligatoires, ainsi que les deux bonus. Le tableau ci-dessous rappelle, pour chacun, l’idée générale puis son usage concret dans FormaClub.

| Principe | En bref | Dans FormaClub |
| --- | --- | --- |
| Composants réutilisables | Brique de l’interface : classe TypeScript, template et styles. `@Input` reçoit des données du parent, `@Output` envoie des événements vers lui. Ici, composants standalone. | `session-card`, `seat-indicator`, `confirm-dialog` |
| Contrôle de flux et pipes | `@if`, `@for`, `@empty` remplacent les anciennes directives ; `@empty` affiche un contenu quand la liste est vide. Un pipe transforme une valeur à l’affichage. | `@if` / `@for` / `@empty` ; pipe personnalisé `seatsLeft` |
| Services et injection de dépendances | Un service porte la logique partagée ; Angular fournit les instances aux classes qui en ont besoin, ici via `inject()`. | `AuthService`, `SessionService`, `TrainerService`, `RegistrationService`, `NotificationService` |
| Routage | Associe une URL à un composant, avec paramètres et routes imbriquées. | `/sessions/:id`, `/admin/sessions/:id/edit`, routes imbriquées `/admin/**` |
| Formulaires réactifs | Le formulaire est défini en TypeScript ; des validateurs contrôlent la saisie. | Validateurs intégrés et personnalisés : `dateRangeValidator` (RG3), `passwordMatchValidator` |
| HttpClient | Client HTTP d’Angular, qui renvoie des flux de données (Observables). | CRUD complet sur trois ressources : Trainer, Session, Registration. |
| Signals | `signal` stocke une valeur réactive, `computed` en dérive une autre automatiquement. | Liste, filtres et état d’authentification. |
| Bonus : Guards | Autorisent ou bloquent l’accès à une route avant son affichage. | `authGuard`, `adminGuard` |
| Bonus : Interceptors | Interceptent toutes les requêtes et réponses HTTP. | Ajout du jeton ; gestion centralisée des erreurs avec notifications. |
| Tests | Vérifient automatiquement qu’une unité de code se comporte comme prévu. | Service (`HttpTestingController`), composant, pipe, validateur. |


> **À RETENIR**  
> Les signals portent l’état local de l’interface (liste, filtres, authentification) tandis que `HttpClient` gère les échanges avec l’API : chaque outil a un rôle clair, ce qui rend les composants simples et faciles à tester.

---

# 5 API REST et Swagger

Toutes les routes de l’API sont documentées : description, paramètres, corps de requête et codes de réponse. La documentation est produite avec `@nestjs/swagger` et un décorateur utilitaire `@Doc` qui centralise la description des routes. Elle est consultable et testable en ligne sur `/swagger`.

| Code | Signification | Cas dans FormaClub |
| --- | --- | --- |
| 200 / 201 | Succès / création réussie | Lecture ou modification réussie ; création d’une ressource, par exemple une inscription. |
| 400 | Requête invalide | Données du corps de la requête non conformes (validation). |
| 401 | Non authentifié | Jeton absent ou invalide. |
| 403 | Accès interdit | Rôle insuffisant : écriture réservée à l’administrateur (RG5). |
| 404 | Introuvable | La ressource demandée n’existe pas. |
| 409 | Conflit | Session pleine (RG1). |


> **CAPTURE D’ÉCRAN À INSÉRER**  
> Swagger UI — liste des routes documentées

**Figure 4 — Interface Swagger UI, accessible sur /swagger.**

---

# 6 Conteneurisation

Une seule commande démarre toute l’application :

```bash
docker compose up --build
```

Elle lance trois services :

| Service | Contenu | Particularités |
| --- | --- | --- |
| db | PostgreSQL | Healthcheck : permet de vérifier que la base est prête. |
| api | NestJS | Build multi-étapes Node : une étape compile, une autre ne garde que le nécessaire à l’exécution. |
| frontend | Angular + Nginx | Build Node, puis Nginx sert l’application et relaie `/api/*` vers l’API. |


Les secrets (identifiants de base de données, clé JWT) ne sont pas écrits dans le code : ils sont lus depuis un fichier `.env`, dont le modèle `.env.example` est versionné. Les données de démonstration sont insérées au premier démarrage, de sorte que l’application est utilisable immédiatement.

---

# 7 Gestion de projet

Le projet a été conduit avec les pratiques d’un travail d’équipe, même en travail individuel : chaque tâche est tracée et chaque fonctionnalité est relue avant d’être intégrée.

- **Kanban** : un tableau GitHub Projects suit l’avancement des tâches, de « à faire » jusqu’à « terminé ».
- **Issues** : une issue par tâche : le travail à faire reste visible et traçable.
- **Branches** : une branche par fonctionnalité, pour isoler le travail sans casser la version stable.
- **Pull Requests** : les changements sont relus puis fusionnés, avec des commits réguliers.

> **CAPTURE D’ÉCRAN À INSÉRER**  
> Tableau Kanban et historique Git

**Figure 5 — Tableau de suivi GitHub Projects et historique des commits.**

---

# 8 Difficultés et solutions

Trois difficultés ont demandé une réflexion particulière.

## 1. Concurrence sur la capacité

**PROBLÈME**  
Deux inscriptions simultanées pouvaient lire le même nombre de places libres, puis être toutes deux acceptées : la capacité était alors dépassée.

**SOLUTION**  
Une transaction avec verrou pessimiste sur la session. La seconde requête attend la fin de la première, relit le nombre d’inscrits, puis est acceptée ou refusée avec un code 409.

## 2. Appels API en Docker

**PROBLÈME**  
Le navigateur ne peut pas joindre directement le réseau interne de Docker, et une API sur une autre origine imposerait une configuration CORS.

**SOLUTION**  
Nginx joue le rôle de reverse proxy : le navigateur appelle `/api/*` sur la même origine, et Nginx relaie vers l’API.

## 3. Cohérence du statut des sessions

**PROBLÈME**  
Le statut d’une session (`full` ou `open`) pouvait devenir faux après une inscription, une annulation ou un changement de capacité.

**SOLUTION**  
Le statut est recalculé à chacun de ces trois moments, ce qui le maintient cohérent avec le nombre d’inscrits.

---

# 9 Conclusion et perspectives

## 9.1 Bilan

Le projet couvre l’ensemble des principes obligatoires et les deux bonus. FormaClub remplit son objectif de départ : une application unique, qui centralise sessions, formateurs et inscriptions, et qui garantit qu’une session ne dépasse jamais sa capacité.

| Principe | Statut | Principe | Statut |
| --- | --- | --- | --- |
| Composants @Input / @Output | ✓ Couvert | Formulaires réactifs | ✓ Couvert |
| Contrôle de flux et pipe | ✓ Couvert | HttpClient (CRUD) | ✓ Couvert |
| Services et injection | ✓ Couvert | Signals | ✓ Couvert |
| Routage | ✓ Couvert | Bonus : Guards et Interceptors | ✓ Couvert |


## 9.2 Perspectives

- **Liste d’attente** : lorsqu’une session est pleine, proposer de se placer en file d’attente et inscrire automatiquement la première personne si une place se libère.
- **Notifications par e-mail** : confirmer une inscription ou une annulation par message.
- **Migrations TypeORM à la place de synchronize** : synchronize modifie automatiquement le schéma, ce qui est pratique en développement mais risqué en production ; les migrations versionnent chaque évolution de la base.

---

# A Annexe : glossaire

| Terme | Définition |
| --- | --- |
| SPA | Single Page Application : application web qui charge une seule page et met à jour l’affichage sans rechargement complet. |
| CRUD | Create, Read, Update, Delete : les quatre opérations de base sur une ressource. |
| Injection de dépendances | Mécanisme par lequel Angular fournit à une classe les services dont elle a besoin, au lieu qu’elle les crée elle-même. |
| Signal | Valeur réactive d’Angular : lorsqu’elle change, les affichages qui en dépendent se mettent à jour. |
| Guard | Fonction qui autorise ou bloque l’accès à une route. |
| Interceptor | Fonction appliquée à toutes les requêtes ou réponses HTTP, par exemple pour ajouter un jeton. |
| JWT | JSON Web Token : jeton signé qui prouve l’identité de l’utilisateur à chaque requête. |
| CORS | Règle de sécurité des navigateurs qui encadre les requêtes entre origines différentes. |
| Reverse proxy | Serveur (ici Nginx) qui reçoit les requêtes et les relaie vers un autre service. |
| Verrou pessimiste | Verrou posé sur une donnée pendant une transaction : les autres accès attendent sa libération. |
| TypeORM | Bibliothèque qui associe des classes TypeScript à des tables de base de données. |
| Swagger / OpenAPI | Standard de description d’API ; Swagger UI en génère une documentation interactive. |

