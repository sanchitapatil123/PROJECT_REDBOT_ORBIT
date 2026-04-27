const express = require('express');
const router = express.Router();
const multer = require('multer');
const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const auth = require('../middleware/auth');

// Configure Multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = path.join(__dirname, '../uploads/events');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

const bcrypt = require('bcryptjs');

router.get('/health', (req, res) => {
    res.json({ success: true, message: 'Events API is online and tactical' });
});

// ----- LOGIN (Legacy Support for Events Hub) -----
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await req.db.query(`
            SELECT u.id, u.username, u.password, r.role_name as role, p.full_name 
            FROM users u 
            JOIN roles r ON u.role_id = r.id 
            JOIN profiles p ON u.id = p.user_id 
            WHERE u.username = ? OR u.email = ?
        `, [username, username]);
        
        if (rows.length > 0) {
            const user = rows[0];
            const isMatch = await bcrypt.compare(password, user.password);
            if (isMatch) {
                // Remove password from response
                delete user.password;
                res.json({ success: true, user });
            } else {
                res.status(401).json({ success: false, message: 'Invalid credentials' });
            }
        } else {
            res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ----- GET ALL USERS (for generic dropdowns) -----
router.get('/users', async (req, res) => {
    try {
        const [rows] = await req.db.query(`
            SELECT u.id, u.username, p.full_name, r.role_name as role 
            FROM users u 
            JOIN profiles p ON u.id = p.user_id 
            JOIN roles r ON u.role_id = r.id
        `);
        res.json({ success: true, users: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ----- EVENTS -----
router.get('/', async (req, res) => {
    try {
        const [events] = await req.db.query('SELECT * FROM events ORDER BY event_date DESC');

        // Dynamically update status based on current date
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let e of events) {
            const eDate = new Date(e.event_date);
            eDate.setHours(0, 0, 0, 0);

            if (eDate < today) {
                e.status = 'completed';
            } else if (eDate.getTime() === today.getTime()) {
                e.status = 'ongoing';
            } else {
                e.status = 'upcoming';
            }
        }

        res.json({ success: true, events });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.post('/', auth, async (req, res) => {
    const { title, type, event_date, total_budget, description, payment_deadline, created_by, participants } = req.body;
    try {
        await req.db.query('START TRANSACTION');

        // Insert event
        const [result] = await req.db.query(
            'INSERT INTO events (title, type, event_date, total_budget, description, payment_deadline, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [title, type, event_date, total_budget, description, payment_deadline || null, created_by]
        );
        const eventId = result.insertId;

        // Auto split budget and create notifications
        if (participants && participants.length > 0) {
            const splitAmount = (total_budget / participants.length).toFixed(2);
            for (let userId of participants) {
                await req.db.query(
                    'INSERT INTO event_participants (event_id, user_id, amount_due) VALUES (?, ?, ?)',
                    [eventId, userId, splitAmount]
                );

                // Add Notification for invited user (Sync with Orbit Notification Table)
                const notifId = require('crypto').randomUUID();
                await req.db.query(
                    'INSERT INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
                    [notifId, userId, 'New Event Invite', `You have been invited to ${title}. Contribution: Rs. ${splitAmount}`, 'event']
                );
                
                // Real-time emit
                if (req.io) {
                    req.io.emit(`notification_${userId}`, { 
                        id: notifId, 
                        title: 'New Event Invite', 
                        message: `You have been invited to ${title}. Contribution: Rs. ${splitAmount}`, 
                        type: 'event' 
                    });
                }
            }
        }

        await req.db.query('COMMIT');
        res.json({ success: true, eventId });
    } catch (err) {
        await req.db.query('ROLLBACK');
        console.error("EVENT CREATION ERROR:", err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.delete('/:id', async (req, res) => {
    const eventId = req.params.id;
    const { admin_id } = req.body;

    try {
        // Verify Admin Privileges First
        const [adminCheck] = await req.db.query('SELECT r.role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?', [admin_id]);
        if (adminCheck.length === 0 || (adminCheck[0].role_name !== 'admin' && adminCheck[0].role_name !== 'team_leader')) {
            return res.status(403).json({ success: false, message: 'Unauthorized. Only admins can delete events.' });
        }

        await req.db.query('START TRANSACTION');
        await req.db.query('DELETE FROM event_participants WHERE event_id = ?', [eventId]);
        await req.db.query('DELETE FROM event_photos WHERE event_id = ?', [eventId]);
        await req.db.query('DELETE FROM events WHERE id = ?', [eventId]);
        await req.db.query('COMMIT');
        res.json({ success: true, message: 'Event successfully deleted.' });
    } catch (err) {
        await req.db.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error during deletion.' });
    }
});

router.get('/:id/history', async (req, res) => {
    const eventId = req.params.id;
    try {
        const [event] = await req.db.query('SELECT * FROM events WHERE id = ?', [eventId]);
        if (event.length === 0) return res.status(404).json({ success: false, message: 'Event not found' });

        const [participants] = await req.db.query('SELECT COUNT(*) as total FROM event_participants WHERE event_id = ?', [eventId]);
        const [collected] = await req.db.query('SELECT SUM(amount_paid) as total_collected FROM event_participants WHERE event_id = ?', [eventId]);

        res.json({
            success: true,
            event: event[0],
            total_participants: participants[0].total,
            total_collected: collected[0].total_collected || 0,
            contribution_per_person: participants[0].total > 0 ? (event[0].total_budget / participants[0].total).toFixed(2) : 0
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.get('/:eventId/participants/:userId', async (req, res) => {
    const { eventId, userId } = req.params;
    try {
        const [rows] = await req.db.query('SELECT * FROM event_participants WHERE event_id = ? AND user_id = ?', [eventId, userId]);
        if (rows.length > 0) {
            res.json({ success: true, participant: rows[0] });
        } else {
            res.json({ success: true, participant: null });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ----- PAYMENTS -----
router.post('/payment/pay-online', auth, upload.single('payment_proof'), async (req, res) => {
    const { event_id, user_id, amount } = req.body;
    let screenshotUrl = null;
    if (req.file) {
        screenshotUrl = '/uploads/events/' + req.file.filename;
    } else {
        return res.status(400).json({ success: false, message: 'Screenshot is required.' });
    }

    try {
        await req.db.query(
            'UPDATE event_participants SET payment_status = ?, amount_paid = ?, screenshot_url = ? WHERE event_id = ? AND user_id = ?',
            ['paid', amount, screenshotUrl, event_id, user_id]
        );
        res.json({ success: true, message: 'Payment confirmed successfully!' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error during payment submission' });
    }
});

// ----- LEADERBOARD -----
router.get('/leaderboard/:eventId', auth, async (req, res) => {
    const eventId = req.params.eventId;
    try {
        const [participants] = await req.db.query(`
            SELECT ep.*, p.full_name, u.username 
            FROM event_participants ep 
            JOIN users u ON ep.user_id = u.id 
            JOIN profiles p ON u.id = p.user_id
            WHERE ep.event_id = ?
        `, [eventId]);

        let total_collected = 0;
        let pending_amount = 0;
        const paid_list = [];
        const pending_list = [];

        participants.forEach(p => {
            if (p.payment_status === 'paid') {
                total_collected += parseFloat(p.amount_paid);
                paid_list.push(p);
            } else {
                pending_amount += parseFloat(p.amount_due);
                pending_list.push(p);
            }
        });

        res.json({
            success: true,
            total_collected,
            pending_amount,
            paid_list,
            pending_list
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.get('/leaderboard/:eventId/download', async (req, res) => {
    const eventId = req.params.eventId;
    const token = req.query.token;
    if (!token) return res.status(401).send('Unauthorized');
    try {
        const [event] = await req.db.query('SELECT title FROM events WHERE id = ?', [eventId]);
        if (event.length === 0) return res.status(404).send('Event not found');

        const [participants] = await req.db.query(`
            SELECT ep.*, p.full_name 
            FROM event_participants ep 
            JOIN users u ON ep.user_id = u.id 
            JOIN profiles p ON u.id = p.user_id
            WHERE ep.event_id = ?
        `, [eventId]);

        const doc = new PDFDocument();
        let filename = `Leaderboard_${eventId}.pdf`;
        res.setHeader('Content-disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-type', 'application/pdf');

        doc.pipe(res);
        doc.fontSize(20).text(`Leaderboard: ${event[0].title}`, { align: 'center' });
        doc.moveDown();

        const paid = participants.filter(p => p.payment_status === 'paid');
        const pending = participants.filter(p => p.payment_status !== 'paid');

        doc.fontSize(16).text('Paid List:', { underline: true });
        paid.forEach(p => {
            doc.fontSize(12).text(`${p.full_name}: Rs.${p.amount_paid}`);
        });

        doc.moveDown();
        if (pending.length > 0) {
            doc.fontSize(16).text('Pending List:', { underline: true });
            pending.forEach(p => {
                doc.fontSize(12).text(`${p.full_name}: Rs.${p.amount_due} (Pending)`);
            });
        }
        doc.end();
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error generating PDF');
    }
});

// ----- POLLS -----
router.post('/polls', auth, async (req, res) => {
    const { question, options, admin_id, meeting_link } = req.body;
    try {
        await req.db.query('START TRANSACTION');
        const [pollResult] = await req.db.query('INSERT INTO polls (question, created_by, meeting_link) VALUES (?, ?, ?)', [question, admin_id, meeting_link || null]);
        const pollId = pollResult.insertId;

        for (let opt of options) {
            if (opt && opt.trim() !== '') {
                await req.db.query('INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)', [pollId, opt]);
            }
        }

        // Notify all users about the new poll (except the admin themselves)
        const [users] = await req.db.query('SELECT id FROM users WHERE id != ?', [admin_id]);
        for (let u of users) {
            const notifId = require('crypto').randomUUID();
            await req.db.query(
                'INSERT INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
                [notifId, u.id, 'New Poll', `A new poll has been created: "${question}"`, 'poll']
            );
            if (req.io) {
                req.io.emit(`notification_${u.id}`, {
                    id: notifId,
                    title: 'New Poll',
                    message: `A new poll has been created: "${question}"`,
                    type: 'poll'
                });
            }
        }

        await req.db.query('COMMIT');
        res.json({ success: true, pollId });
    } catch (err) {
        await req.db.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.get('/polls', auth, async (req, res) => {
    const userId = req.query.user_id;
    try {
        const [polls] = await req.db.query('SELECT * FROM polls WHERE is_active = TRUE AND created_at >= NOW() - INTERVAL 24 HOUR ORDER BY created_at DESC');
        for (let poll of polls) {
            const [options] = await req.db.query('SELECT * FROM poll_options WHERE poll_id = ?', [poll.id]);
            for (let opt of options) {
                const [votes] = await req.db.query('SELECT COUNT(*) as vote_count FROM poll_votes WHERE option_id = ?', [opt.id]);
                opt.vote_count = votes[0].vote_count;

                let myVote = [];
                if (userId) {
                    [myVote] = await req.db.query('SELECT id FROM poll_votes WHERE option_id = ? AND user_id = ?', [opt.id, userId]);
                }
                opt.my_vote = myVote.length > 0;
            }
            poll.options = options;
        }
        res.json({ success: true, polls });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.delete('/polls/:id', async (req, res) => {
    const pollId = req.params.id;
    const { admin_id } = req.body;
    try {
        const [adminCheck] = await req.db.query('SELECT r.role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?', [admin_id]);
        if (adminCheck.length === 0 || adminCheck[0].role_name !== 'admin') {
            return res.status(403).json({ success: false, message: 'Unauthorized. Only admins can delete polls.' });
        }
        await req.db.query('DELETE FROM polls WHERE id = ?', [pollId]);
        res.json({ success: true, message: 'Poll successfully deleted.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error during deletion.' });
    }
});

router.post('/polls/vote', async (req, res) => {
    const { poll_id, option_id, user_id } = req.body;
    try {
        const [existing] = await req.db.query('SELECT id, option_id FROM poll_votes WHERE poll_id = ? AND user_id = ?', [poll_id, user_id]);
        if (existing.length > 0) {
            if (existing[0].option_id === parseInt(option_id)) {
                await req.db.query('DELETE FROM poll_votes WHERE id = ?', [existing[0].id]);
                return res.json({ success: true, message: 'Vote removed.' });
            } else {
                await req.db.query('UPDATE poll_votes SET option_id = ? WHERE id = ?', [option_id, existing[0].id]);
                return res.json({ success: true, message: 'Vote updated successfully!' });
            }
        } else {
            await req.db.query('INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES (?, ?, ?)', [poll_id, option_id, user_id]);
            res.json({ success: true, message: 'Vote recorded successfully!' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ----- EVENT PHOTOS (HISTORY) -----
router.post('/:id/photos', upload.single('photo'), async (req, res) => {
    const eventId = req.params.id;
    const fileUrl = req.file ? `/uploads/events/${req.file.filename}` : null;
    if (!fileUrl) return res.status(400).json({ success: false, message: 'No file uploaded' });
    try {
        await req.db.query('INSERT INTO event_photos (event_id, photo_url) VALUES (?, ?)', [eventId, fileUrl]);
        res.json({ success: true, message: 'Photo uploaded successfully', url: fileUrl });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.get('/:id/photos', async (req, res) => {
    const eventId = req.params.id;
    try {
        const [photos] = await req.db.query('SELECT * FROM event_photos WHERE event_id = ?', [eventId]);
        res.json({ success: true, photos });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ----- AI DESCRIPTION GENERATOR -----
router.post('/generate-description', auth, async (req, res) => {
    const { title, type } = req.body;
    if (!process.env.GEMINI_API_KEY) {
        return res.json({ success: true, description: "Join us for an amazing event!" });
    }
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = `Write a short, engaging, 3-sentence invitation for a company event titled "${title}" of type "${type}". Professional yet enthusiastic.`;
        const result = await model.generateContent(prompt);
        res.json({ success: true, description: result.response.text() });
    } catch (err) {
        console.error("AI Generation Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ----- NOTIFICATIONS -----
router.get('/notifications/:userId', async (req, res) => {
    const userId = req.params.userId;
    try {
        const [rows] = await req.db.query(
            'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
            [userId]
        );
        res.json({ success: true, notifications: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
