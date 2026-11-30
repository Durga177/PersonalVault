import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

let transporter = null;
if (env.smtp.host) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
}

export async function sendOtpEmail(to, otp, purpose) {
  const subject = purpose === 'reset' ? 'Reset your PersonalVault password' : 'Verify your PersonalVault email';
  const text = `Your PersonalVault code is ${otp}. It expires in 5 minutes. If you did not request it, ignore this email.`;
  if (!transporter) {
    if (env.isProd) throw new Error('SMTP is not configured');
    console.log(`\n[DEV EMAIL] to=${to} purpose=${purpose} OTP=${otp}\n`);
    return;
  }
  await transporter.sendMail({ from: env.smtp.from, to, subject, text });
}
