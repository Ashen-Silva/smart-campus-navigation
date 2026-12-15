require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt'); // Added for checking hashed passwords
const authMiddleware = require('./middleware/auth');

// Optional override for machines where Node cannot resolve Atlas SRV records.
if (process.env.MONGO_DNS_SERVERS) {
    const servers = process.env.MONGO_DNS_SERVERS.split(',').map(value => value.trim());
    require('node:dns').setServers(servers);
}

// Import Models
const User = require('./models/user');
const MapGraph = require('./models/Map'); 
const AcademicStaff = require('./models/Staff');

// Import Routes
const staffRoutes = require('./routes/staffRoutes');
const authRoutes = require('./routes/authRoutes'); // ADDED: Import the new auth file

const app = express();
app.use(express.json());

const path = require('node:path');
app.use('/js', express.static(path.join(__dirname, 'js')));
for (const file of ['index.html', 'app.js', 'style.css', 'manifest.json', 'sw.js',
                    'icon-192.png', 'icon-512.png']) {
  app.get('/' + file, (req, res) => res.sendFile(path.join(__dirname, file)));
}
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});

// ==========================================
// API ROUTES
// ==========================================

// Auth Routes (Sign Up)
app.use('/api/auth', authRoutes); // ADDED: Mount the sign up routes

// Staff Routes
// FIXED: Removed global authMiddleware. It is handled per-route inside staffRoutes.js
app.use('/api/staff', staffRoutes); 

// Map Route
app.get('/api/map', async (req, res) => {
    try {
        const campusMap = await MapGraph.find(); 
        res.status(200).json(campusMap); 
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch map data" });
    }
});

// Login Route
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // 1. Check if user exists in MongoDB
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({ message: "Invalid username or password" });
        }

        // 2. Check password
        // Since older seed data is plain text and new signups use bcrypt, we check both
        const isMatch = await bcrypt.compare(password, user.password);
        const isPlainTextMatch = (user.password === password);

        if (!isMatch && !isPlainTextMatch) {
            return res.status(401).json({ message: "Invalid username or password" });
        }

        // 3. Generate JWT Token (Make sure the payload keys match what auth.js expects)
        const token = jwt.sign(
            { userId: user._id, role: user.role, username: user.username },
            process.env.JWT_SECRET || 'super_secret_key',
            { expiresIn: '1h' }
        );

        // 4. Success!
        res.status(200).json({ 
            message: "Login successful", 
            token: token,
            role: user.role
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
});

async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET?.trim()) {
    throw new Error('Set MONGO_URI and JWT_SECRET in .env');
  }
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000
  });
  const port = Number(process.env.PORT || 3000);
  return app.listen(port, () => console.log('http://localhost:' + port));
}
if (require.main === module) {
  start().catch(err => {
    console.error('Startup failed', err.name + ':', err.message);
    process.exitCode = 1;
  });
}
module.exports = app;
