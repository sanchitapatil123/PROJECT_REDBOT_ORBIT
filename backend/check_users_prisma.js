const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const users = await prisma.user.findMany({
            include: {
                role: true,
                profile: true
            }
        });
        console.log('--- Current Users in Database ---');
        users.forEach(u => {
            console.log(`Email: ${u.email} | RedBot ID: ${u.redbot_id} | Role: ${u.role.role_name} | Name: ${u.profile?.full_name || 'N/A'}`);
        });
    } catch (err) {
        console.error('Error fetching users:', err);
    } finally {
        await prisma.$disconnect();
    }
}

main();
