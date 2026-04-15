const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const multer = require('multer');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PATCH", "PUT", "DELETE"]
    }
});

let port = process.env.PORT || 5000;

// Socket.io injection so routes can emit events
app.use((req, res, next) => {
    req.io = io;
    next();
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Multer Storage Configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// Generic Upload Endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    res.json({ 
        url: fileUrl, 
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
    });
});

// Global Activity Logging Middleware
const db = require('./db');
const crypto = require('crypto');

app.use(async (req, res, next) => {
    // We wait for the request to finish so we can log the result if needed
    res.on('finish', async () => {
        if (req.user && req.method !== 'GET') { // Log all modifications
            try {
                const path = req.originalUrl;
                let panel = 'System';
                if (path.includes('projects')) panel = 'Projects';
                else if (path.includes('tasks')) panel = 'TaskTrack';
                else if (path.includes('attendance')) panel = 'Attendance';
                else if (path.includes('courses')) panel = 'Course';
                else if (path.includes('teams')) panel = 'Teams';
                else if (path.includes('chat')) panel = 'Chat';

                await db.query(
                    'INSERT INTO activity_logs (id, user_id, email, panel_name, action, details) VALUES (?, ?, ?, ?, ?, ?)',
                    [
                        crypto.randomUUID(), 
                        req.user.id, 
                        req.user.email || 'N/A', 
                        panel, 
                        `${req.method} ${path}`, 
                        JSON.stringify({ body: req.body, query: req.query })
                    ]
                );
            } catch (err) {
                console.error('Logging failed:', err);
            }
        }
    });
    next();
});

// Define routes here as we migrate them
const authRoutes = require('./routes/authRoutes');
const usersRoutes = require('./routes/usersRoutes');
const tasksRoutes = require('./routes/tasksRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const newsRoutes = require('./routes/newsRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const coursesRoutes = require('./routes/coursesRoutes');
const remindersRoutes = require('./routes/remindersRoutes');

const projectsRoutes = require('./routes/projectsRoutes');
const projectsV2Routes = require('./routes/projectsV2Routes');
const teamsRoutes = require('./routes/teamsRoutes');
const chatRoutes = require('./routes/chatRoutes');
const ticketsRoutes = require('./routes/ticketsRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const calendarRoutes = require('./routes/calendarRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/chat', chatbotRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/reminders', remindersRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/projects-v2', projectsV2Routes);
app.use('/api/teams', teamsRoutes);
app.use('/api/chat-realtime', chatRoutes);
app.use('/api/tickets', ticketsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/calendar', calendarRoutes);

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'RedBot Orbit API is running with MySQL connection' });
});

const connectedUsers = new Map(); // socketId -> userId
const userSockets = new Map(); // userId -> Set of socketIds

io.on('connection', (socket) => {
    console.log('A user connected via WebSocket:', socket.id);

    socket.on('register', async (userId) => {
        try {
            connectedUsers.set(socket.id, userId);
            if (!userSockets.has(userId)) {
                userSockets.set(userId, new Set());
            }
            userSockets.get(userId).add(socket.id);
            
            // Update last_seen in database
            await db.execute('UPDATE profiles SET last_seen = NOW() WHERE user_id = ?', [userId]);

            // AUTO-JOIN TEAM ROOMS
            const [teams] = await db.execute('SELECT team_id FROM team_members WHERE user_id = ?', [userId]);
            teams.forEach(t => {
                socket.join(`team_${t.team_id}`);
                console.log(`[SOCKET] User ${userId} auto-joined team room: team_${t.team_id}`);
            });

            // Broadcast online status
            io.emit('online_users', Array.from(userSockets.keys()));
            console.log(`[SOCKET] User ${userId} registered on socket ${socket.id}`);
        } catch (err) {
            console.error('[SOCKET] Registration error:', err);
        }
    });

    // Real-time Chat
    socket.on('send_message', async (data) => {
        try {
            // Save to database
            const messageId = crypto.randomUUID();
            await db.execute(
                'INSERT INTO messages (id, sender_id, recipient_id, team_id, content, type, attachment_url, attachment_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    messageId, 
                    data.senderId, 
                    data.recipientId || null, 
                    data.teamId || null, 
                    data.content, 
                    data.type || 'text',
                    data.attachment?.url || null,
                    data.attachment?.name || null
                ]
            );

            const [msgData] = await db.execute(`
                SELECT m.*, p.full_name as sender_name, p.avatar_url as sender_avatar
                FROM messages m
                JOIN profiles p ON m.sender_id = p.user_id
                WHERE m.id = ?
            `, [messageId]);

            const broadcastData = { 
                ...data, 
                id: data.id || messageId, // Use client-provided ID if available for sync
                createdAt: new Date().getTime(),
                senderName: msgData[0]?.sender_name,
                senderAvatar: msgData[0]?.sender_avatar
            };

            if (data.teamId) {
                console.log(`[SOCKET] Broadcasting team message to room team_${data.teamId}`);
                socket.broadcast.to(`team_${data.teamId}`).emit('receive_message', broadcastData);
            } else if (data.recipientId) {
                console.log(`[SOCKET] Broadcasting direct message from ${data.senderId} to ${data.recipientId}`);
                const recipientSockets = userSockets.get(data.recipientId);
                if (recipientSockets) {
                    recipientSockets.forEach(sId => io.to(sId).emit('receive_message', broadcastData));
                }
                // Also send to sender's OTHER sockets (not current one)
                const senderSockets = userSockets.get(data.senderId);
                if (senderSockets) {
                    senderSockets.forEach(sId => {
                        if (sId !== socket.id) io.to(sId).emit('receive_message', broadcastData);
                    });
                }
            }

            // Notification: Emit global update for counts
            if (data.recipientId) {
                io.emit('notification_count_update', { userId: data.recipientId });
            }
        } catch (err) {
            console.error('[SOCKET] Message propagation error:', err);
        }
    });

    socket.on('join_team', (teamId) => {
        socket.join(`team_${teamId}`);
        console.log(`Socket ${socket.id} joined team room: team_${teamId}`);
    });

    socket.on('leave_team', (teamId) => {
        socket.leave(`team_${teamId}`);
    });

    // Real-time Projects
    socket.on('update_project_phase', (data) => {
        socket.broadcast.emit('project_phase_updated', data);
    });

    // Real-time Teams
    socket.on('team_created', (team) => {
        io.emit('new_team_added', team);
        io.emit('system_beep', { type: 'team_created' });
    });

    socket.on('disconnect', () => {
        const userId = connectedUsers.get(socket.id);
        if (userId) {
            connectedUsers.delete(socket.id);
            const sockets = userSockets.get(userId);
            if (sockets) {
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    userSockets.delete(userId);
                }
            }
            io.emit('online_users', Array.from(userSockets.keys()));
        }
        console.log('User disconnected:', socket.id);
    });
});

const startServer = (p) => {
    server.listen(p, () => {
        console.log(`\n🚀 The Backend is Running Sucessfully !`);
        console.log(`🔗 Access at: http://localhost:${p}`);
        console.log(`📡 WebSockets enabled on port ${p}\n`);
    });

    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.log(`\n⚠️  Port ${p} is busy, trying ${p + 1}...`);
            startServer(p + 1);
        } else {
            console.error('\n❌ Server Startup Error:', err);
        }
    });
};

startServer(Number(port));
