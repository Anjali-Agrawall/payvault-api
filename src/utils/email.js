const nodemailer = require('nodemailer');
const logger = require('./logger');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendPaymentEmail = async ({ to, name, amount, currency, status, transactionRef }) => {
  // Skip if email not configured
  if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your_gmail@gmail.com') {
    logger.info(`Email skipped (not configured) — would have sent to ${to}`);
    return;
  }

  const statusColors = { success: '#34d399', failed: '#f87171', pending: '#60a5fa' };
  const statusIcons  = { success: '✅', failed: '❌', pending: '⏳' };

  const html = `
  <div style="font-family:sans-serif;max-width:500px;margin:0 auto;background:#0d0f14;color:#e8eaf0;padding:32px;border-radius:16px;">
    <h2 style="color:#c9a84c;margin-bottom:8px;">💳 PayVault</h2>
    <h3 style="margin-bottom:24px;">Payment ${status.charAt(0).toUpperCase() + status.slice(1)} ${statusIcons[status]}</h3>
    <p>Hi <strong>${name}</strong>,</p>
    <p>Your payment of <strong style="color:#c9a84c;">$${amount} ${currency}</strong> was <strong style="color:${statusColors[status]}">${status}</strong>.</p>
    <div style="background:#1a1e28;border-radius:10px;padding:16px;margin:24px 0;font-family:monospace;font-size:13px;color:#8892aa;">
      Transaction Ref: ${transactionRef}
    </div>
    <p style="color:#5a6480;font-size:12px;">This is an automated message from PayVault.</p>
  </div>`;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject: `PayVault — Payment ${status} ${statusIcons[status]}`,
      html,
    });
    logger.info(`Payment email sent to ${to}`);
  } catch (err) {
    logger.error(`Failed to send email: ${err.message}`);
  }
};

module.exports = { sendPaymentEmail };
