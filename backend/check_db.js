const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const users = await prisma.user.findMany({
            where: {
                OR: [
                    { username: 'admin' },
                    { username: 'user1' },
                    { email: { startsWith: 'admin' } },
                    { email: { startsWith: 'user1' } }
                ]
            },
            include: { role: true }
        });
        console.log('--- Users ---');
        users.forEach(u => console.log(`${u.id}: ${u.username || u.email} (${u.role.role_name})`));
        
        const eventCount = await prisma.events.count();
        console.log('--- Events ---');
        console.log(`Total events: ${eventCount}`);
    } catch (err) {
        console.error(err);
    } finally {
        await prisma.$disconnect();
    }
}

main();
