const express = require('express');
const bcrypt = require('bcrypt');

const User = require('../models/user');

const {
    issueSession
} = require('../services/session');

const router = express.Router();


// Shared credential validation middleware
function credentials(req, res, next) {

    res.set('Cache-Control', 'no-store');

    const {
        username,
        password
    } = req.body ?? {};

    if (
        typeof username !== 'string' ||
        !username.trim() ||
        typeof password !== 'string' ||
        !password ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {

        return res.status(400).json({

            message:
                'Enter a username and a password of at most 72 bytes.'

        });

    }

    req.credentials = {
        username: username.trim(),
        password: password
    };

    next();

}


// ==========================================
// ROUTE 1 - Student registration
// POST /api/auth/signup
// ==========================================

router.post('/auth/signup', credentials, async (req, res) => {

    const {
        username,
        password
    } = req.credentials;

    // Validate new account requirements
    if (
        username.length > 64 ||
        password.length < 12 ||
        !password.trim()
    ) {

        return res.status(400).json({

            message:
                'Use a username of up to 64 characters and a password of at least 12 characters.'

        });

    }

    try {

        // Public registration always creates a student
        const user = new User({

            username: username,
            password: password,
            role: 'student'

        });

        // Executes the existing bcrypt save middleware
        await user.save();

        return res.status(201).json(
            issueSession(user)
        );

    } catch (error) {

        // MongoDB duplicate key error
        if (error.code === 11000) {

            return res.status(409).json({

                message: 'Username already taken.'

            });

        }

        return res.status(500).json({

            message: 'Unable to create account.'

        });

    }

});


// ==========================================
// ROUTE 2 - Account login
// POST /api/login
// ==========================================

router.post('/login', credentials, async (req, res) => {

    const {
        username,
        password
    } = req.credentials;

    // Shared response for invalid credentials
    const denied = () => res.status(401).json({

        message: 'Invalid username or password.'

    });

    try {

        // Retrieve the account
        const user = await User.findOne({
            username: username
        });

        // Verify the submitted password
        if (
            !user ||
            !(await bcrypt.compare(password, user.password))
        ) {

            return denied();

        }

        // Generate a consistent authentication session
        const session = issueSession(user);

        if (!session) {
            return denied();
        }

        return res.json(session);

    } catch (error) {

        return res.status(500).json({

            message: 'Unable to log in.'

        });

    }

});


module.exports = router;