const axios = require('axios');

async function test() {
  try {
    const res = await axios.post('http://localhost:5000/api/auth/login', {
      redbot_id: 'redbot20261',
      password: 'redbot@2026'
    });
    console.log('Login Success:', res.data);
  } catch (err) {
    console.log('Login Failed:', err.response?.data || err.message);
  }
}

test();
