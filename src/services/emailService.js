import nodemailer from 'nodemailer';
import { config } from '../config/index.js';
import { OTP_PURPOSE } from '../utils/constants.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!config.smtpUser || !config.smtpPass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass,
    },
  });
  return transporter;
}

/**
 * Get OTP email content by auth type (signup vs login).
 */
function getOtpEmailContent(authType, otp) {
  const isSignup = authType === OTP_PURPOSE.SIGNUP;

  const subject = isSignup
    ? 'Your Proquity signup verification code'
    : 'Your Proquity login code';
  const title = isSignup ? 'Verify your account' : 'Login to Proquity';
  const body = isSignup
    ? 'Use the code below to complete your signup and create your Proquity account.'
    : 'Use the code below to sign in to your Proquity account.';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; padding: 24px;">
  <div style="max-width: 400px; margin: 0 auto; background: #fff; border-radius: 8px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
    <h1 style="margin: 0 0 8px; font-size: 20px; color: #111;">${title}</h1>
    <p style="margin: 0 0 24px; font-size: 14px; color: #555; line-height: 1.5;">${body}</p>
    <p style="margin: 0; font-size: 28px; font-weight: 600; letter-spacing: 4px; color: #111;">${otp}</p>
    <p style="margin: 24px 0 0; font-size: 12px; color: #888;">This code expires in ${config.otpExpiryMinutes} minutes. Do not share it with anyone.</p>
  </div>
</body>
</html>
`.trim();

  const text = `${title}\n\n${body}\n\nYour code: ${otp}\n\nThis code expires in ${config.otpExpiryMinutes} minutes. Do not share it with anyone.`;

  return { subject, html, text };
}

/**
 * Send OTP email. Uses different templates for signup vs login.
 * @param {string} email - Recipient email
 * @param {string} otp - Plain OTP code
 * @param {string} authType - OTP_PURPOSE.SIGNUP or OTP_PURPOSE.LOGIN
 */
export async function sendOtpEmail(email, otp, authType) {
  const { subject, html, text } = getOtpEmailContent(authType, otp);
  const transport = getTransporter();

  if (!transport) {
    if (config.nodeEnv !== 'production') {
      console.log(`[Email] ${authType} OTP for ${email}: ${otp}`);
    }
    return Promise.resolve();
  }

  await transport.sendMail({
    from: config.mailFrom,
    to: email,
    subject,
    text,
    html,
  });
}
