const test = require('node:test');
const assert = require('node:assert/strict');

const Staff = require('../models/Staff');

// Test 1: Privacy flag is enabled
test('privacy mode hides the staff location', () => {

    const person = new Staff({
        name: 'Dr Demo',
        department: 'Demo Department',
        location: 'Library',
        currentStatus: 'InOffice',
        privacyMode: true
    });

    const profile = person.getPublicProfile();

    assert.equal(profile.location, 'Hidden');

    assert.equal(
        profile.currentStatus,
        'PrivacyMode_DoNotDisturb'
    );

});

// Test 2: Do Not Disturb is active
test('do not disturb hides location even without privacy flag', () => {

    const person = new Staff({
        name: 'Dr Demo',
        department: 'Demo Department',
        location: 'Library',
        currentStatus: 'PrivacyMode_DoNotDisturb',
        privacyMode: false
    });

    const profile = person.getPublicProfile();

    assert.equal(profile.location, 'Hidden');

    assert.equal(
        profile.currentStatus,
        'PrivacyMode_DoNotDisturb'
    );

});

// Test 3: Ordinary public profile
test('public staff profile shows published location', () => {

    const person = new Staff({
        name: 'Dr Demo',
        department: 'Demo Department',
        location: 'Library',
        currentStatus: 'InOffice',
        privacyMode: false
    });

    const profile = person.getPublicProfile();

    assert.equal(profile.location, 'Library');

    assert.equal(profile.currentStatus, 'InOffice');

});