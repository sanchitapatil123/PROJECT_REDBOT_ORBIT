const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    try {
        const password = 'redbot@2026';
        const hashedPw = await bcrypt.hash(password, 10);
        
        const user = await prisma.user.update({
            where: { email: 'admin1@redbot.com' },
            data: { password: hashedPw }
        });
        
        console.log(`✅ Password successfully reset for ${user.email}`);
        console.log(`Email: admin1@redbot.com`);
        console.log(`Password: ${password}`);
    } catch (err) {
        console.error('❌ Failed to reset password:', err.message);
    } finally {
        await prisma.$disconnect();
    }
}

main();
