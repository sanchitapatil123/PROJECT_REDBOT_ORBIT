const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const auth = require('../middleware/auth');
const crypto = require('crypto');

// --------------------------------------------------------------------------
// SHARED / EMPLOYEE ROUTES
// --------------------------------------------------------------------------

// Get personal attendance summary
router.get('/summary', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const attendance = await prisma.attendance.findMany({
            where: {
                user_id: userId,
                date: {
                    gte: startOfMonth
                }
            }
        });

        const total_days = attendance.length;
        const days_present = attendance.filter(a => a.status === 'present' || a.status === 'checked_in' || a.status === 'on_break').length;
        const total_late = attendance.filter(a => a.is_late).length;
        const total_worked_hours = attendance.reduce((sum, a) => sum + (a.total_hours || 0), 0);

        const leavesTaken = await prisma.leave.count({
            where: {
                user_id: userId,
                status: 'approved',
                start_date: {
                    gte: startOfMonth
                }
            }
        });

        res.json({
            monthStats: {
                total_days,
                days_present,
                total_late,
                total_worked_hours
            },
            leavesTaken,
            leaveBalance: 12 - leavesTaken
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get personal attendance records
router.get('/', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const rows = await prisma.attendance.findMany({
            where: { user_id: userId },
            orderBy: { date: 'desc' },
            take: 30
        });
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch attendance records' });
    }
});

// Check-in
router.post('/check-in', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const { reason } = req.body;
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        const activeRecord = await prisma.attendance.findFirst({
            where: { 
                user_id: userId,
                status: { in: ['checked_in', 'on_break'] },
                check_out_time: null
            }
        });
        
        if (activeRecord) {
            return res.status(200).json({ 
                message: 'Active deployment already in progress', 
                record: activeRecord 
            });
        }

        const existing = await prisma.attendance.findFirst({
            where: { 
                user_id: userId,
                date: today
            }
        });

        if (existing) return res.status(400).json({ error: 'Attendance record for today already finalized.' });

        const checkInTime = new Date();
        const hour = checkInTime.getHours();
        const minute = checkInTime.getMinutes();
        
        // Late policy: After 10:00 AM requires a reason
        const isLate = (hour >= 10); 
        if (isLate && !reason) {
            return res.status(400).json({ 
                error: 'Late entry detected. Mission protocol requires a reason to proceed.', 
                requireReason: true 
            });
        }

        const lateMinutes = isLate ? (hour - 10) * 60 + minute : 0;

        const record = await prisma.attendance.create({
            data: {
                user_id: userId,
                date: today,
                check_in_time: checkInTime,
                check_in: checkInTime, 
                status: 'checked_in',
                is_late: isLate,
                late_minutes: lateMinutes,
                correction_reason: reason || null, // Reusing field for late reason
                total_break_duration: 0
            }
        });

        if (req.io) {
            req.io.emit('attendance_update', { 
                userId, 
                action: 'check-in', 
                record,
                full_name: req.user.full_name // Assuming req.user has it, or fetch from DB
            });
        }
        res.json({ message: 'Checked in successfully', record });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin Tactical Overview
router.get('/admin/overview', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access Denied. Admin clearance required.' });

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        // 1. Get all profiles with their role and today's attendance
        const profiles = await prisma.profile.findMany({
            include: {
                user: {
                    include: {
                        role: true,
                        attendance: {
                            where: { date: today },
                            take: 1
                        }
                    }
                }
            }
        });

        // 2. Fetch online status from global app state if possible, or simulate for now
        // In a real app, you'd track this in Redis or a global variable in server.js
        // For now, we'll return the raw data and let the frontend handle the 'online' flag via socket events
        
        const overview = profiles.map(p => {
            const att = p.user.attendance[0];
            let status = 'absent';
            if (att) {
                if (att.check_out_time) status = 'left_office';
                else if (att.status === 'on_break') status = 'on_break';
                else if (att.is_late) status = 'late';
                else status = 'working';
            }

            return {
                id: p.user.id,
                full_name: p.full_name,
                role: p.user.role.role_name,
                department: p.department,
                status: status,
                check_in_time: att?.check_in_time,
                late_reason: att?.correction_reason,
                is_online: false // Updated via WebSocket on frontend
            };
        });

        const stats = {
            total_present: overview.filter(o => o.status !== 'absent').length,
            total_late: overview.filter(o => o.status === 'late').length,
            total_working: overview.filter(o => o.status === 'working' || o.status === 'on_break' || o.status === 'late').length
        };

        res.json({ overview, stats });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Break-start
router.post('/break-start', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const record = await prisma.attendance.findFirst({
            where: { 
                user_id: userId,
                date: today
            }
        });
        
        if (!record) return res.status(400).json({ error: 'Not checked in' });
        if (record.status !== 'checked_in') return res.status(400).json({ error: 'Cannot start break now' });

        const breakStartTime = new Date();
        const updatedRecord = await prisma.attendance.update({
            where: { id: record.id },
            data: {
                break_start_time: breakStartTime,
                status: "on_break"
            }
        });

        if (req.io) req.io.emit('attendance_update', { userId, action: 'break-start', record: updatedRecord });
        res.json({ message: 'Break started', record: updatedRecord });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Break-end
router.post('/break-end', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const record = await prisma.attendance.findFirst({
            where: { 
                user_id: userId,
                date: today
            }
        });
        
        if (!record) return res.status(400).json({ error: 'Not checked in' });
        if (record.status !== 'on_break' || !record.break_start_time) return res.status(400).json({ error: 'Not on break' });

        const breakEndTime = new Date();
        const breakStartTime = new Date(record.break_start_time);
        const diffSeconds = Math.floor((breakEndTime - breakStartTime) / 1000);
        const newTotal = (record.total_break_duration || 0) + diffSeconds;

        const updatedRecord = await prisma.attendance.update({
            where: { id: record.id },
            data: {
                break_end_time: breakEndTime,
                total_break_duration: newTotal,
                status: "checked_in"
            }
        });

        if (req.io) req.io.emit('attendance_update', { userId, action: 'break-end', record: updatedRecord });
        res.json({ message: 'Break ended', record: updatedRecord });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Check-out
router.post('/check-out', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const record = await prisma.attendance.findFirst({
            where: { 
                user_id: userId,
                date: today
            }
        });
        
        if (!record) return res.status(400).json({ error: 'No check-in found' });
        if (record.check_out_time) return res.status(400).json({ error: 'Already checked out' });
        if (record.status === 'on_break') return res.status(400).json({ error: 'End break before check-out' });

        const checkOutTime = new Date();
        const checkInTime = new Date(record.check_in_time);
        
        const diffMs = checkOutTime - checkInTime;
        const totalWorkingMs = diffMs - ((record.total_break_duration || 0) * 1000);
        const totalHours = parseFloat(Math.max(0, totalWorkingMs / (1000 * 60 * 60)).toFixed(2));

        await prisma.attendance.update({
            where: { id: record.id },
            data: {
                check_out_time: checkOutTime,
                check_out: checkOutTime, // Legacy field support
                total_hours: totalHours,
                status: 'present'
            }
        });

        res.json({ message: 'Checked out successfully', totalHours });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Apply for Leave
router.post('/leave', auth, async (req, res) => {
    try {
        const { leaveType, startDate, endDate, reason, days } = req.body;

        const result = await prisma.$transaction(async (tx) => {
            const leave = await tx.leave.create({
                data: {
                    user_id: req.user.id,
                    leave_type: leaveType,
                    start_date: new Date(startDate),
                    end_date: new Date(endDate),
                    reason: reason,
                    number_of_days: days || 1,
                    status: 'pending'
                }
            });

            await tx.approvalQueue.create({
                data: {
                    requester_id: req.user.id,
                    type: 'leave',
                    reference_id: String(leave.id),
                    status: 'pending',
                    details: JSON.stringify({ leaveType, startDate, endDate, reason, days })
                }
            });

            return leave;
        });

        if (req.io) {
            req.io.emit('notification_admin', {
                id: crypto.randomUUID(),
                title: 'New Leave Request',
                message: `${req.user.email} applied for ${leaveType} leave.`,
                type: 'info',
                isEmergency: false
            });
        }

        res.json({ message: 'Leave application submitted for approval' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Request Correction
router.post('/correction', auth, async (req, res) => {
    try {
        const { attendanceId, newCheckIn, newCheckOut, reason } = req.body;

        await prisma.$transaction(async (tx) => {
            const correction = await tx.attendanceCorrection.create({
                data: {
                    attendance_id: parseInt(attendanceId),
                    user_id: req.user.id,
                    requested_by: req.user.id,
                    corrected_check_in: new Date(newCheckIn),
                    corrected_check_out: new Date(newCheckOut),
                    reason_for_correction: reason,
                    status: 'pending'
                }
            });

            await tx.approvalQueue.create({
                data: {
                    requester_id: req.user.id,
                    type: 'attendance_correction',
                    reference_id: String(correction.id),
                    status: 'pending',
                    details: JSON.stringify({ attendanceId, newCheckIn, newCheckOut, reason })
                }
            });

            await tx.attendance.update({
                where: { id: parseInt(attendanceId) },
                data: {
                    correction_requested: true,
                    correction_reason: reason
                }
            });
        });

        if (req.io) {
            req.io.emit('notification_admin', {
                id: crypto.randomUUID(),
                title: 'Attendance Correction Requested',
                message: `${req.user.email} requested a check-in/out correction.`,
                type: 'info',
                isEmergency: false
            });
        }

        res.json({ message: 'Correction request submitted for approval' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --------------------------------------------------------------------------
// TEAM LEADER ROUTES
// --------------------------------------------------------------------------

router.get('/team/stats', auth, async (req, res) => {
    try {
        const teams = await prisma.team.findMany({
            where: { created_by: req.user.id },
            select: { id: true }
        });

        if (teams.length === 0) return res.json({ members: [], stats: {} });

        const teamIds = teams.map(t => t.id);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const teamMembers = await prisma.teamMember.findMany({
            where: {
                team_id: { in: teamIds }
            },
            include: {
                user: {
                    include: {
                        profile: true,
                        attendance: {
                            where: { date: today },
                            take: 1
                        }
                    }
                }
            }
        });

        const members = teamMembers.map(tm => ({
            user_id: tm.user_id,
            full_name: tm.user.profile?.full_name,
            job_title: tm.user.profile?.job_title,
            department: tm.user.profile?.department,
            status: tm.user.attendance[0]?.status || 'absent',
            check_in_time: tm.user.attendance[0]?.check_in_time
        }));

        res.json({ members });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --------------------------------------------------------------------------
// ADMIN ROUTES
// --------------------------------------------------------------------------

router.get('/admin/monitoring', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
        
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const profiles = await prisma.profile.findMany({
            include: {
                user: {
                    include: {
                        attendance: {
                            where: { date: today },
                            take: 1
                        }
                    }
                }
            }
        });

        const live = profiles.map(p => ({
            full_name: p.full_name,
            department: p.department,
            status: p.user.attendance[0]?.status || 'absent',
            check_in_time: p.user.attendance[0]?.check_in_time,
            is_late: p.user.attendance[0]?.is_late || false
        })).sort((a, b) => {
            if (!a.check_in_time) return 1;
            if (!b.check_in_time) return -1;
            return new Date(b.check_in_time) - new Date(a.check_in_time);
        });

        res.json(live);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/admin/payroll', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
        const { month, year } = req.query;
        
        const payroll = await prisma.payroll.findMany({
            where: {
                month: parseInt(month),
                year: parseInt(year)
            },
            include: {
                user: {
                    include: {
                        profile: true
                    }
                }
            }
        });

        const result = payroll.map(p => ({
            ...p,
            full_name: p.user.profile?.full_name,
            employee_id: p.user.profile?.employee_id
        }));

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/admin/generate-payroll', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
        const { month, year } = req.body;
        
        const users = await prisma.user.findMany();
        
        for (const u of users) {
             const attendance = await prisma.attendance.findMany({
                 where: {
                     user_id: u.id,
                     date: {
                         gte: new Date(year, month - 1, 1),
                         lt: new Date(year, month, 1)
                     }
                 }
             });

             const hrs = attendance.reduce((sum, a) => sum + (a.total_hours || 0), 0);
             const days = attendance.length;
             const baseSalary = 50000;
             const netSalary = (baseSalary / 22) * days;

             await prisma.payroll.upsert({
                 where: {
                     user_id_month_year: {
                         user_id: u.id,
                         month: parseInt(month),
                         year: parseInt(year)
                     }
                 },
                 update: {
                     net_salary: netSalary,
                     total_days_worked: days,
                     total_hours_worked: hrs
                 },
                 create: {
                     user_id: u.id,
                     month: parseInt(month),
                     year: parseInt(year),
                     basic_salary: baseSalary,
                     net_salary: netSalary,
                     total_days_worked: days,
                     total_hours_worked: hrs,
                     status: 'draft'
                 }
             });
        }
        res.json({ message: 'Payroll generated for all employees' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
