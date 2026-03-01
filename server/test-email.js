const nodemailer = require('nodemailer');
require('dotenv').config();

async function testEmail() {
    console.log('--- Email Diagnostic Test ---');
    console.log('Service:', process.env.EMAIL_SERVICE);
    console.log('User:', process.env.EMAIL_USER);
    console.log('Pass length:', process.env.EMAIL_PASS ? process.env.EMAIL_PASS.length : 0);

    const transporter = nodemailer.createTransport({
        service: process.env.EMAIL_SERVICE || 'hotmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    try {
        console.log('Attempting to verify transporter...');
        await transporter.verify();
        console.log('✅ SMTP connection successful!');

        console.log('Sending test email to the user...');
        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.EMAIL_USER, // Send to self
            subject: 'FleetFlow Email Test',
            text: 'This is a test email to verify your SMTP settings are working.',
        });
        console.log('✅ Email sent successfully:', info.response);
    } catch (error) {
        console.error('❌ Email Test Failed!');
        console.error('Error Code:', error.code);
        console.error('Error Message:', error.message);
        if (error.message.includes('Authentication failed')) {
            console.error('Tip: Check your username and password. If using Outlook/Gmail, search for "App Password" instructions.');
        }
    }
}

testEmail();
