const test = require('node:test');
const assert = require('node:assert/strict');

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const User = require('../models/user');

const { provisionDemoAccounts } = require('../seed');

// Generate a fictional staff profile ID
const id = new mongoose.Types.ObjectId();

// Common account data for testing
const base = {
    username: 'test_account',
    password: 'unit-test-only'
};


// TEST 1 - Default account role
test('new accounts default to student', async () => {

    const user = new User(base);

    await user.validate();

    assert.equal(user.role, 'student');

    assert.equal(user.staffId, null);

});


// TEST 2 - Invalid account roles
test('guest and unsupported roles cannot be saved', async () => {

    for (const role of ['guest', 'user', 'owner']) {

        const user = new User({
            ...base,
            role
        });

        await assert.rejects(
            user.validate(),
            /role/
        );

    }

});


// TEST 3 - Staff account relationship
test('staff must have a profile ID', async () => {

    const staff = new User({
        ...base,
        role: 'staff'
    });

    await assert.rejects(
        staff.validate(),
        /staffId/
    );

    staff.staffId = id;

    await staff.validate();

});


// TEST 4 - Non-staff accounts cannot claim profiles
test('students and admins cannot claim a staff profile',
    async () => {

        for (const role of ['student', 'admin']) {

            const user = new User({
                ...base,
                role,
                staffId: id
            });

            await assert.rejects(
                user.validate(),
                /staffId/
            );

        }

    }
);


// TEST 5 - Password hashing
test('saving runs bcrypt before insertion', async t => {

    // Replace the actual database insertion temporarily
    t.mock.method(
        User.collection,
        'insertOne',
        async doc => {

            const matches = await bcrypt.compare(
                base.password,
                doc.password
            );

            assert.equal(matches, true);

            assert.notEqual(
                doc.password,
                base.password
            );

            return {
                acknowledged: true,
                insertedId: doc._id
            };

        }
    );

    await new User(base).save();

});


// TEST 6 - Safe account provisioning
test('provisioning preserves accounts and rejects a conflicting role',
    async () => {

        const rows = new Map();

        // Simulated User model
        class FakeUser {

            static db = {
                name: 'campus_demo'
            };

            static async createIndexes() {}

            static async findOne({ username }) {

                return rows.get(username);

            }

            constructor(data) {

                Object.assign(this, data);

            }

            async save() {

                rows.set(this.username, this);

            }

        }

        // Fictional test-only credentials
        const env = {
            DEMO_STAFF_PASSWORD: 'test-staff-only',
            DEMO_ADMIN_PASSWORD: 'test-admin-only'
        };

        const run = () => provisionDemoAccounts(
            FakeUser,
            { _id: id },
            env
        );

        // First execution
        await run();

        const staff = rows.get('demo_staff');

        // Second execution
        await run();

        // Ensure accounts were preserved
        assert.equal(rows.size, 2);

        assert.equal(
            rows.get('demo_staff'),
            staff
        );

        assert.equal(staff.staffId, id);

        assert.equal(
            rows.get('demo_admin').role,
            'admin'
        );

        // Simulate an existing account conflict
        staff.role = 'student';

        await assert.rejects(
            run(),
            /Account conflict/
        );

        // Existing privileges must remain unchanged
        assert.equal(staff.role, 'student');

    }
);


// TEST 7 - Reject other databases
test('provisioning refuses other databases', async () => {

    const other = {
        db: {
            name: 'campus_live'
        }
    };

    await assert.rejects(
        provisionDemoAccounts(
            other,
            { _id: id },
            {}
        ),
        /campus_demo/
    );

});