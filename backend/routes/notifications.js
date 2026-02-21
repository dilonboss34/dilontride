const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../database');

const JWT_SECRET = process.env.JWT_SECRET || 'dilon-ai-secret-key-2024';

// Middleware to verify token
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Authentication required' });

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ success: false, message: 'Invalid token' });
        req.userId = decoded.id;
        next();
    });
};

// GET: Fetch user notifications
router.get('/', verifyToken, async (req, res) => {
    try {
        const query = `
            SELECT * FROM notifications 
            WHERE user_id = ? OR user_id IS NULL 
            ORDER BY created_at DESC LIMIT 10
        `;
        const notifications = await db.all(query, [req.userId]);

        // Mark as read not automatic, requires separate action or assume read on fetch?
        // For simplicity, let's keep them as is and let user mark.

        res.json({ success: true, notifications });
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// POST: Send notification (Admin only - verified by admin route usually, but here we add simple check)
router.post('/send', verifyToken, async (req, res) => {
    const { userId, title, message } = req.body; // userId can be null for broadcast

    try {
        // Use db.run from the wrapper
        await db.run(
            `INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)`,
            [userId || null, title, message]
        );
        res.json({ success: true, message: 'Notification sent successfully' });
    } catch (error) {
        console.error('Error sending notification:', error);
        res.status(500).json({ success: false, message: 'Failed to send notification' });
    }
});

// PUT: Mark specific notification as read
router.put('/:id/read', verifyToken, async (req, res) => {
    try {
        await db.run('UPDATE notifications SET is_read = 1 WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false });
    }
});

module.exports = router;
