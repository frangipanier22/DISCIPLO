# Changelog - Coffre Discipline

## [0.1.0] - 2024-01-XX - MVP Launch

### ✨ Nouveautés
- 🔐 Création et gestion de coffres-forts avec codes de déverrouillage
- 💰 Système de dépôt et retrait d'argent virtuel
- 📏 Deux types de verrouillage: par date ou par objectif de montant
- ⚠️ Système de pénalités (3,50€) pour retraits avant conditions
- 📊 Dashboard avec statistiques en temps réel
- 💳 Abonnement Stripe (9,99€/mois)
- 🔑 Authentification avec email/password et Google OAuth
- 📧 Système de rappels motivants (préparation pour emails)
- 📱 Interface responsive avec Tailwind CSS
- 🗄️ Base de données PostgreSQL avec Prisma ORM

### 🛠️ Backend
- Next.js API Routes (Route Handlers)
- NextAuth.js pour l'authentification
- Stripe Subscriptions intégration
- Webhooks Stripe pour synchronisation d'abonnements
- Ledger interne (simulation financière)

### 🎨 Frontend
- Landing page marketing
- Pages d'authentification (signup/signin)
- Dashboard avec statistiques
- Gestion des coffres (CRUD)
- Pages de détail des coffres
- Page d'abonnement
- Page de pénalités
- Page de paramètres et rappels
- Composants réutilisables (VaultCard, TransactionHistory, StatsPanel)

### 🧪 Tests
- Tests unitaires (Jest) pour utilitaires
- Tests e2e (Playwright) pour flows principaux
- Test de signup/signin
- Test de visualisation des coffres

### 📚 Documentation
- README.md
- SETUP.md (guide d'installation détaillé)
- ARCHITECTURE.md (flux et structure)
- CHANGELOG.md (ce fichier)

### ⚠️ Limitations MVP
- Rappels motivants: endpoint manuel (async crons en production)
- Pénalités: affichées mais pas payables (future feature)
- Montants: simulation uniquement (pas d'argent réel)
- Pas d'intégration bancaire
- Pas d'export de données
- Pas d'historique de transactions détaillé au-delà de 30j

---

## Prochaines versions (Roadmap)

### v0.2.0 - Améliorations Premium
- [ ] Crons automatiques pour rappels motivants (Vercel Crons)
- [ ] Envoi d'emails réels (Resend intégration complète)
- [ ] Page de paiement des pénalités via Stripe
- [ ] Historique des transactions illimité
- [ ] Export de données (CSV/PDF)

### v0.3.0 - Social & Gamification
- [ ] Partage de coffres avec famille/amis (read-only)
- [ ] Système de badges et achievements
- [ ] Leaderboard d'épargne
- [ ] Défis d'épargne collectifs

### v1.0.0 - Production Ready
- [ ] Intégration bancaire réelle (Plaid, Solarwinds)
- [ ] Vrais virements bancaires
- [ ] Multi-devise
- [ ] Mobile app (React Native)
- [ ] 2FA/sécurité renforcée
- [ ] Support client 24/7
- [ ] Conformité RGPD/PSD2

---

## Support et Contributions

Pour rapporter un bug ou proposer une feature: https://github.com/...

---

**Version actuelle**: 0.1.0 (MVP)
**Date de release**: Mars 2024
**Status**: En développement
