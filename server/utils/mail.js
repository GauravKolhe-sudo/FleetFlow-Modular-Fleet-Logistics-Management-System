const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
    host: "smtp-mail.outlook.com",
    port: 587,
    secure: false, // TLS
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    tls: {
        ciphers: 'SSLv3'
    }
});

const sendEmail = async (to, subject, text, html) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER || 'gauravk6531@outlook.com',
            to,
            subject,
            text,
            html,
        };

        // If credentials are not set, just log the email to console
        if (!process.env.EMAIL_USER) {
            console.log('\n--- EMAIL SIMULATION ---');
            console.log(`To: ${to}`);
            console.log(`Subject: ${subject}`);
            console.log(`Text: ${text}`);
            console.log('--- END OF SIMULATION ---\n');
            return { success: true, message: 'Email logged to console (Simulation mode).' };
        }

        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Email sent: ' + info.response);
        return { success: true, info };
    } catch (error) {
        console.error('❌ Error sending email:', error);
        return { success: false, error };
    }
};

module.exports = sendEmail;
