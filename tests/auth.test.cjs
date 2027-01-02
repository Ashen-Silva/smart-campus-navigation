const {
    test,
    before,
    after
} = require('node:test');

const assert = require('node:assert/strict');

const { once } = require('node:events');

const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');


// Use isolated test configuration
process.env.JWT_SECRET = require('node:crypto')
    .randomBytes(32)
    .toString('hex');

process.env.MONGO_DNS_SERVERS = '';
process.env.MONGO_URI = '';


// Import application components
const app = require('../server');

const User = require('../models/user');

const authenticate = require('../middleware/auth');

const {
    issueSession
} = require('../services/session');


// Fictional test credentials
const password = ' fictional password ';

let server;
let url;
let account;


// ==========================================
// TEST ENVIRONMENT SETUP
// ==========================================

before(async () => {

    account = new User({

        username: 'demo',

        password: await bcrypt.hash(password, 4)

    });

    // This endpoint exists only in the test process
    app.get('/test/me', authenticate, (req, res) => {

        res.json(req.user);

    });

    // Start a temporary local HTTP server
    server = app.listen(0, '127.0.0.1');

    await once(server, 'listening');

    url = 'http://127.0.0.1:' + server.address().port;

});


// Close the server after testing
after(() => server.close());


// Helper for POST requests
function post(path, body) {

    return fetch(url + '/api/' + path, {

        method: 'POST',

        headers: {
            'Content-Type': 'application/json'
        },

        body: JSON.stringify(body)

    });

}


// Helper for authenticated requests
function me(token) {

    return fetch(url + '/test/me', {

        headers: token
            ? { Authorization: 'Bearer ' + token }
            : {}

    });

}


// ==========================================
// TEST 1 - Student-only registration
// ==========================================

test('signup always creates a student', async t => {

    t.mock.method(
        User.collection,
        'insertOne',
        async doc => ({

            acknowledged: true,
            insertedId: doc._id

        })
    );

    const res = await post('auth/signup', {

        username: 'demo',
        password,
        role: 'admin',
        staffId: account.id

    });

    assert.equal(res.status, 201);

    const data = await res.json();

    assert.deepEqual(

        Object.keys(data).sort(),

        ['role', 'staffId', 'token']

    );

    assert.equal(data.role, 'student');

    assert.equal(data.staffId, null);

    const claims = jwt.verify(
        data.token,
        process.env.JWT_SECRET
    );

    assert.equal(
        claims.exp - claims.iat,
        3600
    );

});


// ==========================================
// TEST 2 - Invalid registration
// ==========================================

test('invalid signup returns 400', async () => {

    const res = await post('auth/signup', {

        username: 'demo',
        password: 'tiny'

    });

    assert.equal(res.status, 400);

});


// ==========================================
// TEST 3 - Duplicate username
// ==========================================

test('duplicate username returns 409', async t => {

    t.mock.method(
        User.collection,
        'insertOne',
        async () => {

            throw Object.assign(
                new Error('duplicate'),
                { code: 11000 }
            );

        }
    );

    const res = await post('auth/signup', {

        username: 'demo',
        password

    });

    assert.equal(res.status, 409);

});


// ==========================================
// TEST 4 - Legacy account and password spaces
// ==========================================

test('legacy user logs in as student and password spaces matter',
    async t => {

        t.mock.method(User, 'findOne', async () => ({

            _id: account._id,
            role: 'user',
            password: account.password

        }));

        const login = value => post('login', {

            username: 'demo',
            password: value

        });

        // Altering the password should fail
        const wrong = await login(password.trim());

        assert.equal(wrong.status, 401);

        // Exact password should succeed
        const res = await login(password);

        assert.equal(res.status, 200);

        assert.equal(
            res.headers.get('cache-control'),
            'no-store'
        );

        const data = await res.json();

        assert.equal(data.role, 'student');

        assert.equal(data.staffId, null);

    }
);


// ==========================================
// TEST 5 - Reject plaintext password records
// ==========================================

test('plaintext records cannot log in', async t => {

    t.mock.method(User, 'findOne', async () => ({

        _id: account._id,
        role: 'user',
        password

    }));

    const res = await post('login', {

        username: 'demo',
        password

    });

    assert.equal(res.status, 401);

});


// ==========================================
// TEST 6 - Missing and expired sessions
// ==========================================

test('missing and expired sessions return 401', async () => {

    const expired = jwt.sign(

        { userId: account.id },

        process.env.JWT_SECRET,

        { expiresIn: -1 }

    );

    const missingResponse = await me();

    const expiredResponse = await me(expired);

    assert.equal(missingResponse.status, 401);

    assert.equal(expiredResponse.status, 401);

});


// ==========================================
// TEST 7 - Current database permissions
// ==========================================

test('middleware reloads the current role and rejects deleted accounts',
    async t => {

        const token = issueSession(account).token;

        let stored = {

            _id: account._id,
            role: 'staff',
            staffId: account._id

        };

        t.mock.method(User, 'findById', () => ({

            select: async () => stored

        }));

        const res = await me(token);

        assert.equal(res.status, 200);

        const data = await res.json();

        assert.equal(data.role, 'staff');

        assert.equal(data.staffId, account.id);

        // Simulate account deletion
        stored = null;

        const deletedResponse = await me(token);

        assert.equal(deletedResponse.status, 401);

    }
);