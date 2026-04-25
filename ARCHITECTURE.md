# 🏗️ Architecture et flux Coffre Discipline

Cette doc explique l'architecture et les flux principaux de l'application.

## 1. Architecture globale

```
┌─────────────────────────────────────────────────────┐
│                    NEXT.JS FRONTEND                 │
│  (/src/app/app/*) + UI Components + Tailwind CSS    │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│              NEXT.JS API ROUTES (Backend)           │
│  /api/auth/* | /api/vaults/* | /api/stripe/*       │
└──────────────────────┬──────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        ▼              ▼              ▼
   [PostgreSQL]  [Stripe API]   [Resend Email]
   (Prisma ORM)  (Subscriptions) (Optional)
```

## 2. Flux d'authentification

```
Landing Page (/)
    ↓
Signup (/auth/signup) OR Signin (/auth/signin)
    ↓
POST /api/auth/signup (create user + hashed password + subscription)
OR
NextAuth signIn (credentials provider)
    ↓
Session créée (NextAuth cookie/JWT)
    ↓
Redirect → /app/dashboard
    ↓
[Protected Routes: Middleware NextAuth]
    ↓
Les pages /app/* vérifient la session et redirigent vers /auth/signin si nécessaire
```

**Clé**: NextAuth stocke la session en base (Session + VerificationToken tables)

## 3. Flux de création de coffre

```
User clique "Créer un coffre" (/app/vaults/new)
    ↓
Form: name, description, goalAmount, lockType, date/goal, unlockCode
    ↓
POST /api/vaults {
  name, goalAmount, lockType, lockUntilDate?, unlockCode
}
    ↓
Backend:
  1. Vérifier la session (getServerSession)
  2. Vérifier subscription.status === 'active'
  3. Hasher le code: bcrypt.hash(unlockCode)
  4. db.vault.create() avec unlockCodeHash
  5. Retourner le vault créé
    ↓
Frontend: Redirect → /app/vaults/[id]
```

**Sécurité**: Le code n'est jamais stocké en clair, seulement son hash bcrypt.

## 4. Flux de dépôt

```
User est dans /app/vaults/[id]
    ↓
Remplit: amount (montant à déposer)
    ↓
POST /api/vaults/[id]/deposit {amount}
    ↓
Backend:
  1. Vérifier la session
  2. Vérifier subscription.status === 'active'
  3. Vérifier que le vault appartient à l'user
  4. Créer une Transaction: {type: 'deposit', amountInCents}
  5. UPDATE vault SET balanceInCents += amountInCents
  6. Retourner le vault + transaction
    ↓
Frontend: Affiche le nouveau solde et la transaction dans l'historique
```

**Format**: Tous les montants en **centimes** (cents) pour éviter les erreurs de décimal.

Exemple: 10,50€ = 1050 cents

## 5. Flux de retrait (plus complexe)

```
User dans /app/vaults/[id]
    ↓
Remplit: amount + unlockCode
    ↓
POST /api/vaults/[id]/withdraw {amount, unlockCode}
    ↓
Backend:
  1. Vérifier la session
  2. Vérifier que vault appartient à user
  3. Vérifier le code: bcrypt.compare(unlockCode, vault.unlockCodeHash)
  4. Vérifier que balanceInCents >= amount
  5. Vérifier les règles de verrouillage:
     - Si lockType === 'date' AND lockUntilDate > now(): VIOLATION
     - Si lockType === 'goal' AND balanceInCents < goalAmount: VIOLATION
  6. Si VIOLATION:
     a. Créer une Penalty: {amountInCents: 350}
     b. Créer Transaction: {type: 'penalty'}
     c. Retourner: {isBreakingRules: true}
  7. Créer Transaction: {type: 'withdraw'}
  8. UPDATE vault SET balanceInCents -= amount
  9. Retourner le vault + penalty (optional)
    ↓
Frontend: Affiche "Retrait effectué" ± "Pénalité appliquée"
```

**Logique clé**:
- Le retrait EST AUTORISÉ même s'il viole les règles
- Mais une pénalité est appliquée (3,50€ = 350 centimes)
- La pénalité est enregistrée comme transaction de type 'penalty'

## 6. Flux d'abonnement (Stripe)

### Page /app/subscription

```
User clique "S'abonner maintenant"
    ↓
POST /api/stripe/checkout {}
    ↓
Backend:
  1. Vérifier la session
  2. Chercher ou créer Stripe Customer: {email, metadata: {userId}}
  3. Créer Stripe Checkout Session:
     - mode: 'subscription'
     - lineItems: [{price: STRIPE_PRICE_ID, quantity: 1}]
     - redirects: success_url / cancel_url
  4. Retourner checkoutUrl
    ↓
Frontend: window.location.href = checkoutUrl
    ↓
Redirection vers Stripe Checkout Page
    ↓
User remplit la carte (mode TEST)
    ↓
Stripe crée l'abonnement + envoie webhook
```

