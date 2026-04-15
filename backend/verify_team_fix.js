const axios = require('axios');
const { io } = require('socket.io-client');

async function verifyTeamMessaging() {
    try {
        console.log('--- Verifying Team Messaging ---');
        
        // 1. Login as Admin
        const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'admin_1@redbot.com',
            password: 'redbot2026'
        });
        const token = loginRes.data.token;
        const adminId = loginRes.data.user.id;
        console.log('✅ Admin Login Successful');

        // 2. Create a Team
        const teamRes = await axios.post('http://localhost:5000/api/teams', {
            name: 'Verification Team ' + Date.now(),
            description: 'Testing team messaging',
            user_ids: [] // Just the admin for now
        }, { headers: { Authorization: `Bearer ${token}` }});
        const teamId = teamRes.data.id;
        console.log(`✅ Team Created: ${teamRes.data.name} (${teamId})`);

        // 3. Connect Socket and Join Team
        const socket = io('http://localhost:5000');
        socket.emit('register', adminId);
        socket.emit('join_team', teamId);
        console.log('✅ Socket Registered and Joined Team Room');

        // 4. Send Team Message via REST (which triggers socket broadcast)
        // Note: The TeamsPage uses socket.emit('send_message'), but we can also test the REST endpoint.
        // Let's test the socket emit specifically as that's what the UI does.
        
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                socket.disconnect();
                reject(new Error('Timeout waiting for team message broadcast'));
            }, 5000);

            socket.on('receive_message', (data) => {
                if (data.teamId === teamId) {
                    console.log('✅ Team Message Received via Socket broadcast!');
                    clearTimeout(timeout);
                    socket.disconnect();
                    resolve();
                }
            });

            socket.emit('send_message', {
                senderId: adminId,
                teamId: teamId,
                content: 'Hello Team!',
                type: 'text'
            });
            console.log('✅ Team Message Emitted');
        });

    } catch (err) {
        console.error('❌ Verification Failed:', err.message);
        process.exit(1);
    }
}

verifyTeamMessaging().then(() => {
    console.log('✅ All Team Verification Steps Passed!');
    process.exit(0);
});
