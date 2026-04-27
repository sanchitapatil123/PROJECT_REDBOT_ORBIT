const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    const userCount = await prisma.user.count();
    const profileCount = await prisma.profile.count();
    const users = await prisma.user.findMany({
        include: { profile: true, role: true }
    });

    console.log(`Users: ${userCount}`);
    console.log(`Profiles: ${profileCount}`);
    users.forEach(u => {
        console.log(`- ${u.id}: ${u.email} | Role: ${u.role.role_name} | Name: ${u.profile?.full_name || 'N/A'}`);
    });
    process.exit(0);
}

check();