### Webhook /api/stripe/webhook

```
Stripe envoie POST /api/stripe/webhook avec signature
    ↓
Backend:
  1. Vérifier signature: stripe.webhooks.constructEvent()
  2. Selon event.type:
     - 'customer.subscription.created':
       → UPDATE subscription SET {stripeSubscriptionId, status: 'active', ...}
     - 'customer.subscription.updated':
       → UPDATE subscription SET {status, currentPeriodStart, currentPeriodEnd}
     - 'customer.subscription.deleted':
       → UPDATE subscription SET {status: 'canceled'}
    ↓
Retourner {received: true}
    ↓
User voit ses coffres déverrouillés et peut créer des nouveaux
```

**Détail important**: La DB stocke `stripeCustomerId` et `stripeSubscriptionId` pour synchronisation.

## 7. Modèle de données (Prisma)

```
User (1) ──────── (1) Subscription
  │
  ├─ (1..N) Vault ──────── (1..N) Transaction
  │                              │ type: 'deposit'|'withdraw'|'penalty'
  │                              │ amountInCents
  │
  └─ (1..N) Penalty


Vault:
  - id, userId, name, goalAmount, balanceInCents
  - lockType: 'date' | 'goal'
  - lockUntilDate?: Date
  - unlockCodeHash: string (bcrypt)
  - isActive: boolean

Transaction:
  - vaultId, type, amountInCents, createdAt
  - Utilisé pour l'historique

Penalty:
  - userId, vaultId, amountInCents (350 centimes = 3,50€)
  - status: 'due' | 'paid' (pour évolution future)
  - createdAt, paidAt?
```

## 8. Flux de rappels motivants

**MVP**: Endpoints manuels (à intégrer avec Vercel Crons ou un job service)

```
POST /api/reminders/run (avec Authorization: Bearer REMINDERS_SECRET)
    ↓
Backend:
  1. Récupérer l'heure actuelle
  2. Trouver tous les ReminderSettings où:
     - enabled === true
     - hour === currentHour
  3. Pour chaque user:
     a. Récupérer ses vaults
     b. Calculer totalSavings
     c. Prendre un message aléatoire from motivationalMessages[]
     d. FUTUR: envoyer email via Resend
     e. Retourner {sent: count, results: [...]}
```

En production, déclencher ce endpoint avec un CRON:
- Vercel Cron: `vercel.json`
- Job Queue: Inngest, Bull, etc.
- Cloud Scheduler: Google Cloud, AWS Events

## 9. Sécurité clé

1. **Authentification**:
   - NextAuth + session database
   - Cookies sécurisés (HTTPS en prod)
   - CSRF protection automatique

2. **Autorisation**:
   - `getServerSession()` dans chaque route API
   - Vérifier que les ressources (vault, penalty) appartiennent à l'utilisateur
   - Gating d'abonnement: `subscription.status === 'active'`

3. **Codes de coffre**:
   - Jamais en clair, seulement hash bcrypt
   - Validation avec `bcrypt.compare()` à chaque retrait

4. **Montants**:
   - Toujours en **centimes** (integers) pour éviter les erreurs décimales
   - Formatage en euros uniquement à l'affichage

5. **Stripe**:
   - Webhook signature vérifiée
   - Keys API stockées uniquement en variables d'env
   - Mode TEST pour MVP, LIVE en production

## 10. Flux de données côté frontend

```
useSession() → Session + User ID
    ↓
useEffect(() => {
  fetch('/api/vaults')
  → useState(vaults, subscription)
})
    ↓
Afficher les vaults avec VaultCard
    ↓
Clic sur un vault → [id]/page.tsx
    ↓
fetch('/api/vaults/[id]') → Détails + Historique
    ↓
User dépose/retire:
POST /api/vaults/[id]/deposit|withdraw
    ↓
setState(updatedVault) → Affichage instantané
```

**Pattern**: Fetch + setState pour optimisme (pas de rechargement FCP)

## 11. Évolutions futures (non-MVP)

1. **Paiement des pénalités**: Stripe add-ons
2. **Email réels**: Resend intégration complète
3. **Crons de rappels**: Vercel Crons ou job queue
4. **Intégration bancaire**: Plaid, Solarwinds, etc.
5. **Push notifications**: OneSignal, Firebase
6. **Analytics**: Posthog, Segment
7. **i18n**: Internationalisation (EN, ES, etc.)

---

**Bien compris?** Consultez les routes API et les composants pour les détails!
