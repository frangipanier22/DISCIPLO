# 📖 Guide d'installation détaillé - Coffre Discipline

Ce guide vous aidera à installer et configurer Coffre Discipline en moins de 10 minutes.

## Étape 1: Prérequis

### 1.1 Installer Node.js

1. Allez sur https://nodejs.org/
2. Téléchargez la version **LTS** (18.x ou 20.x)
3. Installez-la (acceptez tous les paramètres par défaut)
4. Vérifiez l'installation:

```bash
node --version
npm --version
```

### 1.2 Installer PostgreSQL

#### Option A: Local (Windows)
1. Téléchargez depuis https://www.postgresql.org/download/windows/
2. Installez avec les paramètres par défaut
3. Mémorisez le mot de passe `postgres`

#### Option B: Cloud (Recommandé pour simplifier)
- Utilisez **Supabase** (https://supabase.com): gratuit et facile
- Ou **Neon** (https://neon.tech): gratuit avec DB persistante
- Vous recevrez une chaîne `DATABASE_URL` prête à copier

### 1.3 Compte Stripe (pour les paiements)

1. Allez sur https://dashboard.stripe.com
2. Créez un compte gratuit
3. Activez le **mode test** (toggle en haut à droite)
4. Récupérez vos clés dans `Developers > API keys`:
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (commence par `pk_test_`)
   - `STRIPE_SECRET_KEY` (commence par `sk_test_`)

## Étape 2: Configuration du projet

### 2.1 Cloner le repo
```bash
cd "c:\Users\Admin\Desktop"
git clone <repo-url>
cd "COFFRE DISCIPLINE"
```

### 2.2 Installer les dépendances
```bash
npm install
```
(Cela prendra 2-3 minutes, c'est normal)

### 2.3 Créer le fichier `.env.local`

Créez le fichier `c:\Users\Admin\Desktop\COFFRE DISCIPLINE\.env.local` avec ce contenu:

```env
# === DATABASE ===
DATABASE_URL="postgresql://postgres:password@localhost:5432/coffre_discipline"
# Si vous utilisez Supabase/Neon, collez la chaîne fournie ici

# === NEXTAUTH ===
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-min-32-chars"
# Générez une clé avec: openssl rand -base64 32

# === GOOGLE OAUTH (optionnel) ===
GOOGLE_ID=""
GOOGLE_SECRET=""

# === STRIPE (mode TEST) ===
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_YOUR_KEY_HERE"
STRIPE_SECRET_KEY="sk_test_YOUR_KEY_HERE"
STRIPE_WEBHOOK_SECRET="whsec_test_YOUR_KEY_HERE"
STRIPE_PRICE_ID="price_test_YOUR_PRICE_ID"

# === EMAIL (Resend - optionnel) ===
RESEND_API_KEY=""

# === APP ===
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"
```

### 2.4 Générer le secret NextAuth

Ouvrez PowerShell et exécutez:
```powershell
# Windows
[System.Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes((1..24 | ForEach-Object { [char][System.Random]::new().Next(33, 127) } | Join-String))) -replace '[^a-zA-Z0-9+/=]'
```

Ou utilisez un service en ligne: https://generate-secret.vercel.app

Collez le résultat dans `NEXTAUTH_SECRET` du `.env.local`.

## Étape 3: Base de données

### 3.1 Créer la base de données PostgreSQL

Si vous utilisez PostgreSQL en local:
```bash
# Ouvrir psql
psql -U postgres

# Dans psql:
CREATE DATABASE coffre_discipline;
\q
```

### 3.2 Exécuter les migrations Prisma

```bash
# Dans le dossier du projet
npx prisma migrate dev --name init
```

Cela créera toutes les tables.

### 3.3 Seed la base avec des données de démo

```bash
npm run db:seed
```

Vous verrez:
```
✨ Database seeding complete!
📚 Demo credentials:
Email: demo@coffrediscipline.com
Password: password123
```

## Étape 4: Configuration Stripe (pour les paiements)

### 4.1 Créer un produit et prix

1. Allez dans **Products** (Dashboard Stripe)
2. Cliquez sur **+ Add product**
3. Remplissez:
   - **Name**: Coffre Discipline Premium
   - **Type**: Service
   - **Pricing**: $9.99 / month (ou 9,99€)
4. Cliquez **Save**
5. Copiez le `Price ID` (commence par `price_test_...`)
6. Collez-le dans `.env.local` → `STRIPE_PRICE_ID`

### 4.2 Webhooks (optionnel pour le MVP, requis en production)

1. Allez dans **Webhooks** (Developers)
2. Cliquez sur **+ Add endpoint**
3. Entrez: `http://localhost:3000/api/stripe/webhook`
4. Sélectionnez les événements: `customer.subscription.*`
5. Copiez le **Signing secret** 
6. Collez-le dans `.env.local` → `STRIPE_WEBHOOK_SECRET`

## Étape 5: Démarrage du serveur

```bash
npm run dev
```

Vous verrez:
```
> next dev

  ▲ Next.js 14.0.0
  - Local:        http://localhost:3000
  - Environments: .env.local

✓ Ready in 2.5s
```

## Étape 6: Test de l'application

1. Ouvrez http://localhost:3000
2. Cliquez sur **Commencer** ou **Se connecter**
3. Utilisez les identifiants de démo:
   - Email: `demo@coffrediscipline.com`
   - Mot de passe: `password123`
4. Acceptez les conditions et connectez-vous
5. Vous verrez le dashboard avec 2 coffres de démo

## Test des coffres

### Déposer de l'argent
1. Allez dans un coffre
2. Entrez un montant dans **Effectuer un dépôt**
3. Cliquez **➕ Déposer**

### Retirer de l'argent
1. Allez dans un coffre
2. Entrez le montant et le code de déverrouillage:
   - Vacances: `1234`
   - Fonds d'urgence: `5678`
3. Cliquez **➖ Retirer**

**Note**: Si vous retirez avant la date/objectif, une pénalité de 3,50€ sera appliquée.

## Test des paiements (Stripe)

1. Allez dans **Abonnement**
2. Cliquez **S'abonner maintenant**
3. Utilisez les cartes de test Stripe:
   - **Succès**: `4242 4242 4242 4242`
   - Expiration: `12/25`
   - CVC: `123`
4. Remplissez l'email et cliquez **Subscribe**

Après, vous verrez "Abonnement activé!" et vous pourrez créer vos propres coffres.

## Dépannage

### Erreur: "DATABASE_URL not found"
- Vérifiez que le fichier `.env.local` existe
- Vérifiez que le `DATABASE_URL` est correct
- Redémarrez le serveur: `Ctrl+C` puis `npm run dev`

### Erreur: "Cannot connect to database"
- Vérifiez que PostgreSQL est en cours d'exécution
- Vérifiez les identifiants de connexion
- En Windows: Services > PostgreSQL
- Si vous utilisez Supabase, assurez-vous que la chaîne DATABASE_URL est correcte

### Paiement Stripe non fonctionnel
- Vérifiez que `STRIPE_SECRET_KEY` commence par `sk_test_`
- Assurez-vous d'être en mode **TEST** sur Stripe Dashboard
- Vérifiez que `STRIPE_PRICE_ID` existe

### Erreur: "Module not found: next-auth"
```bash
npm install next-auth
# réessayez: npm run dev
```

## Commandes utiles

```bash
# Démarrer l'application
npm run dev

# Build pour production
npm build

# Migrations Prisma
npx prisma migrate dev
npx prisma migrate deploy (production)

# Vérifier la base de données
npx prisma studio

# Réinitialiser la base (attention: supprime tout)
npx prisma migrate reset
```

## Structure des fichiers importants

```
.env.local                    # Variables d'environnement (à créer)
src/
├── app/api/auth/            # Routes d'authentification
├── app/api/vaults/          # API des coffres
├── app/api/stripe/          # Webhooks Stripe
├── app/app/                 # Pages protégées
└── lib/                      # Utilitaires (auth, db, etc)
prisma/
├── schema.prisma            # Définition de la base
└── seed.ts                  # Données de démo
```

## Prochaines étapes

1. Explorez les coffres et testez les dépôts/retraits
2. Créez un nouveau compte avec votre email
3. Testez l'abonnement Stripe
4. Modifiez les paramètres de rappels
5. Consultez le code et personnalisez!

## Support

Si vous avez des problèmes:
1. Vérifiez les logs du serveur (terminal)
2. Ouvrez la console du navigateur (F12 > Console)
3. Vérifiez le fichier `.env.local`
4. Essayez: `npm install` à nouveau

---

✨ Vous êtes prêt à coder! Bon développement!
