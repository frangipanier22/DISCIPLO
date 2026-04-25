import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/utils-server';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding the database...');

  // Supprimer les données existantes
  await prisma.penalty.deleteMany({});
  await prisma.transaction.deleteMany({});
  await prisma.vault.deleteMany({});
  await prisma.subscription.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.account.deleteMany({});
  await prisma.user.deleteMany({});

  // Créer un utilisateur de démonstration
  const demoUser = await prisma.user.create({
    data: {
      email: 'demo@coffrediscipline.com',
      name: 'Utilisateur Démo',
      password: await hashPassword('password123'),
    },
  });

  console.log(`✅ Created user: ${demoUser.email}`);

  // Créer un abonnement actif pour cet utilisateur
  const subscription = await prisma.subscription.create({
    data: {
      userId: demoUser.id,
      status: 'active',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 jours
    },
  });

  console.log(`✅ Created subscription for ${demoUser.email}`);

  // Créer des coffres de démonstration
  const unlockCode1Hash = await hashPassword('1234');
  const unlockCode2Hash = await hashPassword('5678');

  const vault1 = await prisma.vault.create({
    data: {
      userId: demoUser.id,
      name: 'Vacances d\'été 2024',
      description: 'Fonds pour partir en vacances',
      goalAmount: 300000, // 3000€ en centimes
      balanceInCents: 150000, // 1500€
      lockType: 'date',
      lockUntilDate: new Date('2024-07-01'),
      unlockCodeHash: unlockCode1Hash,
    },
  });

  const vault2 = await prisma.vault.create({
    data: {
      userId: demoUser.id,
      name: 'Fonds d\'urgence',
      description: 'Épargne de sécurité pour les imprévus',
      goalAmount: 500000, // 5000€
      balanceInCents: 250000, // 2500€
      lockType: 'goal',
      unlockCodeHash: unlockCode2Hash,
    },
  });

  console.log(`✅ Created vaults: ${vault1.name} and ${vault2.name}`);

  // Ajouter des transactions
  await prisma.transaction.create({
    data: {
      vaultId: vault1.id,
      type: 'deposit',
      amountInCents: 100000,
      note: 'Dépôt initial',
    },
  });

  await prisma.transaction.create({
    data: {
      vaultId: vault1.id,
      type: 'deposit',
      amountInCents: 50000,
      note: 'Deuxième dépôt',
    },
  });

  await prisma.transaction.create({
    data: {
      vaultId: vault2.id,
      type: 'deposit',
      amountInCents: 250000,
      note: 'Fonds d\'urgence initial',
    },
  });

  console.log(`✅ Created transactions`);

  // Créer les paramètres de rappels
  await prisma.reminderSettings.create({
    data: {
      userId: demoUser.id,
      frequency: 'daily',
      hour: 9,
      enabled: true,
    },
  });

  console.log(`✅ Created reminder settings`);

  console.log('✨ Database seeding complete!');
  console.log('\n📚 Demo credentials:');
  console.log(`Email: ${demoUser.email}`);
  console.log(`Password: password123`);
  console.log('\n🔓 Unlock codes:');
  console.log(`Vault 1 (Vacances): 1234`);
  console.log(`Vault 2 (Fonds d'urgence): 5678`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
