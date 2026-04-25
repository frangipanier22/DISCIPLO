# 🚀 Guide de déploiement - Coffre Discipline

Déployer Coffre Discipline en production sur Vercel et autres cloud platforms.

## Option 1: Vercel (Recommandé)

Vercel est le créateur de Next.js et offre le meilleur support.

### Étapes

1. **Connecter le repo GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Aller sur https://vercel.com**
   - Authentifier avec GitHub
   - Cliquer "New Project"
   - Sélectionner le repo `coffre-discipline`
   - Framework: Next.js (auto-détecté)

3. **Configuration des variables d'environnement**
   - Dans Vercel Dashboard → Settings → Environment Variables
   - Ajouter toutes les variables:
   ```
   DATABASE_URL (production DB)
   NEXTAUTH_URL=https://votre-domaine.vercel.app
   NEXTAUTH_SECRET=<nouveau-secret-prod>
   STRIPE_*=<clés LIVE Stripe>
   GOOGLE_*=<clés OAuth>
   RESEND_API_KEY=<clé Resend>
   NODE_ENV=production
   ```

4. **Database setup (Vercel Postgres ou autre)**
   - Option A: Ajouter Vercel Postgres dans Vercel Dashboard
   - Option B: Utiliser Supabase (recommandé)
   - Option C: Railway, PlanetScale, etc.

5. **Déployment**
   - Cliquer "Deploy"
   - Vercel construit et déploie l'app
   - URL sera: `https://coffre-discipline.vercel.app`

6. **Post-deployment**
   - Tester la connexion: visitez l'URL
   - Mettre à jour `NEXTAUTH_URL` si custom domain
   - Configurer webhooks Stripe vers la bonne URL

---

## Option 2: Railway.app

Plate-forme simple pour déployer des apps Node.js + PostgreSQL.

### Étapes

1. **Créer compte et connecter GitHub**
   - Aller sur https://railway.app
   - Authentifier avec GitHub

2. **Créer le projet**
   - Cliquer "Create New Project"
   - Sélectionner "GitHub repo"
   - Sélectionner `coffre-discipline`

3. **Ajouter PostgreSQL**
   - Dans Railway Dashboard, "Add Service"
   - Sélectionner "PostgreSQL"
   - La base sera auto-créée

4. **Variables d'environnement**
   - Railway génère `DATABASE_URL` automatiquement
   - Ajouter dans Variables:
   ```
   NEXTAUTH_URL=https://votre-railway-domain.up.railway.app
   NEXTAUTH_SECRET=<secret>
   STRIPE_*=<clés>
   ... (tous les autres)
   ```

5. **Déploiement**
   - Railway auto-déploie en push sur GitHub
   - URL sera: `https://votre-app-prod.up.railway.app`

---

## Option 3: Heroku (Legacy, moins recommandé)

Heroku arrête son service gratuit. Utiliser Vercel ou Railway.

```bash
heroku login
heroku create coffre-discipline
heroku config:set DATABASE_URL=postgresql://...
git push heroku main
```

---

## Post-déploiement: Stripe Webhooks

Important pour synchroniser les abonnements! ⚠️

### Configuration du webhook

1. **Aller dans Stripe Dashboard**
   - "Developers" → "Webhooks"
   - Cliquer "+ Add endpoint"

2. **Entrer l'URL de production**
   ```
   https://votre-domaine.com/api/stripe/webhook
   ```

3. **Sélectionner les événements**
   ```
   ✓ customer.subscription.created
   ✓ customer.subscription.updated
   ✓ customer.subscription.deleted
   ```

4. **Copier le signing secret**
   ```
   whsec_live_ABC123XYZ...
   ```

5. **Mettre à jour l'env var**
   - Ajouter `STRIPE_WEBHOOK_SECRET=whsec_live_...` dans votre platform

---

## Base de données: Migration en production

### Avec Supabase

```bash
# Connection string depuis Supabase Dashboard
export DATABASE_URL="postgresql://user:password@host.supabase.co:5432/postgres"

# Appliquer les migrations
npx prisma migrate deploy

# Ou sync schema
npx prisma db push
```

