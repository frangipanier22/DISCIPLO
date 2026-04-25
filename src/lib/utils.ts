// Fichier de rétrocompatibilité - voir utils-client.ts et utils-server.ts

// Réexporter les fonctions côté client
export { cn, formatCurrency, centsToDollars, dollarsToCents, getProgressPercentage, isDateInFuture, daysUntilDate } from './utils-client';

// Réexporter les fonctions côté serveur (à utiliser seulement côté serveur)
export { hashPassword, verifyPassword } from './utils-server';

