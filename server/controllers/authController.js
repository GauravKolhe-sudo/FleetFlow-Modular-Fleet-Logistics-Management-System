const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../utils/mail');
require('dotenv').config();

// POST /api/auth/register
const register = async (req, res) => {
    const { username, email, password, role } = req.body;

    if (!username || !email || !password || !role) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    try {
        // Check if user already exists
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(409).json({ message: 'Email is already registered.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
            [username, email, hashedPassword, role]
        );

        res.status(201).json({ message: 'User registered successfully.' });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ message: 'Server error during registration.' });
    }
};

// POST /api/auth/login
const login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
    }

    try {
        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);

        if (!users || users.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is not defined in environment variables');
        }

        const token = jwt.sign(
            { id: user.id, role: user.role, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            message: 'Login successful.',
            token,
            user: { id: user.id, username: user.username, email: user.email, role: user.role },
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Server error during login.' });
    }
};

// POST /api/auth/forgot-password
const requestOTP = async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ message: 'Email is required.' });
    }

    try {
        const [users] = await pool.query('SELECT id, username FROM users WHERE email = ?', [email]);
        if (!users || users.length === 0) {
            return res.json({ message: 'If an account exists with this email, an OTP has been sent.' });
        }

        const user = users[0];
        // Generate 6-digit OTP using crypto
        const otp = crypto.randomInt(100000, 999999).toString();

        // Hash the OTP before storing it
        const hashedOtp = await bcrypt.hash(otp, 10);

        const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        const formattedExpiry = expiry.toISOString().slice(0, 19).replace('T', ' ');

        await pool.query(
            'UPDATE users SET reset_otp = ?, reset_otp_expiry = ? WHERE id = ?',
            [hashedOtp, formattedExpiry, user.id]
        );

        const emailText = `Hello ${user.username},\n\nYour OTP for password reset is: ${otp}\n\nThis OTP is valid for 10 minutes.`;
        const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                <h2 style="color: #4CAF50; text-align: center;">FleetFlow Password Reset</h2>
                <p>Hello <b>${user.username}</b>,</p>
                <p>Your One-Time Password (OTP) is:</p>
                <div style="background: #f4f4f4; padding: 15px; text-align: center; border-radius: 5px;">
                    <h1 style="margin: 0; letter-spacing: 5px; color: #333;">${otp}</h1>
                </div>
                <p style="color: #666; font-size: 0.9em; text-align: center; margin-top: 20px;">
                    This code is valid for <b>10 minutes</b>. If you didn't request this, please ignore this email.
                </p>
            </div>
        `;

        await sendEmail(email, 'Password Reset OTP - FleetFlow', emailText, emailHtml);

        res.json({ message: 'If an account exists with this email, an OTP has been sent.' });
    } catch (err) {
        console.error('Forgot password error:', err);
        res.status(500).json({ message: 'Server error during forgot password request.' });
    }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
        return res.status(400).json({ message: 'Email, OTP, and new password are required.' });
    }

    try {
        const [users] = await pool.query(
            'SELECT id, reset_otp, reset_otp_expiry FROM users WHERE email = ?',
            [email]
        );

        if (!users || users.length === 0 || !users[0].reset_otp) {
            return res.status(400).json({ message: 'Invalid or expired request.' });
        }

        const user = users[0];

        // Check expiry (SQLite CURRENT_TIMESTAMP vs JS Date)
        if (new Date(user.reset_otp_expiry) < new Date()) {
            return res.status(400).json({ message: 'OTP has expired.' });
        }

        // Verify hashed OTP
        const isMatch = await bcrypt.compare(otp, user.reset_otp);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid OTP.' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await pool.query(
            'UPDATE users SET password = ?, reset_otp = NULL, reset_otp_expiry = NULL WHERE id = ?',
            [hashedPassword, user.id]
        );

        res.json({ message: 'Password reset successful. You can now login with your new password.' });
    } catch (err) {
        console.error('Reset password error:', err);
        res.status(500).json({ message: 'Server error during password reset.' });
    }
};

module.exports = { register, login, requestOTP, resetPassword };
