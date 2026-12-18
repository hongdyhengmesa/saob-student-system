import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';

export interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly configService: ConfigService) {}

  private isConfigured(): boolean {
    const user = this.configService.get<string>('MAIL_OAUTH_USER');
    const clientId = this.configService.get<string>('MAIL_OAUTH_CLIENT_ID');
    const clientSecret = this.configService.get<string>('MAIL_OAUTH_CLIENT_SECRET');
    const refreshToken = this.configService.get<string>('MAIL_OAUTH_REFRESH_TOKEN');
    return Boolean(user && clientId && clientSecret && refreshToken);
  }

  private getTransporter(): Transporter {
    if (this.transporter) return this.transporter;

    const user = this.configService.get<string>('MAIL_OAUTH_USER');
    const clientId = this.configService.get<string>('MAIL_OAUTH_CLIENT_ID');
    const clientSecret = this.configService.get<string>('MAIL_OAUTH_CLIENT_SECRET');
    const refreshToken = this.configService.get<string>('MAIL_OAUTH_REFRESH_TOKEN');

    if (!user || !clientId || !clientSecret || !refreshToken) {
      throw new Error(
        'Mail is not configured. Set MAIL_OAUTH_USER, MAIL_OAUTH_CLIENT_ID, MAIL_OAUTH_CLIENT_SECRET, and MAIL_OAUTH_REFRESH_TOKEN.',
      );
    }

    // OAuth2 (XOAUTH2) is used for SMTP authentication instead of a plain
    // password. This is required for Gmail accounts that disallow "less secure"
    // app passwords and is the recommended production setup.
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user,
        clientId,
        clientSecret,
        refreshToken,
      },
    });

    return this.transporter;
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    if (!this.isConfigured()) {
      // In development it is useful to see the message instead of failing hard
      // when mail credentials are not wired up yet.
      if (process.env.NODE_ENV !== 'production') {
        this.logger.warn(
          `Mail not configured. Skipping send to ${options.to}. Subject: ${options.subject}\n${options.text}`,
        );
        return;
      }
      throw new Error('Mail is not configured');
    }

    const fromAddress =
      this.configService.get<string>('MAIL_FROM') ||
      this.configService.get<string>('MAIL_OAUTH_USER');

    const fromName = this.configService.get<string>('MAIL_APP_NAME') || 'SMS';

    await this.getTransporter().sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    this.logger.log(`Email sent to ${options.to}: ${options.subject}`);
  }
}
