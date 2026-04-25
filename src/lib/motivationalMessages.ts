export const motivationalMessages = [
  "Chaque euro économisé est une victoire!",
  "Votre discipline vous rapproche de vos objectifs.",
  "L'épargne est une habitude, pas une punition.",
  "Vous êtes plus fort que vos tentations.",
  "Investir en vous-même, c'est le meilleur placement.",
  "Votre coffre-fort grandit, et vous aussi!",
  "La discipline d'aujourd'hui = la liberté de demain.",
  "Chaque retrait envisagé renforce votre caractère.",
  "Vous avez le contrôle de votre argent, pas l'inverse.",
  "L'épargne, c'est l'amour qu'on se porte.",
  "Continuez comme ça, vous êtes sur la bonne voie!",
  "Les petites économies font les grandes fortunes.",
  "Votre futur vous remercie déjà!",
  "La patience apporte les fruits les plus doux.",
  "Un jour à la fois, un euro à la fois.",
  "Vous avez plus de pouvoir que vous ne le croyez.",
  "L'épargne transforme les rêves en réalité.",
  "Ressentez la fierté d'avoir pris le contrôle!",
  "Votre discipline est votre superpouvoir.",
  "Chaque jour compte dans votre parcours.",
  "L'argent suit la discipline. Restez discipliné!",
  "Vous êtes champion de votre propre histoire.",
  "Le meilleur investissement: vous-même!",
  "Gardez les yeux sur le prix: votre liberté financière.",
  "C'est plus facile quand on a un plan.",
  "Vous faites une différence, croyez en vous!",
  "L'épargne est un acte de confiance envers vous.",
  "Votre portefeuille s'en remercie!",
  "Soyez fier de votre détermination!",
  "Vous allez y arriver, nous le savons!"
];

export function getRandomMotivationalMessage(): string {
  return motivationalMessages[
    Math.floor(Math.random() * motivationalMessages.length)
  ];
}
