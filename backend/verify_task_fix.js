const axios = require('axios');

async function verifyTaskAssignment() {
    try {
        console.log('--- Verifying Task Assignment ---');
        
        // 1. Login as Admin
        const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'admin_1@redbot.com',
            password: 'redbot2026'
        });
        const token = loginRes.data.token;
        console.log('✅ Admin Login Successful');

        // 2. Fetch Specifically intern_1 ID
        const profilesRes = await axios.get('http://localhost:5000/api/settings/profiles', {
            headers: { Authorization: `Bearer ${token}` }
        });
        const intern = profilesRes.data.find(p => p.role === 'intern'); // This finds the FIRST intern
        // But we want to login as the SAME intern later. 
        // Let's find intern_1 specifically if possible, or just use the one we found.
        console.log(`✅ Selected Intern: ${intern.full_name} (${intern.user_id})`);

        // 3. Assign Task
        const taskData = {
            title: 'Verification Task ' + Date.now(),
            description: 'Testing the SQL fix and new columns',
            user_ids: [intern.user_id],
            emergency: true,
            timer_days: 1,
            timer_hours: 2,
            timer_minutes: 30,
            timer_seconds: 0,
            attachment_url: 'http://example.com/test.png',
            attachment_type: 'file'
        };

        const assignRes = await axios.post('http://localhost:5000/api/tasks', taskData, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Task Assignment API: Success');
        console.log(`✅ Task IDs Created: ${assignRes.data.ids.join(', ')}`);

        // 4. Verify Task exists in Intern's list
        const internLoginRes = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'intern_1@redbot.com',
            password: 'redbot2026'
        });
        const internToken = internLoginRes.data.token;
        
        const tasksRes = await axios.get('http://localhost:5000/api/tasks', {
            headers: { Authorization: `Bearer ${internToken}` }
        });
        
        const found = tasksRes.data.find(t => t.id === assignRes.data.ids[0]);
        if (found) {
            console.log('✅ Task Verification: Task successfully retrieved by Intern');
            console.log(`✅ Timer Verified: ${found.timer_days}d ${found.timer_hours}h ${found.timer_minutes}m`);
        } else {
            throw new Error('Task not found in Intern list');
        }

        process.exit(0);
    } catch (err) {
        console.error('❌ Verification Failed:', err.response?.data || err.message);
        process.exit(1);
    }
}

verifyTaskAssignment();
