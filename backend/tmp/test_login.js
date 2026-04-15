const axios = require('axios');

async function testLogin() {
    try {
        console.log('Testing login for intern_1@redbot.com...');
        const res = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'intern_1@redbot.com',
            password: 'password123',
            full_name: 'Sanchita Patil',
            role: 'intern'
        });
        console.log('Success! Response:', res.data);
    } catch (err) {
        console.error('Failed! Error:', err.response?.data || err.message);
    }
}

testLogin();
