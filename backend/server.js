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

const db = require('./db.js');

// Socket.io injection so routes can emit events
app.use((req, res, next) => {
    req.io = io;
    req.db = db;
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
const prisma = require('./prismaClient');

app.use(async (req, res, next) => {
    res.on('finish', async () => {
        if (req.user && req.method !== 'GET') {
            try {
                const path = req.originalUrl;
                let panel = 'System';
                if (path.includes('projects')) panel = 'Projects';
                else if (path.includes('tasks')) panel = 'TaskTrack';
                else if (path.includes('attendance')) panel = 'Attendance';
                else if (path.includes('courses')) panel = 'Course';
                else if (path.includes('teams')) panel = 'Teams';
                else if (path.includes('chat')) panel = 'Chat';

                await prisma.activityLog.create({
                    data: {
                        user_id: req.user.id,
                        action: `[${panel}] ${req.method} ${path} | Data: ${JSON.stringify({ body: req.body, query: req.query })}`
                    }
                });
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
const approvalsRoutes = require('./routes/approvalsRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const eventsRoutes = require('./routes/events.js');
const expenseRoutes = require('./routes/expenseRoutes');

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
app.use('/api/approvals', approvalsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/expenses', expenseRoutes);

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'RedBot Orbit API is running with Prisma 3NF' });
});

const connectedUsers = new Map(); // socketId -> userId
const userSockets = new Map(); // userId -> Set of socketIds

io.on('connection', (socket) => {
    console.log('A user connected via WebSocket:', socket.id);

    socket.on('register', async (userId) => {
        try {
            const uId = parseInt(userId);
            if (isNaN(uId)) return;

            connectedUsers.set(socket.id, uId);
            if (!userSockets.has(uId)) {
                userSockets.set(uId, new Set());
            }
            userSockets.get(uId).add(socket.id);
            socket.join(`user_${uId}`);
            
            // AUTO-JOIN TEAM ROOMS
            const memberships = await prisma.teamMember.findMany({
                where: { user_id: uId },
                select: { team_id: true }
            });
            memberships.forEach(m => {
                socket.join(`team_${m.team_id}`);
                console.log(`[SOCKET] User ${uId} auto-joined team room: team_${m.team_id}`);
            });

            // Broadcast online status
            io.emit('online_users', Array.from(userSockets.keys()).map(String));
            console.log(`[SOCKET] User ${uId} registered on socket ${socket.id}`);
        } catch (err) {
            console.error('[SOCKET] Registration error:', err);
        }
    });

    // Real-time Chat
    socket.on('send_message', async (data) => {
        try {
            const senderId = parseInt(data.senderId);
            const recipientId = data.recipientId ? parseInt(data.recipientId) : null;
            const teamId = data.teamId ? parseInt(data.teamId) : null;

            // Save to database via Prisma
            const message = await prisma.message.create({
                data: {
                    sender_id: senderId,
                    recipient_id: recipientId,
                    team_id: teamId,
                    content: data.content,
                    type: data.type || 'text',
                    attachment_url: data.attachment?.url || null,
                    attachment_name: data.attachment?.name || null
                },
                include: {
                    sender: {
                        include: { profile: true }
                    }
                }
            });

            const broadcastData = { 
                ...data, 
                id: message.id,
                createdAt: message.created_at.getTime(),
                senderName: message.sender.profile?.full_name || message.sender.profile?.about || message.sender.email,
                senderAvatar: message.sender.profile?.avatar_url
            };

            if (teamId) {
                console.log(`[SOCKET] Broadcasting team message to room team_${teamId}`);
                socket.broadcast.to(`team_${teamId}`).emit('receive_message', broadcastData);
            } else if (recipientId) {
                console.log(`[SOCKET] Broadcasting direct message from ${senderId} to ${recipientId}`);
                io.to(`user_${recipientId}`).emit('receive_message', broadcastData);
                // Also send to sender's OTHER sockets
                socket.broadcast.to(`user_${senderId}`).emit('receive_message', broadcastData);
            }

            if (recipientId) {
                io.emit('notification_count_update', { userId: recipientId });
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
            io.emit('online_users', Array.from(userSockets.keys()).map(String));
        }
        console.log('User disconnected:', socket.id);
    });
});

let currentPort = Number(port);

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.log(`\n⚠️  Port ${currentPort} is busy, trying ${currentPort + 1}...`);
        currentPort++;
        setTimeout(() => {
            server.listen(currentPort);
        }, 100);
    } else {
        console.error('\n❌ Server Startup Error:', err);
    }
});

const startServer = (p) => {
    currentPort = p;
    server.listen(p, () => {
        console.log(`\n🚀 The Backend is Running Sucessfully !`);
        console.log(`🔗 Access at: http://localhost:${p}`);
        console.log(`📡 WebSockets enabled on port ${p}\n`);
    });
};

startServer(currentPort);
