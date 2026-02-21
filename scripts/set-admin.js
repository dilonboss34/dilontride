const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '../backend/dilon_database.db');
const db = new sqlite3.Database(dbPath);

const adminEmail = 'pshtokagyan529@gmail.com'; // ئیمێڵەکەی تۆ

db.serialize(() => {
    // 1. Add role column if not exists
    db.run("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user'", (err) => {
        if (err && !err.message.includes('duplicate column')) {
            console.error('Error adding role column:', err);
        } else {
            console.log('✅ Role column ensured.');
        }
    });

    // 2. Set specific user as admin
    setTimeout(() => {
        db.run("UPDATE users SET role = 'admin' WHERE email = ?", [adminEmail], function (err) {
            if (err) {
                console.error('Error setting admin:', err);
            } else {
                if (this.changes > 0) {
                    console.log(`✅ User ${adminEmail} is now an ADMIN.`);
                } else {
                    console.log(`❌ User ${adminEmail} not found! Please register first.`);
                }
            }
        });
    }, 1000); // Wait for column add
});

// Close DB after a delay
setTimeout(() => {
    db.close();
}, 2000);
