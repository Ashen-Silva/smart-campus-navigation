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

// Create missing fictional staff and administrator accounts
async function provisionDemoAccounts(User, profile, env) {

    // Restrict provisioning to the demonstration database
    if (User.db.name !== 'campus_demo' || !profile?._id) {

        throw new Error(
            'Expected a campus_demo database and a staff profile.'
        );

    }

    const staffPassword = env.DEMO_STAFF_PASSWORD;

    const adminPassword = env.DEMO_ADMIN_PASSWORD;

    // Preserve the original profile-only seeding behaviour
    if (!staffPassword && !adminPassword) {
        return false;
    }

    // Validate both demonstration passwords
    for (const password of [staffPassword, adminPassword]) {

        if (
            !password ||
            password.trim().length < 12 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {

            throw new Error(
                'Each demo password needs at least 12 characters and at most 72 bytes.'
            );

        }

    }

    // Require separate passwords for the two accounts
    if (staffPassword === adminPassword) {

        throw new Error(
            'Use different passwords for the two demo accounts.'
        );

    }

    // Our seed connection has autoIndex disabled
    await User.createIndexes();

    // Define the fictional demonstration accounts
    const accounts = [

        {
            username: 'demo_staff',
            role: 'staff',
            staffId: profile._id,
            password: staffPassword
        },

        {
            username: 'demo_admin',
            role: 'admin',
            staffId: null,
            password: adminPassword
        }

    ];

    // Create only missing accounts
    for (const account of accounts) {

        const existing = await User.findOne({
            username: account.username
        });

        if (!existing) {

            await new User(account).save();

            continue;

        }

        // Check that an existing account has the expected link
        const sameLink =
            String(existing.staffId ?? '') ===
            String(account.staffId ?? '');

        // Never silently change existing privileges
        if (existing.role !== account.role || !sameLink) {

            throw new Error(
                'Account conflict for ' + account.username
            );

        }

    }

    return true;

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

        const User = require('./models/user');

        // Create or retrieve the fictional staff profile
        const profile = await seedDemo(Staff);

        console.log('Demo profile ready:', profile.id);

        // Provision optional demonstration accounts
        const ready = await provisionDemoAccounts(
            User,
            profile,
            process.env
        );

        console.log(
            ready
                ? 'Demo accounts ready.'
                : 'Profile only. Demo accounts skipped.'
        );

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

module.exports = seedDemo;

module.exports.provisionDemoAccounts = provisionDemoAccounts;