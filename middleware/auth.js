const jwt = require('jsonwebtoken');

const User = require('../models/user');

const {
    identity
} = require('../services/session');


// Authenticate a protected API request
module.exports = async function authenticate(req, res, next) {

    // Standard authentication failure response
    const denied = () => res.status(401).json({

        message: 'Please sign in again.'

    });

    // Extract token from Authorization header
    const token = req
        .get('Authorization')
        ?.match(/^Bearer (\S+)$/i)?.[1];

    if (!token) {
        return denied();
    }

    let claims;

    // Verify JWT signature and expiration
    try {

        claims = jwt.verify(

            token,

            process.env.JWT_SECRET,

            {
                algorithms: ['HS256']
            }

        );

    } catch (error) {

        return denied();

    }

    // Validate the token's required claims
    if (
        !Number.isFinite(claims.exp) ||
        typeof claims.userId !== 'string' ||
        !/^[a-f\d]{24}$/i.test(claims.userId)
    ) {

        return denied();

    }

    try {

        // Retrieve the current account permissions
        const user = await User
            .findById(claims.userId)
            .select('role staffId');

        // Attach the normalized identity to the request
        req.user = identity(user);

        if (!req.user) {
            return denied();
        }

    } catch (error) {

        return res.status(500).json({

            message: 'Unable to check account.'

        });

    }

    // Continue to the protected route
    next();

};