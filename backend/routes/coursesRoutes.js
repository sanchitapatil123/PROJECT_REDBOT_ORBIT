const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const auth = require('../middleware/auth');

// Get all courses (Admin sees all, Users see targeted)
router.get('/', auth, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { role: true }
        });
        const userRole = user.role.role_name;

        let courses;
        if (userRole === 'admin') {
            courses = await prisma.course.findMany({
                orderBy: { created_at: 'desc' }
            });
        } else {
            // Prisma doesn't have a direct JSON_CONTAINS equivalent for Strings,
            // so we'll fetch and filter or use raw if needed.
            // But since target_roles is a stringified JSON array:
            courses = await prisma.course.findMany({
                where: {
                    target_roles: {
                        contains: `"${userRole}"`
                    }
                },
                orderBy: { created_at: 'desc' }
            });
        }
        res.json(courses);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch courses' });
    }
});

// Get course progress for current user
router.get('/progress', auth, async (req, res) => {
    try {
        const progress = await prisma.courseProgress.findMany({
            where: { user_id: req.user.id },
            include: { course: true },
            orderBy: { updated_at: 'desc' }
        });
        
        // Map to match the frontend expectations (it expects .courses property)
        const mapped = progress.map(p => ({
            ...p,
            courses: p.course
        }));
        res.json(mapped);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch course progress' });
    }
});

// Update course progress/complete
router.patch('/progress/:id', auth, async (req, res) => {
    try {
        const { completed, progress } = req.body;
        await prisma.courseProgress.update({
            where: { 
                id: req.params.id,
                user_id: req.user.id
            },
            data: {
                completed: !!completed,
                progress: parseInt(progress) || 0
            }
        });
        res.json({ message: 'Progress updated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update progress' });
    }
});

// Create and assign course
router.post('/', auth, async (req, res) => {
    try {
        const { 
            title, description, category, video_url, pdf_url, 
            target_roles, assigned_user_ids 
        } = req.body;

        const course = await prisma.course.create({
            data: {
                title,
                description,
                category,
                video_url,
                pdf_url,
                target_roles: JSON.stringify(target_roles || []),
                created_by: req.user.id
            }
        });

        // If specific users are assigned, create their progress records
        if (assigned_user_ids && assigned_user_ids.length > 0) {
            await Promise.all(assigned_user_ids.map(async (uid) => {
                await prisma.courseProgress.create({
                    data: {
                        user_id: parseInt(uid),
                        course_id: course.id,
                        progress: 0,
                        completed: false
                    }
                });
            }));
        }

        res.status(201).json({ message: 'Course created and assigned', id: course.id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create/assign course' });
    }
});


module.exports = router;
