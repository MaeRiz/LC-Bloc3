# Librairie XYZ — Gestion des emprunts et retours

Application web de gestion de librairie : catalogue de livres, comptes utilisateurs et **module d'emprunt** (point 2.3 du cahier des charges).

- Stack : React 18 + Vite (front) · Node.js 22 + Express (API) · MySQL 8 · Docker

## Fonctionnalités du module emprunts

- Un utilisateur connecté **emprunte un livre disponible** en choisissant sa date de retour (30 jours maximum).
- Page **« Mes emprunts »** : historique, date de retour prévue, statut (en cours, en retard, rendu).
- **Bandeau d'alerte** sur toutes les pages si un emprunt dépasse sa date de retour.
- Bouton **« Rendre »** pour déclarer le retour d'un livre à tout moment.

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Admin | john@smith.com | azerty |
| Utilisateur | marc@lord.com | azerty |

---

## Démarrage rapide avec Docker

Prérequis : Docker Desktop.

1. Créer un fichier `.env` à la racine du projet :
   ```
   DB_PASSWORD=un-mot-de-passe
   DB_ROOT_PASSWORD=un-autre-mot-de-passe
   JWT_SECRET=une-longue-chaine-aleatoire
   ```
   Pour générer une valeur aléatoire : `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

2. Lancer :
   ```shell
   docker compose up -d --build
   ```

3. Ouvrir http://localhost:3000

La base MySQL est créée et remplie automatiquement au premier démarrage.

---

## Installation en local (sans Docker)

Prérequis : Node.js 22.12 ou plus, MySQL 8.

### 1. Installer les dépendances
```shell
npm install
cd client
npm install
cd ..
```

### 2. Créer la base de données
Avec le compte root de MySQL (choisissez un mot de passe pour l'utilisateur `libr`) :
```shell
mysql -u root -p -e "CREATE DATABASE library; CREATE USER 'libr'@'%' IDENTIFIED BY 'votre-mot-de-passe'; GRANT ALL PRIVILEGES ON library.* TO 'libr'@'%';"
```
Puis importer les 3 scripts, **dans cet ordre** :
```shell
mysql -u root -p library -e "source config/library.sql"
mysql -u root -p library -e "source config/emprunts.sql"
mysql -u root -p library -e "source config/email_unique.sql"
```

### 3. Configurer
Copier `.env.example` en `.env`, puis renseigner `DB_PASSWORD` (le mot de passe de `libr`) et `JWT_SECRET`.

### 4. Lancer (2 terminaux)
```shell
npm run dev
```
```shell
cd client
npm run dev
```
Ouvrir http://localhost:5173 (le front redirige automatiquement les appels `/api` vers le serveur sur le port 3000).

### 5. Lancer les tests
```shell
npm test
```
10 tests de l'API emprunts. Ils utilisent la base locale et suppriment leurs données de test à la fin.

---

## Organisation du projet

```
app.js / server.js     Démarrage du serveur Express, sécurité (helmet), routes
router/emprunts.js     API des emprunts (emprunter, mes emprunts, rendre)
router/books.js        API des livres
router/users.js        Inscription, connexion, profil
services/              Connexion MySQL, vérification du jeton (authentification / rôle admin)
config/                Scripts SQL + image MySQL pour Docker
client/                Front React (pages, composants, styles)
test/                  Tests automatisés
```
