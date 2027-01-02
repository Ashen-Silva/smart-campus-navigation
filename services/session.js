const jwt = require('jsonwebtoken');

// Convert a database account into a consistent identity
function identity(user) {

    if (!user) {
        return null;
    }

    // Support accounts created before Session 03
    const role = user.role === 'user'
        ? 'student'
        : user.role;

    // Reject unsupported account roles
    if (!['student', 'staff', 'admin'].includes(role)) {
        return null;
    }

    // Staff accounts must have a linked profile
    if (role === 'staff' && !user.staffId) {
        return null;
    }

    return {
        userId: String(user._id),

        role: role,

        staffId: role === 'staff'
            ? String(user.staffId)
            : null
    };

}


// Generate a signed authentication session
function issueSession(user) {

    const account = identity(user);

    if (!account) {
        return null;
    }

    const token = jwt.sign(

        {
            userId: account.userId
        },

        process.env.JWT_SECRET,

        {
            algorithm: 'HS256',
            expiresIn: '1h'
        }

    );

    return {
        token: token,
        role: account.role,
        staffId: account.staffId
    };

}


module.exports = {
    identity,
    issueSession
};