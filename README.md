# 🔐 Coffre Discipline - MVP SaaS

Une application web pour aider les utilisateurs à épargner automatiquement grâce à des "coffres-forts verrouillés" intégrés, renforçant la discipline financière.

## ✨ Fonctionnalités principales

- 🔒 **Coffres-forts verrouillés**: Créez des coffres avec des règles de déverrouillage (par date ou montant)
- 💰 **Simulations financières**: Dépôts et retraits virtuels (ledger interne)
- ⚠️ **Système de pénalités**: Paie 3,50€ de pénalité en cas de retrait avant les conditions
- 📊 **Statistiques**: Suivi en temps réel de votre épargne et progression
- 💧 **Rappels motivants**: Recevez des messages motivants pour renforcer votre discipline
- 💳 **Abonnement Stripe**: Plan 9,99€/mois pour accès complet
- 🔐 **Authentification**: Inscription/connexion via email ou Google OAuth

## 🚀 Guide de démarrage rapide

### Prérequis

- Node.js 18+ et npm
- PostgreSQL (local ou cloud)
- Compte Stripe (mode test)
- Git

### 1. Installation

```bash
# Cloner le repoitorium
git clone <repo-url>
cd coffre-discipline

# Installer les dépendances
npm install
```

### 2. Configuration des variables d'environnement

```bash
# Copier le fichier d'exemple
cp .env.example .env.local

# Éditer .env.local avec vos valeurs:
# - DATABASE_URL: postgresql://user:password@localhost:5432/coffre_discipline
# - NEXTAUTH_SECRET: Générer avec: openssl rand -base64 32
# - STRIPE_*: Clés de test Stripe
# - GOOGLE_ID/GOOGLE_SECRET: OAuth Google (optionnel)
```

### 3. Migration de la base de données

```bash
# Créer les tables
npx prisma migrate dev --name init

# Seed la base de données avec des données de démo
npm run db:seed
```

### 4. Démarrage du serveur local

```bash
npm run dev
```

L'app sera disponible à `http://localhost:3000`

## 📝 Identifiants de démo

Après le seed, vous pouvez vous connecter avec:

- **Email**: demo@coffrediscipline.com
- **Mot de passe**: password123

Codes de déverrouillage des coffres de démo:
- **Vacances d'été**: 1234
- **Fonds d'urgence**: 5678

## 📋 API Endpoints

### Authentification
- `POST /api/auth/signup` - Créer un compte
- `POST /api/auth/[...nextauth]/` - NextAuth routes

### Coffres-forts
- `GET /api/vaults` - Lister mes coffres
- `POST /api/vaults` - Créer un coffre
- `GET /api/vaults/[id]` - Détails d'un coffre
- `PATCH /api/vaults/[id]` - Modifier un coffre
- `DELETE /api/vaults/[id]` - Supprimer un coffre
- `POST /api/vaults/[id]/deposit` - Effectuer un dépôt
- `POST /api/vaults/[id]/withdraw` - Effectuer un retrait

### Stripe
- `POST /api/stripe/checkout` - Créer une session Stripe
- `POST /api/stripe/webhook` - Webhook Stripe pour les événements d'abonnement

### Rappels
- `POST /api/reminders/run` - Déclencher l'envoi des rappels (à intégrer avec un cron)

## 🗄️ Modèle de données

### Prisma Schema

- **User**: Utilisateurs avec authentification
- **Subscription**: Gestion des abonnements Stripe
- **Vault**: Coffres-forts avec solde et règles
- **Transaction**: Historique des dépôts, retraits, pénalités
- **Penalty**: Pénalités dues (3,50€)
- **ReminderSettings**: Configuration des rappels motivants

## 🏗️ Architecture

```
src/
├── app/
│   ├── api/              # Route handlers API
│   ├── app/              # Routes protégées
│   │   ├── dashboard/
│   │   ├── vaults/
│   │   ├── subscription/
│   │   ├── penalties/
│   │   └── settings/
│   ├── auth/             # Pages d'authentification
│   ├── layout.tsx        # Layout global
│   └── page.tsx          # Landing page
├── components/           # Composants réutilisables
├── lib/                  # Utilitaires (auth, db, stripe, etc.)
├── types/                # TypeScript types
└── styles/               # CSS global (Tailwind)
```

## 🎨 Stack technique

- **Frontend**: Next.js 14 + React 18 + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes + Node.js
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js + bcrypt
- **Paiement**: Stripe (subscriptions)
- **Email**: Resend (pour les rappels - optionnel)
- **Styles**: Tailwind CSS

## 📦 Déploiement

### Vercel (recommandé)

```bash
# Push sur GitHub, puis connectez à Vercel
# Variables d'environnement à configurer dans Vercel Dashboard
```

### Railway ou autre cloud

```bash
# Configurer DATABASE_URL et other env vars
npm run build
npm start
```

## ⚠️ Important - Disclaamers

- **Simulation uniquement**: Coffre Discipline est une application de simulation financière. Les montants stockés ne sont pas des vrais fonds bancaires.
- **Pas d'intégration bancaire réelle**: Le MVP utilise un ledger interne uniquement.
- **Pour MVP seulement**: Les futures versions intégreront les vrais paiements via Stripe.
- **Pas de garantie**: Nous ne sommes pas responsables pour les données perdues ou les erreurs.

## 🧪 Tests

```bash
# Tests unitaires
npm test

# Tests e2e (Playwright)
npm run test:e2e
```

## 🤝 Support et contribution

Pour les bugs ou améliorations, ouvrez une issue ou une pull request.

## 📄 Licence

Propriétaire - Tous droits réservés

---

**Construit avec 💜 par le team Coffre Discipline**

Pour les questions: support@coffrediscipline.com
