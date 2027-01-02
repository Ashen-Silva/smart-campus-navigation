const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// User account schema
const userSchema = new mongoose.Schema({

    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ['student', 'staff', 'admin'],
        default: 'student',
        required: true
    },

    staffId: {

        type: mongoose.Schema.Types.ObjectId,

        ref: 'AcademicStaff',

        default: null,

        // Every staff account requires a linked profile
        required: function () {
            return this.role === 'staff';
        },

        // Only staff accounts may have a linked profile
        validate: {

            validator: function (id) {
                return id == null || this.role === 'staff';
            },

            message:
                'Only staff accounts can link to a staff profile.'

        }

    }

});

// Prevent multiple accounts from sharing a staff profile
userSchema.index(
    {
        staffId: 1
    },
    {
        unique: true,

        partialFilterExpression: {
            staffId: {
                $type: 'objectId'
            }
        }
    }
);

// Hash passwords before saving
userSchema.pre('save', async function () {

    // Avoid hashing an unchanged password again
    if (!this.isModified('password')) {
        return;
    }

    const salt = await bcrypt.genSalt(10);

    this.password = await bcrypt.hash(
        this.password,
        salt
    );

});

module.exports = mongoose.model('User', userSchema);