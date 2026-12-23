import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporter = null;

export const isSmtpConfigured = () => {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
};

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE, // true for port 465, false for STARTTLS (587)
      auth: {
        user: env.SMTP_USER,
        // Strip spaces in case a Google App Password was pasted as "xxxx xxxx xxxx xxxx"
        pass: env.SMTP_PASS.replace(/\s+/g, ""),
      },
    });
  }
  return transporter;
};

const escapeHtml = (str = "") =>
  String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export const sendPasswordResetOtpEmail = async ({
  to,
  name,
  otp,
  expiresInMinutes,
}) => {
  const mailTransporter = getTransporter();
  const from = env.MAIL_FROM || `Appra CRM <${env.SMTP_USER}>`;
  const safeName = escapeHtml(name);

  await mailTransporter.sendMail({
    from,
    to,
    subject: "Password Reset OTP - Appra CRM",
    text: `Hello ${name},\n\nYour 4-digit OTP to reset your Appra CRM password is: ${otp}\n\nThis code will expire in ${expiresInMinutes} minutes.\nIf you did not request a password reset, you can safely ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="margin-top: 0; color: #111827;">Password Reset Request</h2>
        <p style="color: #374151;">Hello ${safeName},</p>
        <p style="color: #374151;">Use the 4-digit OTP below to reset your Appra CRM admin password:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; background: #f3f4f6; color: #111827; padding: 16px; border-radius: 6px; margin: 20px 0;">
          ${otp}
        </div>
        <p style="color: #6b7280; font-size: 14px;">This OTP expires in <strong>${expiresInMinutes} minutes</strong>.</p>
        <p style="color: #6b7280; font-size: 14px;">If you did not request this, please ignore this email.</p>
      </div>
    `,
  });
};
