const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const notificationRoutes = require('./routes/notifications'); // Re-enable external file

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'online',
        service: 'DILON AI Trading Analysis',
        timestamp: new Date().toISOString()
    });
});

// Serve frontend for all other routes
app.use((req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log('═══════════════════════════════════════');
    console.log('🚀 DILON AI Server Started');
    console.log(`📡 Server: http://localhost:${PORT}`);
    console.log(`⏰ Time: ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Baghdad' })}`);
    console.log('═══════════════════════════════════════');
});

// Error handling
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('❌ Unhandled Rejection:', error);
});