### Avec Railway/Vercel Postgres

- La base est auto-créée
- Migrations appliquées automatiquement via Prisma

### Seed données en prod (OPTIONNEL)

```bash
# ATTENTION: Ceci écrase les données!
npm run db:seed
```

Ne PAS faire en production avec données réelles.

---

## Domaine personnalisé

### Vercel
1. "Settings" → "Domains"
2. Ajouter votre domaine (ex: coffrediscipline.com)
3. Ajouter les records DNS fournis
4. Attendre la validation (5-10 min)

### Railway
1. "Settings" → "Networking"
2. Ajouter custom domain
3. Voir les records DNS à ajouter
4. Attendre la propagation

---

## Monitoring en production

### Errors et logs
- **Vercel**: Dashboard → "Functions" → logs
- **Railway**: Dashboard → "Deployments" → logs

### Email des erreurs
- Ajouter `Sentry` pour erreur tracking (optionnel)
- Ajouter LogRocket pour user session replay

### Uptime monitoring
- Utiliser UptimeRobot (gratuit): https://uptimerobot.com
- Configuration: POST vers `/api/health` endpoint

---

## Performance et optimisation

### Images
```typescript
// next/image auto-optimise les images
import Image from 'next/image';
<Image src="/hero.jpg" width={1200} height={600} priority />
```

### Bundling
```bash
npm run build
# Analyse: npx @next/bundle-analyzer
```

### Database queries
- Prisma auto-cache les requêtes
- Ajouter indexes sur les tables principales:
  ```sql
  CREATE INDEX idx_vault_userId ON Vault(userId);
  CREATE INDEX idx_transaction_vaultId ON Transaction(vaultId);
  CREATE INDEX idx_penalty_userId ON Penalty(userId);
  ```

---

## Security en production

### HTTPS
- Vercel/Railway forcent HTTPS automatiquement ✓

### Secrets
- Ne jamais logger les tokens/keys ✓
- Utiliser le secret manager du platform

### CORS
- Configurer les domains autorisés
- Éviter les données sensibles en `NEXT_PUBLIC_*`

### Rate limiting
- Ajouter un middleware pour les endpoints d'API
- Utiliser `Upstash` ou `Redis` si besoin

---

## Troubleshooting production

### "Database connection refused"
```
✓ Vérifier DATABASE_URL
✓ Vérifier que la BD est up
✓ Vérifier les IPs allowlist (si cloud DB)
```

### "Stripe webhook failing"
```
✓ Vérifier STRIPE_WEBHOOK_SECRET
✓ Vérifier que endpoint URL est exacte
✓ Tester avec Stripe CLI localement
```

### "NextAuth session not working"
```
✓ Vérifier NEXTAUTH_SECRET changé
✓ Vérifier NEXTAUTH_URL correspond au domaine
✓ Vérifier les cookies third-party ont support
```

### "Emails pas envoyés"
```
✓ Vérifier RESEND_API_KEY
✓ Vérifier domain approuvé dans Resend
✓ Check spam folder
```

---

## Checklist de déploiement

### Avant de déployer
- [ ] Tous les tests passent (`npm test`)
- [ ] Production build réussit (`npm run build`)
- [ ] Variables d'env complètes
- [ ] Database migrations testées
- [ ] Stripe LIVE keys prêtes
- [ ] Custom domain acheté (optionnel)
- [ ] SSL cert auto-généré (gratuit)

### À déployer
- [ ] Push code sur GitHub
- [ ] Connecter à Vercel/Railway
- [ ] Configurer env vars
- [ ] Migrer la DB
- [ ] Tester l'app
- [ ] Configurer webhooks Stripe
- [ ] Ajouter monitoring

### Post-déploiement
- [ ] Tester signup/signin
- [ ] Tester créer un coffre
- [ ] Tester Stripe checkout
- [ ] Check logs pour erreurs
- [ ] Ajouter backup DB
- [ ] Setup alertes

---

**Vous êtes prêt pour la production! 🎉**

Questions? Consultez les docs de votre plate-forme de déploiement.
