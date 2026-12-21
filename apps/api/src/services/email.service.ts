import nodemailer, { Transporter } from 'nodemailer';
import type { Logger } from 'pino';
import type { ServerEnv } from '@flowmate/config';
import { AppError } from '../middleware/errorHandler.js';

export interface OutgoingEmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export class EmailService {
  private readonly transporter: Transporter | null;

  constructor(
    private readonly env: ServerEnv,
    private readonly logger: Logger,
    customTransporter?: Transporter,
  ) {
    if (customTransporter) {
      this.transporter = customTransporter;
    } else if (env.capabilities.smtpEnabled) {
      this.transporter = nodemailer.createTransport(env.SMTP_URL);
    } else {
      this.transporter = null;
    }
  }

  async sendVerificationEmail(to: string, name: string, rawToken: string): Promise<void> {
    const verifyUrl = `${this.env.APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
    await this.send({
      to,
      subject: 'Verify your FlowMate email address',
      text: `Hi ${name},\n\nVerify your FlowMate account by visiting:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
      html: `<p>Hi ${escapeHtml(name)},</p><p>Verify your FlowMate account by clicking the link below:</p><p><a href="${verifyUrl}">Verify Email Address</a></p><p>This link expires in 24 hours.</p>`,
    });
  }

  async sendInvitationEmail(
    to: string,
    workspaceName: string,
    inviterName: string,
    role: string,
    rawToken: string,
  ): Promise<void> {
    const acceptUrl = `${this.env.APP_URL}/invitations/accept?token=${encodeURIComponent(rawToken)}`;
    await this.send({
      to,
      subject: `You're invited to join ${workspaceName} on FlowMate`,
      text: `${inviterName} invited you to join ${workspaceName} as ${role}.\n\nAccept your invitation:\n${acceptUrl}\n\nThis invitation expires in 7 days.`,
      html: `<p>${escapeHtml(inviterName)} invited you to join <strong>${escapeHtml(workspaceName)}</strong> as <strong>${escapeHtml(role)}</strong>.</p><p><a href="${acceptUrl}">Accept Invitation</a></p><p>This invitation expires in 7 days.</p>`,
    });
  }

  async sendPasswordResetEmail(to: string, name: string, rawToken: string): Promise<void> {
    const resetUrl = `${this.env.APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
    await this.send({
      to,
      subject: 'Reset your FlowMate password',
      text: `Hi ${name},\n\nReset your password by visiting:\n${resetUrl}\n\nThis link expires in 30 minutes.`,
      html: `<p>Hi ${escapeHtml(name)},</p><p>Reset your FlowMate password using the link below:</p><p><a href="${resetUrl}">Reset Password</a></p><p>This link expires in 30 minutes.</p>`,
    });
  }

  assertDeliveryAvailable(): void {
    if (!this.transporter && (this.env.NODE_ENV === 'production' || this.env.NODE_ENV === 'staging')) {
      throw new AppError(
        503,
        'EMAIL_DELIVERY_UNAVAILABLE',
        'SMTP email delivery is not configured.',
      );
    }
  }

  private async send(msg: OutgoingEmailMessage): Promise<void> {
    this.assertDeliveryAvailable();
    if (!this.transporter) {
      if (this.env.NODE_ENV === 'development') {
        this.logger.warn(
          { action: 'smtp_unconfigured', recipient: msg.to, subject: msg.subject, body: msg.text },
          'SMTP_URL is empty — logging email content for local development only',
        );
      } else {
        this.logger.warn(
          { action: 'smtp_unconfigured', recipient: msg.to, subject: msg.subject },
          'Email delivery skipped because SMTP_URL is empty',
        );
      }
      return;
    }

    await this.transporter.sendMail({
      from: 'FlowMate <no-reply@flowmate.local>',
      to: msg.to,
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
    });
  }
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
