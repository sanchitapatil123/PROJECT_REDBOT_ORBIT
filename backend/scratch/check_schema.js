const pool = require('../db');
async function check() {
    try {
        const [projects] = await pool.query('DESCRIBE projects');
        console.log('PROJECTS TABLE:', projects);
        const [phases] = await pool.query('DESCRIBE project_phases');
        console.log('PHASES TABLE:', phases);
        const [members] = await pool.query('DESCRIBE project_members');
        console.log('MEMBERS TABLE:', members);
        const [assignees] = await pool.query('DESCRIBE project_phase_assignees');
        console.log('ASSIGNEES TABLE:', assignees);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
check();
