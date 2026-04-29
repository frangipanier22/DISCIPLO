import { NextRequest } from 'next/server';

// All translatable UI strings (source: French)
const FR_STRINGS = [
  "Tableau de bord","Mes coffres","Statistiques","Messages","Coffre Fort","Simulateur","Convertisseur",
  "Mode Sombre","Mode Clair","Déconnexion","Chargement...","Bonjour","Retour au tableau de bord",
  "Coffres Duo","Inviter un partenaire","Email du partenaire","Choisir un coffre","Recherche...",
  "Envoi...","Envoyer l'invitation","Aucun compte trouvé","Pas d'abonnement Premium/Annuel",
  "Aucun coffre. Créer","Sélectionnez un coffre","Entrez un email",
  "Ce compte n'est pas éligible au Duo.",
  "Total épargné","Coffres actifs","Objectif du mois","Coffres complétés",
  "Épargne vs Objectif","Progression de chaque coffre","Voir tout →","Voir tous →",
  "Aucun coffre créé","pour en créer un.","Rendez-vous dans",
  "Solo","✓ Complété","En cours","Épargné","Objectif","Gérer",
  "Activité récente","Type","Montant","Date","Aucune transaction récente",
  "Dépôt","Retrait","Pénalité",
  "Nouveau Coffre","Nom du coffre *","ex: Vacances d'été","Montant objectif (€) *",
  "Type de verrou","Objectif atteint","Date précise","Date de déverrouillage",
  "Code de déverrouillage *","Code secret pour retirer","Création...","Créer le coffre","Annuler",
  "Connexion","S'inscrire","Tarifs","Commencer","Se connecter","Mot de passe","Email",
  "Nom","Confirmer le mot de passe","Créer un compte","Déjà inscrit ?","Pas encore inscrit ?",
  "Erreur","Succès","Fermer","Enregistrer","Modifier","Supprimer","Confirmer","Oui","Non",
  "Notifications","Aucun message","Tout lire","Temps réel actif","Reconnexion…",
  "Connecté en temps réel","Hors ligne — reconnexion…",
  "Abonnement","Plan actuel","Mensuel","Annuel","Gratuit","Pro","Premium","Populaire",
  "S'abonner","Gérer l'abonnement","Abonnement actif","Abonnement inactif",
  "Paramètres","Mon compte","Changer le mot de passe","Supprimer le compte",
  "Mot de passe actuel","Nouveau mot de passe","Confirmer le nouveau mot de passe","Mettre à jour",
  "Coffres verrouillés","Verrouillé jusqu'au","Déverrouiller","Verrouiller","Déposer","Retirer",
  "Historique","Transactions","Aucune transaction","Épargne totale","Progression",
  "Objectif atteint !","Code incorrect","Montant insuffisant","Montant invalide",
  "Retrait effectué","Dépôt effectué","Invitations","Invitation acceptée","Invitation refusée",
  "En attente","Accepter","Refuser","Partenaire","Approbation requise","Demande de retrait",
  "Approuver","Rejeter","Simulation","Taux d'intérêt","Durée","Calculer","Résultat",
  "Intérêts générés","Capital final","Devise","Convertir","Taux de change","Montant converti",
  "Semaine","Mois","Année","Voir plus","Voir moins","Détails","Aide","Contact",
  "Conditions d'utilisation","Politique de confidentialité","À propos",
  "Bienvenue sur Disciplo","Économisez automatiquement",
  "Coffres illimités","Coffre Fort personnel","Pénalité fixe : 3,99€",
  "Pénalité personnalisable","Convertisseur de devises","Statistiques complètes",
  "Coffres partagés (duo)","Messagerie Disciplo","Recherche de membres Disciplo",
  "Économisez 30% par rapport au mensuel","La formule complète",
  "Pour commencer à épargner avec discipline","Choisir ce plan","Plan actif",
  "Coffre non trouvé","Accès refusé","Erreur serveur","Réessayer",
  "Vérification de l'email","Email vérifié","Renvoyer l'email",
  "Inscription réussie","Connexion réussie","Données sauvegardées",
  "Le remboursement sera crédité sur votre carte bancaire sous","5 à 10 jours ouvrés",
  "Invitation envoyée","Partager","Valider","Réinitialiser","Filtrer","Trier","Rechercher",
  "Nouveau","Créer","Ajouter","Sauvegarder","Quitter","Aucun élément",
  "Champ requis","Format invalide","Mots de passe différents","Email déjà utilisé",
  "Identifiants incorrects","Session expirée","Non autorisé",
  "Solde insuffisant","Coffre verrouillé","Coffre déverrouillé","Code de sécurité","Entrer le code",
  "Créer un coffre","Modifier le coffre","Supprimer le coffre","Nom du coffre",
  "Description","Montant cible","Date d'échéance",
  "Activé","Désactivé","Actif","Inactif","Complété","Annulé","Confirmé","Rejeté","Approuvé",
  "Aujourd'hui","Hier","Cette semaine","Ce mois","Cette année","À l'instant",
  "Marquer comme lu","Supprimer la notification","Effacer tout","Aucune notification",
  "En ligne","Hors ligne","Erreur de connexion",
  "Paiement accepté","Paiement refusé","Carte bancaire","Virement bancaire",
  "Frais","Total","Prix","Essai gratuit","Renouveler","Résilier",
  "Êtes-vous sûr ?","Cette action est irréversible",
  "Duo","Coffres partagés","sous 5 à 10 jours ouvrés","à partir de 1€",
  "économisez 60€","Abonnement","Abonné","Non abonné",
];

// Translate a single string using MyMemory free API
async function translateOne(text: string, targetLang: string): Promise<string> {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=fr|${targetLang}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return text;
    const data = await res.json() as { responseStatus: number; responseData: { translatedText: string } };
    if (data.responseStatus === 200 && data.responseData?.translatedText) {
      return data.responseData.translatedText;
    }
  } catch { /* timeout or network */ }
  return text;
}

export async function GET(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get('lang');
  if (!lang || lang === 'fr') {
    return Response.json({});
  }

  // Translate all strings in parallel (batches of 5 to respect rate limits)
  const result: Record<string, string> = {};
  const batchSize = 5;

  for (let i = 0; i < FR_STRINGS.length; i += batchSize) {
    const batch = FR_STRINGS.slice(i, i + batchSize);
    const translated = await Promise.all(batch.map(s => translateOne(s, lang)));
    batch.forEach((s, idx) => { result[s] = translated[idx]; });
  }

  return Response.json(result, {
    headers: {
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
