const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const auth = require('../middleware/auth');
const crypto = require('crypto');

// Get all pending approvals (Admin/TL only)
router.get('/', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'team_leader') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const rows = await prisma.approvalQueue.findMany({
            include: {
                requester: {
                    include: { profile: true }
                }
            },
            orderBy: { created_at: 'desc' }
        });

        const result = rows.map(r => ({
            ...r,
            requester_name: r.requester.profile?.full_name
        }));

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Process an approval
router.post('/:id/process', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'team_leader') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const { status, rejection_reason } = req.body; // status: 'approved' or 'rejected'
        const approvalId = parseInt(req.params.id);

        const result = await prisma.$transaction(async (tx) => {
            // 1. Fetch the request
            const request = await tx.approvalQueue.findUnique({
                where: { id: approvalId }
            });

            if (!request) throw new Error('Request not found');
            if (request.status !== 'pending') throw new Error('Request already processed');

            // 2. Update status in queue
            const updatedApproval = await tx.approvalQueue.update({
                where: { id: approvalId },
                data: {
                    status,
                    // processed_by: req.user.id, // Need field in schema? I'll skip if not there yet.
                    // processed_at: new Date(),
                    // rejection_reason: rejection_reason || null
                }
            });

            // 3. Perform the actual data update if approved
            if (status === 'approved') {
                switch (request.type) {
                    case 'leave':
                        await tx.leave.update({
                            where: { id: parseInt(request.reference_id) },
                            data: { status: 'approved' }
                        });
                        break;
                    case 'attendance_correction':
                        const corr = await tx.attendanceCorrection.findUnique({
                            where: { id: parseInt(request.reference_id) }
                        });
                        if (corr) {
                            await tx.attendance.update({
                                where: { id: corr.attendance_id },
                                data: {
                                    check_in_time: corr.corrected_check_in,
                                    check_out_time: corr.corrected_check_out
                                }
                            });
                            await tx.attendanceCorrection.update({
                                where: { id: corr.id },
                                data: { status: 'approved' }
                            });
                        }
                        break;
                    case 'task_quit':
                        await tx.task.update({
                            where: { id: parseInt(request.reference_id) },
                            data: { status: 'quit' }
                        });
                        break;
                    case 'task_switch':
                        await tx.task.update({
                            where: { id: parseInt(request.reference_id) },
                            data: { status: 'switched' }
                        });
                        break;
                }
            } else {
                // If rejected, just clear flags
                if (request.type === 'leave') {
                    await tx.leave.update({
                        where: { id: parseInt(request.reference_id) },
                        data: { status: 'rejected' }
                    });
                }
            }

            return request;
        });

        // 4. Notify user in real-time
        if (req.io) {
            req.io.emit(`notification_${result.requester_id}`, {
                id: crypto.randomUUID(),
                title: status === 'approved' ? `Request Approved: ${result.type.replace('_', ' ')}` : `Request Declined: ${result.type.replace('_', ' ')}`,
                message: status === 'approved' ? "Your request has been processed successfully." : `Your request was declined. Reason: ${rejection_reason || 'Not specified'}`,
                type: status === 'approved' ? 'success' : 'error',
                isEmergency: false
            });
        }

        res.json({ message: `Request ${status} successfully` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
