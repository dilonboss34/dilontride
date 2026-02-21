const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dilon-ai-secret-key-2024';

// Middleware to verify admin token and role
const verifyAdmin = async (req, res, next) => {
    // 1. Get token
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'دەستپێگەیشتن ڕەتکرایەوە: تکایە بچۆ ژوورەوە'
        });
    }

    try {
        // 2. Decode token
        const decoded = jwt.verify(token, JWT_SECRET);
        console.log(`🔐 Admin Check: User ID ${decoded.id}`);

        // 3. Find user
        const user = await db.get('SELECT * FROM users WHERE id = ?', [decoded.id]);

        if (!user) {
            console.log('❌ User not found in DB');
            return res.status(401).json({ success: false, message: 'بەکارهێنەر نەدۆزرایەوە' });
        }

        console.log(`👤 User: ${user.email} | Role: ${user.role}`);

        // 4. Check role
        if (user.role !== 'admin') {
            console.log('⛔ Access Denied: Not admin');

            // Force fix for debugging (TEMPORARY)
            if (user.email === 'pshtokagyan529@gmail.com') {
                console.log('⚠️ Fixing admin role for pshtokagyan529@gmail.com...');
                await db.run("UPDATE users SET role = 'admin' WHERE id = ?", [user.id]);
                req.userId = user.id;
                return next();
            }

            return res.status(403).json({
                success: false,
                message: 'کێشە لە چوونەژوورەوە! تۆ ئەدمین نیت'
            });
        }

        req.userId = user.id;
        next();
    } catch (error) {
        console.error('Verify admin error:', error);
        res.status(401).json({
            success: false,
            message: 'تۆکنەکە نادروستە - تکایە دەرچوون و چوونەژوورەوە بکە'
        });
    }
};

// GET all users
router.get('/users', verifyAdmin, async (req, res) => {
    try {
        const users = await db.all(
            'SELECT id, email, name, role, is_verified, created_at FROM users ORDER BY created_at DESC',
            []
        );

        res.json({ success: true, users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ success: false, message: 'هەڵەیەک ڕوویدا' });
    }
});

// CREATE user
router.post('/create-user', verifyAdmin, async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'تکایە هەموو زانیارییەکان پڕ بکەرەوە' });
    }

    try {
        const existingUser = await db.get('SELECT * FROM users WHERE email = ?', [email]);
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'ئەم ئیمێڵە پێشتر بەکارهێنراوە' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await db.run(
            'INSERT INTO users (email, password, name, is_verified, role) VALUES (?, ?, ?, 1, "user")',
            [email, hashedPassword, name]
        );

        res.json({ success: true, message: 'بەکارهێنەر بە سەرکەوتوویی دروست کرا' });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ success: false, message: 'هەڵەیەک ڕوویدا' });
    }
});

// VERIFY user
router.post('/verify-user/:id', verifyAdmin, async (req, res) => {
    const userId = req.params.id;
    try {
        await db.run('UPDATE users SET is_verified = 1 WHERE id = ?', [userId]);
        res.json({ success: true, message: 'بەکارهێنەر چالاک کرا' });
    } catch (error) {
        console.error('Verify user error:', error);
        res.status(500).json({ success: false, message: 'هەڵەیەک ڕوویدا' });
    }
});

// DELETE user
router.delete('/delete-user/:id', verifyAdmin, async (req, res) => {
    const userId = req.params.id;
    try {
        await db.run('DELETE FROM users WHERE id = ?', [userId]);
        res.json({ success: true, message: 'بەکارهێنەر سڕایەوە' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ success: false, message: 'هەڵەیەک ڕوویدا' });
    }
});

// UPDATE user password (Admin)
router.post('/user-password/:id', verifyAdmin, async (req, res) => {
    const userId = req.params.id;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'پاسۆرد دەبێت لانیکەم ٦ پیت بێت' });
    }

    try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);
        res.json({ success: true, message: 'پاسۆردی بەکارهێنەر نوێکرایەوە' });
    } catch (error) {
        console.error('Update password error:', error);
        res.status(500).json({ success: false, message: 'هەڵەیەک ڕوویدا' });
    }
});

// GET stats
router.get('/stats', verifyAdmin, async (req, res) => {
    try {
        const total = await db.get('SELECT COUNT(*) as count FROM users');
        const verified = await db.get('SELECT COUNT(*) as count FROM users WHERE is_verified = 1');
        const today = await db.get("SELECT COUNT(*) as count FROM users WHERE DATE(created_at) = DATE('now')");

        res.json({
            success: true,
            stats: {
                total: total.count,
                verified: verified.count,
                pending: total.count - verified.count,
                today: today.count
            }
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ success: false, message: 'هەڵەیەک ڕوویدا' });
    }
});

module.exports = router;
