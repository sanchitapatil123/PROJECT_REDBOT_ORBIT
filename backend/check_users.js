const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const users = await prisma.user.findMany({
    take: 5,
    select: { email: true, redbot_id: true }
  });
  console.log('Sample Users:', JSON.stringify(users, null, 2));
  process.exit(0);
}

check();
