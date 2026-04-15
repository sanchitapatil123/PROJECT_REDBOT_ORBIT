const axios = require('axios');

async function verify() {
    try {
        console.log('--- Verifying Intern Access ---');
        
        // 1. Login as Intern
        const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'intern_1@redbot.com',
            password: 'redbot2026'
        });
        const token = loginRes.data.token;
        console.log('✅ Login Successful as Intern');

        // 2. Test /api/users
        const usersRes = await axios.get('http://localhost:5000/api/users', {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`✅ /api/users: Received ${usersRes.data.length} users (Expected >0)`);

        // 3. Test /api/settings/profiles
        const profilesRes = await axios.get('http://localhost:5000/api/settings/profiles', {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`✅ /api/settings/profiles: Received ${profilesRes.data.length} profiles (Expected >0)`);

        process.exit(0);
    } catch (err) {
        console.error('❌ Verification Failed:', err.response?.data || err.message);
        process.exit(1);
    }
}

verify();
