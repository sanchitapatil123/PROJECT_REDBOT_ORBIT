const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    try {
        const hashedPasswordAdmin = await bcrypt.hash('admin123', 10);
        const hashedPasswordUser = await bcrypt.hash('user123', 10);
        
        // Check if role exists
        const adminRole = await prisma.role.findUnique({ where: { role_name: 'admin' } });
        const seniorRole = await prisma.role.findUnique({ where: { role_name: 'senior' } });

        // Upsert admin
        await prisma.user.upsert({
            where: { email: 'admin@redbot.com' },
            update: { 
                username: 'admin',
                password: hashedPasswordAdmin
            },
            create: {
                email: 'admin@redbot.com',
                username: 'admin',
                password: hashedPasswordAdmin,
                redbot_id: 'redbot_admin_direct',
                role_id: adminRole.id,
                profile: { create: { full_name: 'Admin User' } }
            }
        });

        // Upsert user1
        await prisma.user.upsert({
            where: { email: 'user1@redbot.com' },
            update: { 
                username: 'user1',
                password: hashedPasswordUser
            },
            create: {
                email: 'user1@redbot.com',
                username: 'user1',
                password: hashedPasswordUser,
                redbot_id: 'redbot_user1_direct',
                role_id: seniorRole.id,
                profile: { create: { full_name: 'Standard User' } }
            }
        });

        console.log('✅ Accounts admin/admin123 and user1/user123 created/updated successfully.');
    } catch (err) {
        console.error(err);
    } finally {
        await prisma.$disconnect();
    }
}

main();
