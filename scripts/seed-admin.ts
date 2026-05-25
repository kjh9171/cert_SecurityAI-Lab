import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@certsecuaudit.com';
  const existingAdmin = await prisma.user.findUnique({ where: { email } });

  if (existingAdmin) {
    console.log('Admin user already exists:', email);
    return;
  }

  const hashedPassword = await bcrypt.hash('Admin1234!', 10);

  const admin = await prisma.user.create({
    data: {
      name: '관리자',
      email,
      password: hashedPassword,
      role: 'ADMIN',
       planType: 'ENTERPRISE',
    },
  });

  console.log('Admin user created:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
