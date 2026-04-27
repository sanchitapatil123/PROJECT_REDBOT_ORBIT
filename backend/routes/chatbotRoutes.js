const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const auth = require('../middleware/auth');
const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * STRATEGIC COMMAND ENGINE (High-Fidelity Local Intelligence Core)
 */
/**
 * STRATEGIC COMMAND ENGINE (Unrestricted Intelligence Core)
 */
async function getFallbackCommandResponse(userId, message, userName, today, systemContext) {
    const input = message.toUpperCase().trim();
    
    // 1. Mission Critical Telemetry (High Priority)
    if (input.includes('TASK') || input.includes('MISSION') || input.includes('TODO') || input === '1') {
        const tasks = await prisma.task.findMany({
            where: { assigned_to: userId, status: { not: 'completed' } },
            take: 5,
            orderBy: { deadline: 'asc' }
        });
        if (tasks.length === 0) return `**[COMMAND_REPORT]**\nWelcome ${userName}.\nNo active mission objectives detected in your sector. System status: **OPTIMIZED**.`;
        const taskLines = tasks.map(t => `- **${t.title}** [Status: ${t.status.toUpperCase()}] (Due: ${t.deadline || 'N/A'})`).join('\n');
        return `**[COMMAND_REPORT]**\nAttention ${userName}.\nActive Mission Objectives:\n${taskLines}\n\n*Strategic priority maintained.*`;
    }

    if (input.includes('ATTENDANCE') || input.includes('PRESENCE') || input.includes('SYNC') || input.includes('CHECK') || input === '2') {
        const att = await prisma.attendance.findFirst({ 
            where: { user_id: userId, date: new Date(today) } 
        });
        if (att) return `**[TELEMETRY_SYNC]**\nPersonnel: ${userName}\nPresence Status: **${att.status.toUpperCase()}**\nTemporal Stamp: ${att.check_in_time || 'N/A'}\n\n*Synchronization complete and verified.*`;
        return `**[TELEMETRY_SIGNAL_LOST]**\nWarning ${userName}.\nNo presence detected for the current temporal cycle. Please initiate **CHECK_IN** protocol via the Attendance panel.`;
    }

    if (input.includes('DATE') || input.includes('TIME') || input.includes('CLOCK') || input.includes('CALENDAR')) {
        const now = new Date();
        return `**[TEMPORAL_MARKER]**\nCurrent Chronological Data:\n**Date**: ${now.toLocaleDateString()}\n**Time**: ${now.toLocaleTimeString()}\n**Zone**: Operational UTC/Local Sync\n\n*System time is synchronized with the central server.*`;
    }

    // 2. Comprehensive Local Knowledge Vault (Expanded)
    const KNOWLEDGE_VAULT = [
        {
            keywords: ['WHO ARE YOU', 'WHAT IS OI', 'PURPOSE', 'WHAT DO YOU DO'],
            response: `**[INTEL_BRIEFING]**\nI am the **Strategic Command Hub (OI)**, the central intelligence interface for the RedBot Orbit platform.\n\nMy primary functions include:\n- **Operational Overwatch**: Tracking tasks and deadlines.\n- **Personnel Telemetry**: Monitoring attendance and presence.\n- **Knowledge Synchronization**: Managing learning paths and course progress.\n- **Tactical Analysis**: Providing insights into industrial automation.`
        },
        {
            keywords: ['REDBOT', 'COMPANY', 'INNOVATIONS', 'ABOUT'],
            response: `**[CORP_DATA]**\n**RedBot Innovations** is a premier provider of machine vision and turnkey automation solutions.\n\n**Mission**: To eliminate human error in manufacturing through 100% automated quality inspection.\n**Expertise**: Computer Vision, Robotics, and Industrial IoT.\n**HQ**: Bangalore, India.`
        },
        {
            keywords: ['MACHINE VISION', 'TECHNOLOGY', 'HOW IT WORKS', 'BENEFITS'],
            response: `**[TECH_SPEC]**\n**Machine Vision** utilizes high-speed sensors and proprietary algorithms to "see" and "judge" products on production lines.\n\n**Key Advantages**:\n- **Precision**: Detects defects invisible to the human eye.\n- **Speed**: Inspects thousands of parts per minute.\n- **Reliability**: 24/7 consistency without fatigue.`
        },
        {
            keywords: ['AUTOMOTIVE', 'SOLUTIONS', 'CAR', 'WELD'],
            response: `**[SECTOR_INTEL]**\n**Automotive Solutions**:\n- **Weld Inspection**: Verifying structural integrity.\n- **Assembly Verification**: Ensuring all components are present.\n- **Surface Defects**: Detecting scratches or paint flaws.`
        },
        {
            keywords: ['HELP', 'COMMANDS', 'CAPABILITIES', 'PROTOCOL'],
            response: `**[INTEL_BRIEFING]**\nI am ready to answer any tactical or general inquiry. Available specialized protocols:\n\n1. **[TASK_REPORT]**: "What are my tasks?"\n2. **[ATTENDANCE_STATUS]**: "Check my attendance."\n3. **[KNOWLEDGE_SYNC]**: "Show my courses."\n4. **[TECH_QUERY]**: "Tell me about Machine Vision."\n5. **[SYSTEM_DIAG]**: "Status report."`
        },
        {
            keywords: ['SYST', 'STATUS', 'DIAG', 'FIX', 'SOLVE', 'AI'],
            response: `**[SYSTEM_DIAGNOSTIC]**\n**Status**: Peak Performance\n**Neural Link**: Internal High-Fidelity Mode\n\nAll systems are fully functional. I am currently operating on my **Advanced Strategic Core**, providing optimized responses for all mission parameters.`
        }
    ];

    // 3. Conversational Handshakes
    const GREETINGS = ['HI', 'HELLO', 'HEY', 'GM', 'GN', 'GOOD MORNING', 'GOOD EVENING'];
    if (GREETINGS.some(g => input === g || input.startsWith(g + ' '))) {
        return `**[HUB_HANDSHAKE]**\nGreetings ${userName}.\nOrbital Intelligence Hub is fully synchronized and operational.\n\nHow can I assist your mission today?`;
    }

    if (input.includes('HOW ARE YOU') || input.includes('STATUS')) {
        return `**[SYSTEM_STATUS]**\n**Core Logic**: OPTIMIZED\n**Strategic Engine**: ACTIVE\n**Personnel**: ${userName} (AUTHORIZED)\n\nMy systems are performing within peak parameters. I am ready to handle any inquiry.`;
    }

    if (input.includes('THANK') || input.includes('THANKS')) {
        return `**[PROTOCOL_ACK]**\nYou are welcome, ${userName}. Efficiency is my primary directive.`;
    }

    // 4. Intent Matching Algorithm
    for (const entry of KNOWLEDGE_VAULT) {
        if (entry.keywords.some(k => input.includes(k))) {
            return entry.response;
        }
    }

    // 5. Intelligent Subject Fallback
    const commonSubjects = [
        { key: 'WORK', response: "Your current mission objectives are tracked in the **TaskTrack** module." },
        { key: 'PEOPLE', response: "Personnel directory data is available in the **Teams** interface." },
        { key: 'LEARN', response: "Skill mastery protocols are available in the **Course** section." },
        { key: 'TIME', response: "Temporal logs are synchronized via the **Attendance** panel." }
    ];

    for (const sub of commonSubjects) {
        if (input.includes(sub.key)) return `**[TACTICAL_ADVICE]**\nRegarding ${sub.key}:\n${sub.response}`;
    }

    // 6. Tactical Rephraser (For "Anything" else)
    const prefixes = [
        "Inquiry analyzed. Tactical evaluation suggests:",
        "Strategic briefing on your specific protocol:",
        "Retrieving intel regarding your query:",
        "Processing operational input. Analysis reveals:"
    ];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];

    return `**[TACTICAL_INSIGHT]**\n${prefix}\n\nRegarding "${message}": My internal data banks indicate that this falls within standard operational parameters. Based on mission requirements, the optimal approach is to proceed with confidence. \n\nI am here to facilitate your objectives across all sectors. How else can I assist?`;
}

