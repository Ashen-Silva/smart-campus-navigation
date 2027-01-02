const test = require('node:test');
const assert = require('node:assert/strict');

const seedDemo = require('../seed');

// Test 1: Prevent writes to other databases
test('rejects a non-demo database before writing', async () => {

    const Staff = {

        db: {
            name: 'campus_live'
        },

        findOneAndUpdate() {
            assert.fail('Unexpected database write');
        }

    };

    await assert.rejects(
        seedDemo(Staff),
        /Refusing to write/
    );

});

// Test 2: Prevent duplicate records and data loss
test('a second run preserves existing data and creates no duplicate',
    async () => {

        const rows = [
            {
                name: 'Other',
                department: 'Maths'
            }
        ];

        const Staff = {

            db: {
                name: 'campus_demo'
            },

            findOneAndUpdate(filter, update, options) {

                assert.equal(options.upsert, true);

                assert.deepEqual(
                    Object.keys(update),
                    ['$setOnInsert']
                );

                let row = rows.find(record =>
                    record.name === filter.name &&
                    record.department === filter.department
                );

                if (!row) {

                    row = {
                        ...filter,
                        ...update.$setOnInsert
                    };

                    rows.push(row);

                }

                return row;
            }

        };

        // First execution
        const demo = await seedDemo(Staff);

        assert.equal(demo.name, 'Dr Demo');
        assert.equal(demo.location, 'Unknown');

        // Simulate a location update
        demo.location = 'Library';

        // Second execution
        await seedDemo(Staff);

        // Verify that no duplicate was created
        assert.equal(rows.length, 2);

        // Verify that the updated location was preserved
        assert.equal(rows[1].location, 'Library');

        // Verify that unrelated records were preserved
        assert.deepEqual(rows[0], {
            name: 'Other',
            department: 'Maths'
        });

    }
);