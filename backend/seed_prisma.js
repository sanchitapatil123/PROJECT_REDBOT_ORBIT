const prisma = require('./prismaClient');
const bcrypt = require('bcryptjs');

async function seed() {
    const panels = [
        { role: 'admin', prefix: 'admin', count: 10, dept: 'Management' },
        { role: 'team_leader', prefix: 'leader', count: 10, dept: 'Management' },
        { role: 'senior', prefix: 'senior', count: 10, dept: 'Technical' },
        { role: 'junior', prefix: 'junior', count: 5, dept: 'Technical' },
        { role: 'intern', prefix: 'intern', count: 5, dept: 'Technical' }
    ];
    
    const password = 'redbot@2026';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('--- Reseeding Prisma 3NF Schema with Standardized RedBot Credentials ---');

    try {
        // Clear existing data
        await prisma.loginLog.deleteMany({});
        await prisma.profile.deleteMany({});
        await prisma.setting.deleteMany({});
        await prisma.teamMember.deleteMany({});
        await prisma.message.deleteMany({});
        await prisma.team.deleteMany({});
        await prisma.user.deleteMany({});
        
        // 1. Create Roles
        const rolesToCreate = ['admin', 'team_leader', 'senior', 'junior', 'intern'];
        const roleMap = {};

        for (const roleName of rolesToCreate) {
            const role = await prisma.role.upsert({
                where: { role_name: roleName },
                update: {},
                create: { role_name: roleName }
            });
            roleMap[roleName] = role.id;
        }
        console.log('✅ Roles established.');

        let redbotCounter = 1;
        for (const p of panels) {
            for (let i = 1; i <= p.count; i++) {
                const redbotId = `redbot2026${redbotCounter++}`;
                const email = `${p.prefix}_${i}@redbot.com`;
                const fullName = `${p.role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} ${i}`;

                // Create User and Profile in a single transaction
                await prisma.user.create({
                    data: {
                        redbot_id: redbotId,
                        email: email,
                        password: hashedPassword,
                        role_id: roleMap[p.role],
                        profile: {
                            create: {
                                status: 'Active',
                                joined_date: new Date()
                            }
                        },
                        settings: {
                            create: {
                                theme: 'dark',
                                notifications: true
                            }
                        }
                    }
                });

                console.log(`[PRISMA] Created ${p.role}: ${email} / ${redbotId} / ${password}`);
            }
        }

        console.log('\n✅ Database population complete.');
        process.exit(0);
    } catch (err) {
        console.error('❌ Seeding Failed:', err);
        process.exit(1);
    }
}

seed();
