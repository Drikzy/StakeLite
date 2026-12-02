# StakeLite — Casino Virtuel & Paris Sportifs

**StakeLite** ([stakelite.fr](https://stakelite.fr)) est une application web de paris sportifs et de jeux de casino virtuels (sans argent réel), combinant suivi de matchs en direct, gestion de bankroll fictive et guides stratégiques.

---

## Fonctionnalités principales

* **Paris sportifs en direct :** consultation des rencontres de football, cotes et scores actualisés automatiquement.
* **Casino virtuel :** mini-jeux (Blackjack & Mines) et gestion de solde virtuel par utilisateur.
* **Comptes & historique :** authentification, suivi des paris en cours et historique des gains/pertes.
* **Guides & stratégies :** articles pédagogiques sur la gestion de bankroll et les probabilités, structurés pour le référencement naturel (SEO).

---

## Architecture & Stack technique

| Briques | Technologies | Rôle |
| :--- | :--- | :--- |
| **Base de données & Auth** | **Supabase** (PostgreSQL, Auth) | Stockage des utilisateurs, soldes virtuels, tickets de paris et résultats. |
| **Synchronisation Live** | **Deno Cron Jobs** + **API-Sports** (`api-sports.io`) | Récupération planifiée des calendriers, scores en direct et résultats de football. |
| **SEO & Indexation** | **Google Search Console** | Suivi de l'indexation des pages et des guides stratégiques. |

```text
[API-Sports (api-sports.io)]
           │
           ▼ (Tâches planifiées Deno Cron)
   [Supabase / PostgreSQL] ◄────► [Frontend Web StakeLite]
```

---

## Avertissement

StakeLite est une plateforme de divertissement et de démonstration technique reposant exclusivement sur une monnaie virtuelle. Aucun dépôt ni gain d'argent réel n'est proposé.