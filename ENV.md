# 🔧 Variables d'environnement - Coffre Discipline

Ce document liste toutes les variables d'environnement requises pour fonctionner.

## Variables requises (MVP)

### Database
```
DATABASE_URL=postgresql://user:password@host:5432/coffre_discipline
```
- Type: PostgreSQL connection string
- Exemple local: `postgresql://postgres:password@localhost:5432/coffre_discipline`
- Exemple Supabase: `postgresql://[user]:[password]@[host].supabase.co:5432/postgres`
- Exemple Neon: `postgresql://[user]:[password]@[host].neon.tech/[db]?sslmode=require`

### NextAuth
```
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-random-secret-32-chars-min
```
- `NEXTAUTH_URL`: URL complète de l'app (sans slash final)
  - Dev: `http://localhost:3000`
  - Prod: `https://coffrediscipline.com`
- `NEXTAUTH_SECRET`: Clé secrète pour les tokens JWT/sessions
  - Générez avec: `openssl rand -base64 32`

### Stripe (Mode TEST requis pour MVP)
```
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY
STRIPE_SECRET_KEY=sk_test_YOUR_KEY
STRIPE_WEBHOOK_SECRET=whsec_test_YOUR_KEY
STRIPE_PRICE_ID=price_test_YOUR_PRICE
```
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Clé publique Stripe (commence par `pk_test_`)
  - ⚠️ PREFIX: `NEXT_PUBLIC_` = exposée au frontend (normal pour key publique)
- `STRIPE_SECRET_KEY`: Clé secrète Stripe (commence par `sk_test_`)
  - ✅ SECRET: Jamais exposé au client
- `STRIPE_WEBHOOK_SECRET`: Signature pour les webhooks (commence par `whsec_test_`)
  - Utilisé pour valider les payloads Stripe
- `STRIPE_PRICE_ID`: ID du plan récurrent (exemple: `price_test_abc123xyz`)

### App Configuration
```
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```
- `NEXT_PUBLIC_APP_URL`: URL racine accessible au frontend
  - Utilisée pour les redirects post-paiement Stripe
- `NODE_ENV`: Environnement Node
  - `development`, `production`, ou `test`

---

## Variables optionnelles (pour évolutions)

### Google OAuth
```
GOOGLE_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_SECRET=your-google-client-secret
```
- Pour activer "Sign in with Google"
- Obtenir via Google Cloud Console
- Laisser vide pour désactiver

### Email (Resend)
```
RESEND_API_KEY=re_YOUR_KEY
```
- Pour envoyer les rappels motivants par email
- Obtenir via https://resend.com
- Laisser vide pour MVP (les rappels restent in-app)

### Sécurité avancée
```
REMINDERS_SECRET=your-secret-for-reminder-endpoint
```
- Clé secrète pour endpoint `/api/reminders/run`
- Utilisé pour autoriser les crons externes
- Défaut: `dev-secret` en développement

---

## 📋 Checklist de configuration

### Développement local

- [ ] PostgreSQL installé et tournant
- [ ] `.env.local` créé dans la racine du projet
- [ ] `DATABASE_URL` pointant vers votre DB locale
- [ ] `NEXTAUTH_URL=http://localhost:3000`
- [ ] `NEXTAUTH_SECRET` généré
- [ ] `STRIPE_*` clés obtenues (mode TEST)
- [ ] Tester: `npm run dev`

### Avant production

- [ ] `NODE_ENV=production`
- [ ] `NEXTAUTH_URL=https://votre-domaine.com`
- [ ] `NEXTAUTH_SECRET` = secret aléatoire (min 32 chars)
- [ ] `STRIPE_*` clés LIVE (pas test!)
- [ ] `DATABASE_URL` pointe vers DB production
- [ ] Variables définies dans le dashboard Vercel/Heroku/etc
- [ ] Webhooks Stripe reconfigurés vers domaine prod
- [ ] HTTPS forcé
- [ ] Backup de la DB

---

## 🔒 Bonnes pratiques de sécurité

1. **Ne jamais commiter `.env` ou `.env.local`**
   - Déjà dans `.gitignore`

2. **Les clés STRIPE_SECRET_KEY ne vont jamais dans le frontend**
   - Utiliser `NEXT_PUBLIC_` seulement pour les clés publiques
   - Les clés secrètes vont dans les route handlers (backend)

3. **En production, utiliser un gestionnaire de secrets**
   - Vercel Environments
   - HashiCorp Vault
   - AWS Secrets Manager
   - Google Secret Manager

4. **Rotation régulière des clés**
   - Changer `NEXTAUTH_SECRET` tous les 6 mois
   - Réinitialiser les clés Stripe si compromise

5. **Logs sécurisés**
   - Ne jamais logger les clés secrètes
   - Ne jamais exposer les codes de coffres

---

## 🚨 Erreurs courantes

### "DATABASE_URL not found"
```
✅ Solution: Vérifiez que .env.local existe et contient DATABASE_URL
```

### "STRIPE_SECRET_KEY undefined"
```
✅ Solution: Vérifiez que STRIPE_SECRET_KEY est dans .env.local
```

### "Invalid API Key provided"
```
✅ Solution: Vérifiez que vous utilisez les clés TEST (pk_test_, sk_test_)
            En production, utiliser les clés LIVE (pk_live_, sk_live_)
```

### "Webhook secret doesn't match"
```
✅ Solution: Vérifier STRIPE_WEBHOOK_SECRET dans .env.local
            Recréer le webhook dans Stripe Dashboard si nécessaire
```

### "NextAuth session not working"
```
✅ Solution: Vérifier NEXTAUTH_URL et NEXTAUTH_SECRET
            Vérifier que la BD contient la table Session (migrations exécutées)
```

---

# Exemple .env.local complet

```env
# === DATABASE ===
DATABASE_URL="postgresql://postgres:password@localhost:5432/coffre_discipline"

# === NEXTAUTH ===
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generated-secret-min-32-chars-from-openssl"

# === STRIPE (TEST KEYS) ===
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_51234567890abcdef1234567890"
STRIPE_SECRET_KEY="sk_test_abc123xyz789def123xyz789"
STRIPE_WEBHOOK_SECRET="whsec_test_1234567890abcdef1234567890abcdef"
STRIPE_PRICE_ID="price_test_abc123xyz"

# === GOOGLE OAUTH (OPTIONAL) ===
GOOGLE_ID="123456789.apps.googleusercontent.com"
GOOGLE_SECRET="google_secret_xyz"

# === EMAIL (OPTIONAL) ===
RESEND_API_KEY="re_abc123xyz"

# === APP CONFIG ===
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"
```

---

Besoin d'aide? Consultez SETUP.md pour le guide complet.
