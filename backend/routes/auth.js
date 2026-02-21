const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');
const db = require('../database');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dilon-ai-secret-key-2024';

// Rate limiters
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { success: false, message: 'زۆر هەوڵت دا، تکایە کەمێک چاوەڕێ بکە' }
});

const otpLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 5,
    message: { success: false, message: 'زۆر هەوڵت دا بۆ ناردنی کۆد، تکایە کەمێک چاوەڕێ بکە' }
});

// Email configuration
const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Send email function
const sendEmail = async (to, subject, text) => {
    try {
        await transporter.sendMail({
            from: `"DILON AI" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            text
        });
        console.log(`📧 Email sent to: ${to}`);
        return true;
    } catch (error) {
        console.error('❌ Email error:', error.message);
        return false;
    }
};

// Generate OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// REGISTER
router.post('/register', authLimiter, async (req, res) => {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
        return res.status(400).json({
            success: false,
            message: 'تکایە هەموو زانیارییەکان پڕ بکەرەوە'
        });
    }

    try {
        // Check if user exists
        const existingUser = await db.get('SELECT * FROM users WHERE email = ?', [email]);
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'ئەم ئیمێڵە پێشتر بەکارهێنراوە'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = generateOTP();
        const otpExpiry = new Date(Date.now() + 10 * 60 * 1000).toISOString();

        await db.run(
            'INSERT INTO users (email, password, name, otp, otp_expiry) VALUES (?, ?, ?, ?, ?)',
            [email, hashedPassword, name, otp, otpExpiry]
        );

        console.log(`✅ User registered: ${email} | OTP: ${otp}`);

        const emailSent = await sendEmail(
            email,
            'کۆدی دڵنیایی DILON AI',
            `سڵاو ${name}،\n\nکۆدی دڵنیاییەکەت بۆ چالاککردنی ئەکاونتی DILON AI:\n\n${otp}\n\nئەم کۆدە تەنها بۆ ١٠ خولەک بەکاردێت.\n\nسوپاس،\nتیمی DILON AI`
        );

        if (emailSent) {
            res.json({
                success: true,
                message: 'تۆمارکردن سەرکەوتوو بوو. کۆدەکە بۆ ئیمێڵەکەت نێردرا'
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'ئەکاونت دروست کرا بەڵام ناردنی ئیمێڵ سەرکەوتوو نەبوو'
            });
        }
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({
            success: false,
            message: 'هەڵەیەک ڕوویدا لە سێرڤەر'
        });
    }
});

// VERIFY OTP
router.post('/verify-otp', otpLimiter, async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
        return res.status(400).json({
            success: false,
            message: 'تکایە هەموو زانیارییەکان پڕ بکەرەوە'
        });
    }

    try {
        const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'بەکارهێنەر نەدۆزرایەوە'
            });
        }

        if (user.is_verified) {
            return res.status(400).json({
                success: false,
                message: 'ئەم ئەکاونتە پێشتر چالاک کراوە'
            });
        }

        if (user.otp !== otp) {
            return res.status(400).json({
                success: false,
                message: 'کۆدەکە هەڵەیە'
            });
        }

        if (new Date(user.otp_expiry) < new Date()) {
            return res.status(400).json({
                success: false,
                message: 'کاتی کۆدەکە بەسەرچووە، تکایە کۆدێکی نوێ داوا بکە'
            });
        }

        await db.run(
            'UPDATE users SET is_verified = 1, otp = NULL, otp_expiry = NULL WHERE id = ?',
            [user.id]
        );

        res.json({
            success: true,
            message: 'ئەکاونتەکەت بە سەرکەوتوویی چالاک کرا'
        });
    } catch (error) {
        console.error('Verify OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'هەڵەیەک ڕوویدا لە سێرڤەر'
        });
    }
});

// RESEND OTP
router.post('/resend-otp', otpLimiter, async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({
            success: false,
            message: 'تکایە ئیمێڵەکە بنووسە'
        });
    }

    try {
        const user = await db.get(
            'SELECT * FROM users WHERE email = ? AND is_verified = 0',
            [email]
        );

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'ئەم ئیمێڵە چاوەڕێی کۆد ناکات یان پێشتر چالاک کراوە'
            });
        }

        const otp = generateOTP();
        const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

        await db.run(
            'UPDATE users SET otp = ?, otp_expiry = ? WHERE id = ?',
            [otp, otpExpiry, user.id]
        );

        const emailSent = await sendEmail(
            email,
            'کۆدی نوێی DILON AI',
            `کۆدی نوێی دڵنیاییەکەت:\n\n${otp}\n\nئەم کۆدە تەنها بۆ ١٠ خولەک بەکاردێت.`
        );

        if (emailSent) {
            res.json({
                success: true,
                message: 'کۆدێکی نوێ بۆ ئیمێڵەکەت نێردرا'
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'نەتوانرا ئیمێڵەکە بنێردرێت'
            });
        }
    } catch (error) {
        console.error('Resend OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'هەڵەیەک ڕوویدا لە سێرڤەر'
        });
    }
});

// LOGIN
router.post('/login', authLimiter, async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'تکایە ئیمێڵ و وشەی تێنەپەڕ بنووسە'
        });
    }

    try {
        const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'ئیمێڵ یان وشەی تێنەپەڕ هەڵەیە'
            });
        }

        if (!user.is_verified) {
            return res.status(401).json({
                success: false,
                message: 'تکایە سەرەتا ئەکاونتەکەت چالاک بکە'
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: 'ئیمێڵ یان وشەی تێنەپەڕ هەڵەیە'
            });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                avatar: user.avatar,
                is_verified: user.is_verified,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'هەڵەیەک ڕوویدا لە سێرڤەر'
        });
    }
});

// VERIFY TOKEN (for protected routes)
router.get('/verify', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'دەستپێگەیشتن ڕەتکرایەوە'
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await db.get('SELECT id, email, name FROM users WHERE id = ?', [decoded.id]);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'بەکارهێنەر نەدۆزرایەوە'
            });
        }

        res.json({
            success: true,
            user
        });
    } catch (error) {
        res.status(401).json({
            success: false,
            message: 'تۆکنەکە نادروستە یان بەسەرچووە'
        });
    }
});

// UPDATE PROFILE
router.put('/profile', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const { name, avatar } = req.body;

        await db.run(
            'UPDATE users SET name = ?, avatar = ? WHERE id = ?',
            [name, avatar, decoded.id]
        );

        res.json({ success: true, message: 'Settings updated' });
    } catch (error) {
        res.status(403).json({ success: false, message: 'Invalid token' });
    }
});

module.exports = router;
