const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT, 10),
  secure: false, // TLS on port 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

// Verify connection on startup
const verifyMailer = async () => {
  try {
    await transporter.verify();
    console.log('✅ Brevo SMTP ready');
  } catch (err) {
    console.error('❌ SMTP error:', err.message);
  }
};

module.exports = { transporter, verifyMailer };
