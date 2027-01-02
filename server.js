require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const path = require('node:path');


// Optional DNS configuration for MongoDB Atlas
if (process.env.MONGO_DNS_SERVERS) {

    const servers = process.env.MONGO_DNS_SERVERS
        .split(',')
        .map(value => value.trim());

    require('node:dns').setServers(servers);

}


// Import models
const User = require('./models/user');
const MapGraph = require('./models/Map');


// Import routes
const staffRoutes = require('./routes/staffRoutes');
const authRoutes = require('./routes/authRoutes');


// Initialize Express
const app = express();

app.use(express.json());


// ==========================================
// FRONTEND STATIC FILES
// ==========================================

app.use(
    '/js',
    express.static(path.join(__dirname, 'js'))
);

const publicFiles = [

    'index.html',
    'app.js',
    'style.css',
    'manifest.json',
    'sw.js',
    'icon-192.png',
    'icon-512.png'

];

for (const file of publicFiles) {

    app.get('/' + file, (req, res) => {

        res.sendFile(
            path.join(__dirname, file)
        );

    });

}

app.get('/', (req, res) => {

    res.sendFile(
        path.join(__dirname, 'index.html')
    );

});


// ==========================================
// HEALTH CHECK
// ==========================================

app.get('/api/health', (req, res) => {

    const ready = mongoose.connection.readyState === 1;

    res.status(ready ? 200 : 503).json({
        ready
    });

});


// ==========================================
// API ROUTES
// ==========================================

// Login and registration
app.use('/api', authRoutes);

// Staff management
app.use('/api/staff', staffRoutes);

// Existing map endpoint
app.get('/api/map', async (req, res) => {

    try {

        const campusMap = await MapGraph.find();

        res.status(200).json(campusMap);

    } catch (error) {

        res.status(500).json({
            error: 'Failed to fetch map data'
        });

    }

});


// ==========================================
// SERVER STARTUP
// ==========================================

async function start() {

    if (
        !process.env.MONGO_URI ||
        !process.env.JWT_SECRET?.trim()
    ) {

        throw new Error(
            'Set MONGO_URI and JWT_SECRET in .env'
        );

    }

    await mongoose.connect(process.env.MONGO_URI, {

        serverSelectionTimeoutMS: 10000

    });

    // Wait for user model initialization and configured indexes
    await User.init();

    const port = Number(process.env.PORT || 3000);

    return app.listen(port, () => {

        console.log('http://localhost:' + port);

    });

}


// Start only when executing server.js directly
if (require.main === module) {

    start().catch(error => {

        console.error(
            'Startup failed',
            error.name + ':',
            error.message
        );

        process.exitCode = 1;

    });

}


// Export Express application for automated testing
module.exports = app;