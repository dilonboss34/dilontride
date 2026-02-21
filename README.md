# 🚀 DILON AI - Trading Signal Analysis Platform

**DILON AI** is a professional trading signal analysis platform designed for Pocket Option and binary options trading. Built with modern web technologies and featuring a premium glassmorphism UI.

---

## ✨ Features

### 🔐 **Authentication System**
- User registration with email verification (OTP)
- Secure login with JWT tokens
- Password hashing with bcrypt
- Rate limiting to prevent abuse
- Resend OTP functionality
- Session management

### 📊 **Trading Analysis**
- Real-time price simulation for major pairs (EUR/USD, GBP/USD, AUD/USD, USD/JPY, BTC/USD)
- AI-powered signal generation (BUY/SELL)
- RSI indicator simulation
- Trend analysis in Kurdish language
- Confidence level display
- Signal history tracking

### 🎨 **Premium UI/UX**
- Modern glassmorphism design
- Dark theme optimized for trading
- Smooth animations and transitions
- Responsive layout
- Interactive charts (Chart.js)
- Kurdish language support

### 🛡️ **Security Features**
- Rate limiting on authentication endpoints
- OTP expiration (10 minutes)
- Secure password requirements
- SQL injection protection
- XSS protection

---

## 📦 Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Steps

1. **Clone or download the project**
   ```bash
   cd pocket-option-analyzer
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Edit the `.env` file:
   ```env
   JWT_SECRET=your-secret-key-here
   PORT=3000
   
   # Email Configuration (Gmail)
   EMAIL_SERVICE=gmail
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   
   # Database
   DB_TYPE=sqlite
   ```

   **Important:** For Gmail, you need to generate an **App Password**:
   - Go to Google Account Settings
   - Security → 2-Step Verification → App Passwords
   - Generate a new app password
   - Use that password in `EMAIL_PASS`

4. **Start the server**
   ```bash
   node backend/server.js
   ```

5. **Open in browser**
   ```
   http://localhost:3000
   ```

---

## 🗂️ Project Structure

```
pocket-option-analyzer/
├── backend/
│   ├── database.js          # Database configuration (SQLite)
│   ├── server.js            # Express server
│   ├── routes/
│   │   └── auth.js          # Authentication routes
│   └── dilon_database.db    # SQLite database file
├── public/
│   ├── index.html           # Main dashboard
│   ├── auth.html            # Login/Register page
│   ├── app.js               # Dashboard logic
│   ├── auth.js              # Authentication logic
│   └── style.css            # Styles
├── .env                     # Environment variables
├── package.json             # Dependencies
└── README.md                # This file
```

---

## 🔧 API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/verify-otp` | Verify OTP code |
| POST | `/api/auth/resend-otp` | Resend OTP code |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/verify` | Verify JWT token |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server status |

---

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    otp TEXT,
    otp_expiry DATETIME,
    is_verified INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Analysis History Table
```sql
CREATE TABLE analysis_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    pair TEXT NOT NULL,
    action TEXT NOT NULL,
    confidence INTEGER,
    result TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);
```

---

## 🔍 Viewing Database with HeidiSQL

1. Open **HeidiSQL**
2. Click **New** session
3. Select **SQLite** as network type
4. Browse to: `backend/dilon_database.db`
5. Click **Open**
6. You can now view and manage all data

---

## 🛠️ Technologies Used

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **SQLite3** - Database
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT authentication
- **Nodemailer** - Email sending
- **express-rate-limit** - Rate limiting

### Frontend
- **HTML5** - Structure
- **CSS3** - Styling (Glassmorphism)
- **JavaScript (ES6+)** - Logic
- **Chart.js** - Charts
- **Font Awesome** - Icons

---

## 🌐 Usage

### 1. Register Account
- Go to `/auth.html`
- Fill in name, email, and password
- Click "تۆمارکردن" (Register)
- Check your email for OTP code

### 2. Verify Email
- Enter the 6-digit OTP code
- Click "دڵنیابوونەوە" (Verify)
- If code expired, click "دووبارە ناردنەوە" (Resend)

### 3. Login
- Enter email and password
- Click "چوونەژوورەوە" (Login)
- You'll be redirected to the dashboard

### 4. Use Dashboard
- View real-time price updates
- Select trading pairs from sidebar
- Adjust timeframe for signals
- View AI-generated signals (BUY/SELL)
- Check signal history

---

## 🔒 Security Best Practices

1. **Never commit `.env` file** - Contains sensitive credentials
2. **Use strong JWT secret** - Change default secret in production
3. **Enable HTTPS** - Use SSL certificate in production
4. **Regular backups** - Backup `dilon_database.db` regularly
5. **Update dependencies** - Run `npm audit fix` regularly

---

## 🐛 Troubleshooting

### Email not sending
- Check `EMAIL_USER` and `EMAIL_PASS` in `.env`
- Ensure you're using an **App Password**, not regular password
- Check Gmail security settings

### Database errors
- Delete `dilon_database.db` and restart server (will recreate tables)
- Check file permissions

### Server won't start
- Check if port 3000 is already in use
- Run `npm install` to ensure all dependencies are installed

---

## 📝 License

This project is for educational purposes. Not financial advice.

---

## 👨‍💻 Developer

**DILON AI Team**

For support or questions, contact via email configured in the system.

---

## 🎯 Future Enhancements

- [ ] Real API integration (Binance, etc.)
- [ ] Advanced technical indicators
- [ ] Multi-language support
- [ ] Mobile app version
- [ ] Trading history analytics
- [ ] Telegram notifications
- [ ] Password reset functionality
- [ ] Two-factor authentication (2FA)

---

**Made with ❤️ for traders**