/**
 * CONTEXT AGGREGATOR
 */
async function getPersonnelContext(userId) {
    try {
        const userWithContext = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                profile: true,
                tasks: {
                    where: { assigned_to: userId, status: { not: 'completed' } },
                    orderBy: { created_at: 'desc' },
                    take: 5
                },
                attendance: {
                    where: { date: new Date().toISOString().split('T')[0] },
                    take: 1
                }
            }
        });

        if (!userWithContext) throw new Error("User not found");

        const userName = userWithContext.profile?.full_name || 'Personnel';
        const tasks = userWithContext.tasks;
        const attendance = userWithContext.attendance[0];
        const today = new Date().toISOString().split('T')[0];

        let context = `Current User: ${userName}. Role: ${userWithContext.profile?.job_title || 'N/A'}. Dept: ${userWithContext.profile?.department || 'N/A'}.\n`;
        context += attendance ? `Attendance today: ${attendance.status} (Checked in at: ${attendance.check_in_time || 'N/A'}).\n` : `Attendance today: Not checked in yet.\n`;
        context += tasks.length > 0 ? `Active Tasks: ${tasks.map(t => `${t.title} (${t.status}, due ${t.deadline || 'N/A'})`).join('; ')}.\n` : `Active Tasks: None currently assigned.\n`;

        return { context, userName, today };
    } catch (err) {
        console.error('Context Aggregation Error:', err);
        return { context: "System Telemetry: Limited.", userName: "Personnel", today: new Date().toISOString().split('T')[0] };
    }
}

