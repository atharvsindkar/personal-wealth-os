import readline from 'readline';
import { prisma } from '../config/prisma.js';
import { hashPassword } from '../utils/password.js';
import { CategoryType } from '@prisma/client';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(query: string): Promise<string> {
  return new Promise((resolve) => rl.question(query, resolve));
}

const DEFAULT_CATEGORIES = [
  // Income categories
  { name: 'Salary', type: CategoryType.INCOME, icon: 'briefcase', color: '#10B981' },
  { name: 'Freelance', type: CategoryType.INCOME, icon: 'laptop', color: '#3B82F6' },
  { name: 'Business', type: CategoryType.INCOME, icon: 'building', color: '#6366F1' },
  { name: 'Interest & Dividends', type: CategoryType.INCOME, icon: 'trending-up', color: '#8B5CF6' },
  { name: 'Rental Income', type: CategoryType.INCOME, icon: 'home', color: '#EC4899' },
  { name: 'Refunds', type: CategoryType.INCOME, icon: 'rotate-ccw', color: '#14B8A6' },
  { name: 'Other Income', type: CategoryType.INCOME, icon: 'plus-circle', color: '#6B7280' },

  // Expense categories
  { name: 'Food & Dining', type: CategoryType.EXPENSE, icon: 'utensils', color: '#F59E0B' },
  { name: 'Groceries', type: CategoryType.EXPENSE, icon: 'shopping-cart', color: '#10B981' },
  { name: 'Shopping', type: CategoryType.EXPENSE, icon: 'shopping-bag', color: '#EC4899' },
  { name: 'Transportation', type: CategoryType.EXPENSE, icon: 'navigation', color: '#3B82F6' },
  { name: 'Fuel', type: CategoryType.EXPENSE, icon: 'fuel', color: '#EF4444' },
  { name: 'Housing & Rent', type: CategoryType.EXPENSE, icon: 'home', color: '#8B5CF6' },
  { name: 'Electricity & Utilities', type: CategoryType.EXPENSE, icon: 'zap', color: '#FBBF24' },
  { name: 'Internet & Mobile', type: CategoryType.EXPENSE, icon: 'wifi', color: '#06B6D4' },
  { name: 'Entertainment', type: CategoryType.EXPENSE, icon: 'film', color: '#A855F7' },
  { name: 'Healthcare & Medical', type: CategoryType.EXPENSE, icon: 'heart', color: '#EF4444' },
  { name: 'Travel', type: CategoryType.EXPENSE, icon: 'plane', color: '#3B82F6' },
  { name: 'Education', type: CategoryType.EXPENSE, icon: 'book', color: '#10B981' },
  { name: 'Personal Care', type: CategoryType.EXPENSE, icon: 'smile', color: '#F472B6' },
  { name: 'Subscriptions', type: CategoryType.EXPENSE, icon: 'repeat', color: '#6366F1' },
  { name: 'Family & Gifts', type: CategoryType.EXPENSE, icon: 'gift', color: '#F59E0B' },
  { name: 'Bank Charges & Fees', type: CategoryType.EXPENSE, icon: 'credit-card', color: '#9CA3AF' },
  { name: 'Other Expenses', type: CategoryType.EXPENSE, icon: 'tag', color: '#6B7280' },
];

async function main() {
  console.log('\n======================================================');
  console.log('   PERSONAL WEALTH OS — ADMINISTRATOR PROVISIONING    ');
  console.log('======================================================\n');

  try {
    const existingUser = await prisma.user.findFirst();
    if (existingUser) {
      console.log(`⚠️  An administrator account already exists: ${existingUser.email}`);
      const proceed = await question('Do you want to reset the password for this user? (y/N): ');
      if (proceed.toLowerCase() !== 'y') {
        console.log('Aborting provisioning.');
        process.exit(0);
      }
      const newPassword = await question('Enter new password (min 8 chars): ');
      if (newPassword.length < 8) {
        console.error('❌ Password must be at least 8 characters long.');
        process.exit(1);
      }
      const hash = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { passwordHash: hash, isLocked: false, failedLoginAttempts: 0 },
      });
      console.log('✅ Password successfully updated for existing administrator.');
      process.exit(0);
    }

    const email = (await question('Enter Administrator Email: ')).trim();
    if (!email || !email.includes('@')) {
      console.error('❌ Invalid email address.');
      process.exit(1);
    }

    const name = (await question('Enter Full Name: ')).trim();
    if (!name) {
      console.error('❌ Name cannot be empty.');
      process.exit(1);
    }

    const password = (await question('Enter Secure Password (min 8 characters): ')).trim();
    if (password.length < 8) {
      console.error('❌ Password must be at least 8 characters long.');
      process.exit(1);
    }

    console.log('\nGenerating Argon2id password hash...');
    const passwordHash = await hashPassword(password);

    console.log('Creating master user in database...');
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        passwordHash,
      },
    });

    console.log('Seeding default financial categories...');
    for (const cat of DEFAULT_CATEGORIES) {
      await prisma.category.create({
        data: {
          userId: user.id,
          name: cat.name,
          type: cat.type,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
        },
      });
    }

    // Create a default Cash account
    await prisma.bankAccount.create({
      data: {
        userId: user.id,
        bankName: 'Cash in Hand',
        accountNickname: 'Primary Cash Wallet',
        accountType: 'CASH',
        openingBalancePaise: 0n,
        currency: 'INR',
        notes: 'Dedicated cash tracking account',
      },
    });

    console.log('\n🎉 Administrator account provisioned successfully!');
    console.log(`   User ID: ${user.id}`);
    console.log(`   Email:   ${user.email}`);
    console.log(`   Name:    ${user.name}`);
    console.log('   Categories seeded: 23');
    console.log('   Default Cash Wallet initialized.');
    console.log('\nYou can now log in at the web dashboard.\n');
  } catch (err: any) {
    console.error('❌ Provisioning failed:', err.message || err);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main();
