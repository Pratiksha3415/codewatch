import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

export const sendEmail = async ({ to, subject, html }: SendEmailOptions): Promise<void> => {
  if (process.env.NODE_ENV === 'development' && !process.env.SMTP_USER) {
    logger.info(`[DEV] Email to ${to}: ${subject}`);
    return;
  }

  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'CodeWatch <noreply@codewatch.dev>',
    to,
    subject,
    html,
  });

  logger.info(`Email sent to ${to}: ${subject}`);
};
