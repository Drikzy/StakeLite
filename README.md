# StakeLite — Plateforme Web de Mini-Jeux & Pronostics Virtuels

**StakeLite** est une plateforme web gratuite dédiée aux mini-jeux de logique, de probabilités et de pronostics sportifs virtuels (**Mines**, **Blackjack**, **Paris Sportifs**). Conçue sans dépôt d'argent réel, la plateforme repose sur une économie à double monnaie virtuelle permettant aux joueurs de progresser, de relever des défis quotidiens et d'échanger leurs gains virtuels contre des récompenses après vérification.

---

## Vue d'ensemble du projet

* **Double économie virtuelle :**
  * **FreeCoins (FC) :** monnaie gratuite distribuée via un bonus quotidien et des missions/quêtes journalières pour jouer sans risque financier.
  * **GoldCoins (GC) :** monnaie de récompense accumulée en jeu, échangeable dans une boutique dédiée (cartes cadeaux Amazon, Fnac) selon un taux fixe (`1 000 GC = 1,00 €`) et un processus de validation.
* **Modes de jeu & fonctionnalités :**
  * **Mines :** jeu de déduction sur grille où le joueur révèle des cases tout en évitant les mines et décide du nombre de mine ainsi que du moment d'encaisser.
  * **Blackjack :** affrontement face au croupier avec tirage (`hit`), maintien (`stand`) et calcul de score selon les règles classiques.
  * **Paris Sportifs :** consultation des matchs du jour, suivi de l'état/score des rencontres, sélection de pronostics (`1 / N / 2`) et suivi de l'historique de paris.
  * **Missions, Boutique & Profil :** espace de récompenses quotidiennes (`freecoins.html`), boutique d'échange (`boutique.html`), historique des parties, pages d'information (`faq.html`, `contact.html`, `legal.html`) et interface d'administration des quêtes (`admin.html`).

---

## Architecture Technique

* **Front-end :** pages web en `HTML5`, `CSS3` et `JavaScript` (`main.js`, `mines.js`, `blackjack.js`, `paris.js`, `freecoins.js`, `boutique.js`), intégrant le SDK client Supabase (`@supabase/supabase-js`) et une mise en page responsive.
* **Back-end & Base de données (Supabase / PostgreSQL) :** gestion de l'authentification utilisateur, stockage des profils joueurs (`Joueurs`), historique des parties (`Historique_Parties`), paris (`Paris`), matchs (`Matchs`), quêtes (`Quetes`, `Joueurs_Quetes`) et demandes de retrait (`Retraits`), ainsi que l'exécution de fonctions **RPC** côté base de données.
* **Automatisation & données sportives :** synchronisation des rencontres et traitement automatique des paris planifiés via des tâches cron (`cron-job.org`) et des flux de données footballistiques (`football-data.org`).

---

## Sécurité & Fiabilité de la Plateforme

L'un des axes centraux de la conception de StakeLite est de **protéger l'intégrité de l'économie virtuelle et des comptes utilisateurs** face aux manipulations côté client :

* **Arbitrage côté serveur / base de données :** les opérations sensibles (débit/crédit de soldes, lancement et résolution des parties, validation des quêtes, demandes de retrait, création de quêtes administrateur) sont encapsulées dans des fonctions **RPC PostgreSQL (`SECURITY DEFINER`)** plutôt que confiées à des calculs ou écritures libres dans le navigateur.
* **Contrôle d'identité & Row Level Security (RLS) :** chaque joueur est associé à son identifiant d'authentification (`auth_id`), avec des politiques RLS et des restrictions de privilèges (`EXECUTE`) limitant l'accès aux données et fonctions selon le rôle et la propriété du compte.
* **Prévention des doubles dépenses et des abus :** verrouillage des lignes lors des transactions critiques (`FOR UPDATE`), contrôle des délais (bonus 24h, quêtes journalières), validation des règles métier et cohérence des soldes.
* **Sécurisation des clés & surfaces web :** les clés d'administration et d'API externes (`service_role`, `football-data.org`) restent côté serveur/automatisation ; côté front-end, les contenus dynamiques sont échappés (`escapeHtml` / `textContent`) pour limiter les risques XSS, les liens externes sont ouverts avec `noopener,noreferrer`, et un garde-fou anti-quitte (`beforeunload` / interception de navigation) protège les parties en cours.

---

## Structure du Projet (Aperçu)

* `index.html`, `freecoins.html`, `boutique.html`, `faq.html`, `contact.html`, `admin.html` — Interfaces principales, récompenses, boutique, aide et administration.
* `main.js` — Gestion de session, affichage des soldes, menus, notifications et historique global.
* `mines.js`, `blackjack.js`, `paris.js` — Logique d'interface et appels RPC pour chaque mode de jeu.
* `freecoins.js`, `boutique.js` — Gestion du bonus quotidien, des quêtes dynamiques et des demandes d'échange.
* `style.css` — Charte graphique, composants d'interface, tableaux d'historique et adaptation mobile.

---

## Mentions & Cadre d'Utilisation

StakeLite est une plateforme de divertissement gratuite reposant sur des monnaies virtuelles sans mise ni dépôt d'argent réel. Les échanges de récompenses dans la boutique sont encadrés par des conditions d'utilisation et des contrôles anti-fraude visant à préserver l'équité entre les joueurs.
Le site étant toujours au stade de projet, aucune récompense ne sera accordée.