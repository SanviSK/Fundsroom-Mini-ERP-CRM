import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const usersToSeed = [
  {
    name: 'Admin User',
    email: 'admin@fundsroom.com',
    password: 'AdminPass123',
    role: Role.ADMIN,
  },
  {
    name: 'Sales Agent',
    email: 'sales@fundsroom.com',
    password: 'SalesPass123',
    role: Role.SALES,
  },
  {
    name: 'Warehouse Keeper',
    email: 'warehouse@fundsroom.com',
    password: 'WarehousePass123',
    role: Role.WAREHOUSE,
  },
  {
    name: 'Accounts Manager',
    email: 'accounts@fundsroom.com',
    password: 'AccountsPass123',
    role: Role.ACCOUNTS,
  },
];

async function main() {
  console.log('Seeding database with test users...');

  for (const user of usersToSeed) {
    const existingUser = await prisma.user.findUnique({
      where: { email: user.email },
    });

    if (!existingUser) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      const createdUser = await prisma.user.create({
        data: {
          name: user.name,
          email: user.email,
          password: hashedPassword,
          role: user.role,
        },
      });
      console.log(`Seeded User: ${createdUser.name} (${createdUser.role}) - Email: ${createdUser.email}`);
    } else {
      console.log(`User already exists: ${existingUser.name} (${existingUser.role})`);
    }
  }

  console.log('\n==================================================');
  console.log('TEST LOGIN CREDENTIALS:');
  console.log('--------------------------------------------------');
  usersToSeed.forEach((u) => {
    console.log(`Role: ${u.role}`);
    console.log(`Email: ${u.email}`);
    console.log(`Password: ${u.password}`);
    console.log('--------------------------------------------------');
  });
  console.log('==================================================\n');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
