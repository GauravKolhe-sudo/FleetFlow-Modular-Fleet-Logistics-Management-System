const pool = require('./server/config/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function testSecureFlow() {
    console.log('--- Secure OTP Flow Verification ---');
    const email = 'gauravk6531@outlook.com';

    try {
        // 1. Generate OTP
        const otp = crypto.randomInt(100000, 999999).toString();
        console.log('Generated Plain OTP:', otp);

        // 2. Hash OTP
        const hashedOtp = await bcrypt.hash(otp, 10);
        const expiry = new Date(Date.now() + 10 * 60 * 1000);
        const formattedExpiry = expiry.toISOString().slice(0, 19).replace('T', ' ');

        // 3. Store in DB
        console.log('Storing hash in database...');
        await pool.query(
            'UPDATE users SET reset_otp = ?, reset_otp_expiry = ? WHERE email = ?',
            [hashedOtp, formattedExpiry, email]
        );

        // 4. Retrieve and Verify
        console.log('Retrieving hash for verification...');
        const [users] = await pool.query('SELECT reset_otp, reset_otp_expiry FROM users WHERE email = ?', [email]);

        if (users.length === 0) throw new Error('User not found in DB');
        const dbUser = users[0];

        console.log('Comparing plain OTP with stored hash...');
        const isMatch = await bcrypt.compare(otp, dbUser.reset_otp);

        if (isMatch) {
            console.log('✅ SUCCESS: Plain OTP matches hashed value!');
        } else {
            console.log('❌ FAILURE: Plain OTP DOES NOT match hash!');
        }

        const isExpired = new Date(dbUser.reset_otp_expiry) < new Date();
        console.log('Expiry Check:', isExpired ? '❌ Expired' : '✅ Valid');

    } catch (err) {
        console.error('❌ Verification Error:', err.message);
    } finally {
        process.exit(0);
    }
}

testSecureFlow();
