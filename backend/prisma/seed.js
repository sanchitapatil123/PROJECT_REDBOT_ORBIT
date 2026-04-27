const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('--- Reseeding RedBot Orbit with Prisma (3NF) ---');

  // Purge existing data
  await prisma.activityLog.deleteMany();
  await prisma.courseProgress.deleteMany();
  await prisma.course.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();

  console.log('Creating Roles...');
  const roles = ['admin', 'team_leader', 'senior', 'junior', 'intern'];
  const roleMap = {};
  for (const r of roles) {
    const createdRole = await prisma.role.create({ data: { role_name: r } });
    roleMap[r] = createdRole.id;
  }

  const password = 'redbot@2026';
  const hashedPassword = await bcrypt.hash(password, 10);
  let redbotCounter = 1;

  const panels = [
    { role: 'admin', prefix: 'admin', count: 5, dept: 'Administration' },
    { role: 'team_leader', prefix: 'team', count: 5, dept: 'Operations' },
    { role: 'senior', prefix: 'senior', count: 10, dept: 'Technical' },
    { role: 'junior', prefix: 'junior', count: 10, dept: 'Technical' },
    { role: 'intern', prefix: 'intern', count: 10, dept: 'Technical' }
  ];

  console.log(`Creating 40 accounts with password: ${password}...`);

  for (const p of panels) {
    for (let i = 1; i <= p.count; i++) {
      const email = `${p.prefix}${i}@redbot.com`;
      const redbotId = `redbot2026${redbotCounter++}`;
      const fullName = `${p.role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} ${i}`;

      await prisma.user.create({
        data: {
          email,
          redbot_id: redbotId,
          password: hashedPassword,
          username: email.split('@')[0],
          role_id: roleMap[p.role],
          profile: {
            create: {
              full_name: fullName,
              about: `Official ${p.role} profile for ${fullName}`,
              status: 'Active',
            }
          },
          settings: {
            create: {
              theme: 'dark'
            }
          }
        }
      });
    }
  }

  // Create Tactical Courses
  console.log('Creating tactical courses...');
  const courses = [
    {
      title: 'Orbital Mechanics 101',
      description: 'Foundational principles of satellite trajectory and orbital synchronization.',
      category: 'Science',
      video_url: 'https://www.youtube.com/watch?v=kYmZ-I_V2z8',
      target_roles: JSON.stringify(['admin', 'senior', 'junior'])
    },
    {
      title: 'Tactical AI Integration',
      description: 'Advanced protocols for integrating neural networks into field operations.',
      category: 'Technology',
      video_url: 'https://www.youtube.com/watch?v=2e96O-iOatM',
      target_roles: JSON.stringify(['admin', 'team_leader', 'senior'])
    },
    {
      title: 'Industrial Automation Basics',
      description: 'Introduction to PLC systems and robotic arms in manufacturing.',
      category: 'Hardware',
      video_url: 'https://www.youtube.com/watch?v=kYmZ-I_V2z8',
      target_roles: JSON.stringify(['intern', 'junior'])
    }
  ];

  const createdCourses = [];
  for (const c of courses) {
    const created = await prisma.course.create({ data: c });
    createdCourses.push(created);
  }

  // Assign courses to users
  console.log('Assigning courses to users...');
  const allUsers = await prisma.user.findMany({ include: { role: true } });
  for (const u of allUsers) {
    const userRole = u.role.role_name;
    for (const c of createdCourses) {
      const targetRoles = JSON.parse(c.target_roles);
      if (targetRoles.includes(userRole)) {
        await prisma.courseProgress.create({
          data: {
            user_id: u.id,
            course_id: c.id,
            progress: Math.floor(Math.random() * 50),
            completed: false
          }
        });
      }
    }
  }

  console.log('✅ Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
