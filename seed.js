const mongoose = require('mongoose');

// Create or retrieve the fictional demo staff profile
async function seedDemo(Staff) {

    // Prevent accidental writes to other databases
    if (Staff.db.name !== 'campus_demo') {
        throw new Error(
            'Refusing to write outside campus_demo'
        );
    }

    const profile = await Staff.findOneAndUpdate(
        {
            name: 'Dr Demo',
            department: 'Demo Department'
        },
        {
            $setOnInsert: {
                currentStatus: 'UnknownStatus',
                location: 'Unknown'
            }
        },
        {
            upsert: true,
            new: true,
            runValidators: true
        }
    );

    return profile;
}

// Main database seeding function
async function main() {

    require('dotenv').config();

    const uri = process.env.MONGO_URI?.trim();

    // Check database name before connecting
    if (!uri || !uri.split('?')[0].endsWith('/campus_demo')) {
        throw new Error(
            'MONGO_URI must explicitly select campus_demo'
        );
    }

    // Support custom DNS configuration for MongoDB Atlas
    if (process.env.MONGO_DNS_SERVERS) {

        const servers = process.env.MONGO_DNS_SERVERS
            .split(',')
            .map(server => server.trim());

        require('node:dns').setServers(servers);
    }

    try {

        await mongoose.connect(uri, {
            autoCreate: false,
            autoIndex: false,
            serverSelectionTimeoutMS: 10000
        });

        const Staff = require('./models/Staff');

        const profile = await seedDemo(Staff);

        console.log('Demo profile ready:', profile.id);

    } finally {

        await mongoose.disconnect();

    }
}

// Only execute when running seed.js directly
if (require.main === module) {

    main().catch(error => {

        console.error('Seed failed:', error.message);

        process.exitCode = 1;

    });

}

// Export for automated testing
module.exports = seedDemo;