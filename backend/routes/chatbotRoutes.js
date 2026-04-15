const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const crypto = require('crypto');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Fetch chat history
router.get('/', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const [rows] = await db.query(
            'SELECT * FROM chat_history WHERE user_id = ? ORDER BY created_at ASC',
            [userId]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch chat history' });
    }
});

// Send message to Gemini and store chat
router.post('/send', auth, async (req, res) => {
    try {
        const { message } = req.body;
        const userId = req.user.id;
        
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // 1. Store user message in DB
        const userMsgId = crypto.randomUUID();
        await db.query(
            `INSERT INTO chat_history (id, user_id, role, message) VALUES (?, ?, 'user', ?)`,
            [userMsgId, userId, message]
        );

        if (req.io) {
            req.io.emit('chat_update', { userId, id: userMsgId, role: 'user', message });
        }

        let botReply = '';

        // Internal Interception Logic (Business Rules)
        const lowerMsg = message.toLowerCase();
        if (lowerMsg.includes('attendance today') || lowerMsg.includes('my attendance')) {
            const today = new Date().toISOString().split('T')[0];
            const [att] = await db.query('SELECT status, check_in_time FROM attendance WHERE user_id = ? AND date = ?', [userId, today]);
            if (att.length > 0) {
                botReply = `Your attendance status today is **${att[0].status}**. Check-in time: ${att[0].check_in_time || 'N/A'}.`;
            } else {
                botReply = "You haven't checked in today yet.";
            }
        } 
        else if (lowerMsg.includes('apply leave') || lowerMsg.includes('apply for leave')) {
            botReply = "You can apply for leave easily from the Calendar or Attendance tab on your dashboard. Would you like me to guide you there?";
        }
        else {
            // External Call to Gemini AI with HR Context using official SDK
            try {
                const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
                const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

                // Fetch user specific context if needed
                const [userLeaves] = await db.query('SELECT status, leave_type, start_date FROM leaves WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [userId]);
                let context = "You are an AI HR Assistant for RedBot Orbit. ";
                if (userLeaves.length > 0) {
                    context += `The user's latest leave request is for ${userLeaves[0].leave_type} starting ${userLeaves[0].start_date}, currently ${userLeaves[0].status}. `;
                }

                const result = await model.generateContent(`${context} Keep your answers brief, professional, and helpful. User asks: ${message}`);
                const response = await result.response;
                botReply = response.text();
                
            } catch (aiErr) {
                console.error('Gemini API Error:', aiErr.message);
                if (aiErr.message.includes('404') || aiErr.message.includes('API key')) {
                    botReply = "I'm currently unable to connect to my AI brain due to an API configuration issue. Please check the backend logs.";
                } else if (aiErr.message.includes('rate limit') || aiErr.message.includes('Resource has been exhausted')) {
                    botReply = "I'm receiving too many requests right now. Please try again in a moment.";
                } else {
                    botReply = `I'm having trouble processing your request right now. (Error: ${aiErr.message})`;
                }
            }
        }

        if (!botReply) botReply = "I'm sorry, I couldn't understand that.";

        // 2. Store bot response in DB
        const botMsgId = crypto.randomUUID();
        await db.query(
            `INSERT INTO chat_history (id, user_id, role, message) VALUES (?, ?, 'bot', ?)`,
            [botMsgId, userId, botReply]
        );

        if (req.io) {
            req.io.emit('chat_update', { userId, id: botMsgId, role: 'bot', message: botReply });
        }

        res.json({ id: botMsgId, role: 'bot', message: botReply });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to process chat message' });
    }
});

// Clear Chat History
router.delete('/clear', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        await db.query('DELETE FROM chat_history WHERE user_id = ?', [userId]);
        
        if (req.io) {
            req.io.emit('chat_clear', { userId });
        }
        
        res.json({ message: 'Chat history cleared' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to clear chat' });
    }
});

module.exports = router;
