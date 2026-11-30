# Immobilier.cm

Plateforme immobilière au Cameroun — biens à louer ou à vendre à Yaoundé et Douala.
Application Next.js 16 + Supabase + Tailwind CSS, déployée sur Vercel via CI/CD GitHub Actions.

---

## Sommaire

- [Stack technique](#stack-technique)
- [Pré-requis](#pré-requis)
- [Installation locale](#installation-locale)
- [Variables d'environnement](#variables-denvironnement)
- [Base de données (Supabase)](#base-de-données-supabase)
- [Création du compte administrateur](#création-du-compte-administrateur)
- [Scripts disponibles](#scripts-disponibles)
- [Structure du projet](#structure-du-projet)
- [CI/CD — GitHub → Vercel](#cicd--github--vercel)
- [Dépannage](#dépannage)

---

## Stack technique

| Domaine | Technologie |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Base de données & Auth | Supabase (PostgreSQL, Auth, Storage) |
| Styles | Tailwind CSS 4 + shadcn/ui (base-ui) |
| State | Zustand |
| Requêtes | TanStack Query |
| Animations | Framer Motion |
| E-mail | Resend / Brevo / Supabase Edge Function |
| SMS | Relay Kola |
| Déploiement | Vercel |
| CI/CD | GitHub Actions |

---

## Pré-requis

- **Node.js** 20.x ou supérieur
- **npm** 10.x
- Un compte **GitHub**
- Un compte **Supabase** (gratuit)
- Un compte **Vercel** (gratuit)

---

## Installation locale

```bash
# 1. Cloner le dépôt
git clone https://github.com/<votre-org>/immobilier.cm.git
cd immobilier.cm

# 2. Installer les dépendances
npm install

# 3. Copier le modèle d'environnement
cp .env.example .env.local

# 4. Renseigner les variables (voir section suivante)

# 5. Lancer le serveur de développement
npm run dev
```

L'application est disponible sur [http://localhost:3000](http://localhost:3000).

---

## Variables d'environnement

Le fichier `.env.local` est **ignoré par Git** (voir `.gitignore`).
Créez-le à partir de `.env.example` :

```env
# --- Supabase (public, exposé au navigateur) ---
NEXT_PUBLIC_SUPABASE_URL=https://<votre-projet>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...

# --- Supabase (server-only, JAMAIS exposé au navigateur) ---
SUPABASE_SECRET_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...

# --- Chiffrement des clés API en base (32 octets en base64) ---
SETTINGS_ENCRYPTION_KEY=<généré par: openssl rand -base64 32>

# --- Optionnel : fonction Edge Supabase pour l'envoi d'e-mails ---
SUPABASE_EMAIL_FUNCTION_SECRET=<secret partagé avec la fonction>

# --- Bootstrap du premier compte admin (à exécuter une seule fois) ---
ADMIN_EMAIL=admin@immobilier.cm
ADMIN_PASSWORD=<mot de passe de 16 caractères minimum>
```

> Pour générer une clé de chiffrement valide :
> ```bash
> openssl rand -base64 32
> ```

---

## Base de données (Supabase)

### 1. Créer le projet Supabase

1. Allez sur [supabase.com](https://supabase.com) → **New Project**
2. Récupérez l'URL et les clés dans **Project Settings → API**

### 2. Créer le bucket de stockage

Dans **Storage → New bucket**, créez un bucket nommé `property-media` (public).

### 3. Appliquer le schéma SQL

Dans **SQL Editor**, exécutez le fichier de migration
`supabase/migrations/20261126000000_consolidated_upgrade.sql`.

Il crée :

- Tables : `properties`, `news`, `property_requests`, `contact_messages`,
  `property_status_history`, `availability_alerts`, `site_settings`,
  `property_categories`, `property_types`, `cities`, `price_ranges`
- Vue : `site_contact_details`
- RLS policies pour chaque table
- Trigger `updated_at` automatique

### 4. Configurer RLS

Toutes les tables ont RLS activé. Les policies utilisent
`app_metadata.role = 'ADMIN'` pour distinguer les administrateurs.

---

## Création du compte administrateur

Une fois le schéma déployé et les variables `ADMIN_EMAIL` / `ADMIN_PASSWORD`
renseignées dans `.env.local`, exécutez :

```bash
node scripts/bootstrap-admin.mjs
```

Ce script crée l'utilisateur avec `app_metadata.role = 'ADMIN'`.
**Supprimez ensuite `ADMIN_EMAIL` et `ADMIN_PASSWORD` de `.env.local`** — ils ne
servent qu'à cette opération unique.

---

## Scripts disponibles

| Script | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run start` | Démarre le build en production |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `node scripts/bootstrap-admin.mjs` | Crée le premier admin |

---

## Structure du projet

```
.
├── .github/workflows/
│   ├── ci.yml            # Build + lint + preview Vercel sur PR
│   └── deploy.yml        # Déploiement production sur push main
├── scripts/
│   └── bootstrap-admin.mjs
├── src/
│   ├── app/              # Routes Next.js (pages + API routes)
│   │   ├── api/          # Routes API REST
│   │   ├── admin/        # Espace administration
│   │   ├── auth/         # Callback Supabase Auth
│   │   ├── layout.tsx
│   │   ├── page.tsx      # Page d'accueil publique
│   │   └── globals.css
│   ├── components/
│   │   ├── admin/        # Composants admin (sidebar, formulaires…)
│   │   ├── site/         # Composants publics (header, footer, hero…)
│   │   ├── providers/    # React Context (auth, thème, react-query)
│   │   └── ui/           # Bibliothèque shadcn/ui
│   ├── lib/              # Logique métier (supabase, email, validation…)
│   ├── store/            # Zustand store
│   ├── hooks/            # Hooks React
│   ├── types/            # Types TypeScript (DB, etc.)
│   └── proxy.ts          # Middleware Supabase
└── .gitignore
```

---

## CI/CD — GitHub → Vercel

Le pipeline automatise les étapes suivantes :

```
push → GitHub Actions → build + tests → Vercel (preview sur PR, prod sur main)
```

### Workflow `ci.yml`

Déclenché sur :

- `push` sur `main` et `develop`
- `pull_request` sur `main`

Étapes :

1. **Checkout** du code
2. **Setup Node.js 20** avec cache npm
3. **`npm ci`** — installation déterministe
4. **`tsc --noEmit`** — vérification de types
5. **Lint** (si configuré)
6. **`npm run build`** — build Next.js
7. Sur une PR : **déploiement preview Vercel** + commentaire automatique avec l'URL

### Workflow `deploy.yml`

Déclenché sur :

- `push` sur `main`
- Manuellement via `workflow_dispatch`

Étapes :

1. Pull des variables d'environnement production depuis Vercel
2. Build production
3. Déploiement sur le domaine Vercel de production

### Configuration des secrets GitHub

Dans **GitHub → Settings → Secrets and variables → Actions**, ajoutez :

| Secret | Description |
|---|---|
| `VERCEL_TOKEN` | Token d'accès Vercel (Vercel → Settings → Tokens) |
| `VERCEL_ORG_ID` | Vercel → Settings → General → Org ID |
| `VERCEL_PROJECT_ID` | Vercel → Project → Settings → Project ID |
| `NEXT_PUBLIC_SUPABASE_URL` | URL Supabase (pour le build CI) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publique Supabase |

> Les secrets server-only (`SUPABASE_SECRET_KEY`, `SETTINGS_ENCRYPTION_KEY`, etc.)
> sont configurés directement dans **Vercel → Project → Settings → Environment Variables**.
> Ils ne transitent jamais par GitHub.

### Lier le projet à Vercel

```bash
# 1. Installer le CLI
npm i -g vercel

# 2. Se connecter
vercel login

# 3. Lier le projet local
vercel link

# 4. Récupérer les IDs pour les secrets GitHub
vercel project ls    # → VERCEL_PROJECT_ID
vercel team ls       # → VERCEL_ORG_ID
```

### Schéma du flux

```
┌───────────┐     push/PR      ┌──────────────┐
│  Développeur │ ───────────────▶ │   GitHub     │
└───────────┘                  └──────┬───────┘
                                      │ trigger
                                      ▼
                              ┌──────────────┐
                              │ GitHub Actions│
                              │  ci.yml      │
                              │  • install   │
                              │  • typecheck │
                              │  • lint      │
                              │  • build     │
                              └──────┬───────┘
                                     │
                ┌────────────────────┴────────────────────┐
                │                                         │
                ▼ (PR)                                    ▼ (main)
        ┌──────────────┐                         ┌──────────────┐
        │  Vercel      │                         │  Vercel      │
        │  PREVIEW     │                         │  PRODUCTION  │
        │  (URL unique)│                         │  (prod URL)  │
        └──────────────┘                         └──────────────┘
                │                                         │
                ▼                                         ▼
        Comment auto                        Site en ligne
        sur la PR                          https://immobilier.cm
```

---

## Sécurité

- **`.env.local` est ignoré par Git** — aucun secret n'est jamais committé.
- Les clés API (Resend, Brevo, Relay Kola) sont chiffrées en base avec
  AES-256-GCM via `SETTINGS_ENCRYPTION_KEY`.
- `SUPABASE_SECRET_KEY` est server-only et jamais envoyée au navigateur.
- RLS Supabase protège toutes les tables ; les routes API vérifient le rôle admin.
- Rate-limiting in-memory sur les routes sensibles (alertes, réponses e-mail).

---

## Dépannage

| Symptôme | Solution |
|---|---|
| `SETTINGS_ENCRYPTION_KEY must be configured` | Générez `openssl rand -base64 32` et ajoutez-la à `.env.local` et dans Vercel |
| `NEXT_PUBLIC_SUPABASE_URL must be configured` | Vérifiez que `.env.local` contient bien l'URL Supabase |
| Admin non reconnu après login | Vérifiez `app_metadata.role = 'ADMIN'` dans Supabase Auth → Users |
| Upload d'images échoué | Le bucket `property-media` doit être créé et public |
| Build Vercel échoue sur `tsc` | Lancez `npm run typecheck` localement et corrigez les erreurs |
| Preview non commentée sur la PR | Vérifiez que `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` sont dans GitHub Secrets |