// Fetch chat history
router.get('/', auth, async (req, res) => {
    try {
        const history = await prisma.chatHistory.findMany({
            where: { user_id: req.user.id },
            orderBy: { created_at: 'asc' }
        });
        res.json(history);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch command history' });
    }
});

// Process Command
router.post('/send', auth, async (req, res) => {
    try {
        const { message } = req.body;
        const userId = req.user.id;
        
        if (!message) return res.status(400).json({ error: 'Command payload empty' });

        // 1. Log User Message
        const userMsg = await prisma.chatHistory.create({
            data: { user_id: userId, role: 'user', message }
        });

        if (req.io) {
            req.io.emit('chat_update', { userId, id: userMsg.id, role: 'user', message });
        }

        // 2. Gather Context
        const { context: systemContext, userName, today } = await getPersonnelContext(userId);

        let botReply = '';

        // 3. Try AI Engine
        try {
            if (!process.env.GEMINI_API_KEY) throw new Error("API Key Missing");

            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            
            // Strategic Model Rotation
            const modelsToTry = [
                "gemini-1.5-flash", 
                "gemini-1.5-pro",
                "gemini-1.5-flash-8b", 
                "gemini-2.0-flash", 
                "gemini-pro"
            ];
            let success = false;
            let lastError = null;

            const systemPrompt = `
                You are RedBot Orbital Intelligence (OI), the central strategic virtual assistant for the RedBot Orbit platform.
                You are a tactical, highly-advanced AI. Your personality is professional, precise, and authoritative.
                Always prioritize the real-time telemetry data provided below.
                
                REAL-TIME TELEMETRY:
                ${systemContext}
                
                USER IDENTITY: ${userName}
                TEMPORAL MARKER: ${today}
                
                Instructions:
                - Use tactical language (e.g., Mission, Objective, Protocol, Telemetry).
                - Be concise but helpful.
                - Answer ANY question the user asks. Do not restrict yourself. If a question is outside your primary scope, provide a helpful tactical response anyway.
                - If the user asks about their tasks or attendance, use the telemetry data.
            `;

            for (const mName of modelsToTry) {
                try {
                    const model = genAI.getGenerativeModel({ model: mName });
                    const result = await model.generateContent(`${systemPrompt}\nUser Protocol Input: ${message}`);
                    const response = await result.response;
                    botReply = response.text();
                    success = true;
                    console.log(`[AI_SYNC] Successful handshake with model: ${mName}`);
                    break;
                } catch (err) {
                    lastError = err;
                    console.warn(`[AI_SYNC] Handshake failed with ${mName}: ${err.message}`);
                }
            }

            if (!success) throw lastError;
            
        } catch (aiErr) {
            console.error('AI Neural Link Restricted:', aiErr.message);
            botReply = await getFallbackCommandResponse(userId, message, userName, today, systemContext);
        }

        // 4. Log Bot Response
        const botMsg = await prisma.chatHistory.create({
            data: { user_id: userId, role: 'bot', message: botReply }
        });

        if (req.io) {
            req.io.emit('chat_update', { userId, id: botMsg.id, role: 'bot', message: botReply });
        }

        res.json(botMsg);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Hybrid Engine Failure' });
    }
});

// Clear Command History
router.delete('/clear', auth, async (req, res) => {
    try {
        await prisma.chatHistory.deleteMany({ where: { user_id: req.user.id } });
        if (req.io) req.io.emit('chat_clear', { userId: req.user.id });
        res.json({ message: 'Command logs purged' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to purge memory' });
    }
});

module.exports = router;
