import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomInt } from 'crypto';
import { IsNull, Repository } from 'typeorm';

import { LoginDto } from './dto/login.dto';
import { StudentRegisterDto } from './dto/student-register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from '../users/dto/change-password.dto';
import { SafeUser, UsersService } from '../users/users.service';
import { UserEntity } from '../users/entities/user.entity';
import { MailService } from '../mail/mail.service';
import { PasswordResetToken } from './entities/password-reset-token.entity';

const RESET_CODE_TTL_MINUTES = 10;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function generateResetCode(): string {
  // 6-digit numeric code, easy to type from an email.
  return String(randomInt(100000, 1000000));
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
    @InjectRepository(PasswordResetToken)
    private readonly resetTokenRepository: Repository<PasswordResetToken>,
  ) {}

  async login(loginDto: LoginDto) {
    const email = loginDto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email, true);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status !== 'Active') {
      throw new UnauthorizedException('This account has been deactivated');
    }

    const passwordMatches = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  async registerStudent(dto: StudentRegisterDto) {
    const user = await this.usersService.registerStudentAccount(dto);
    return this.buildAuthResponse(user);
  }

  async changePassword(user: UserEntity, dto: ChangePasswordDto) {
    return this.usersService.changePassword(user.id, dto);
  }

  getProfile(user: UserEntity) {
    return this.usersService.toSafeUser(user);
  }

  /**
   * Issue a single-use password reset code and email it to the user.
   *
   * The response is intentionally generic so callers cannot enumerate which
   * emails have accounts.
   */
  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email);

    // Always return the same message to avoid account enumeration.
    const genericResponse = {
      message:
        'If an account with that email exists, a password reset code has been sent.',
    };

    if (!user || user.status !== 'Active') {
      return genericResponse;
    }

    // Invalidate any previous unused codes for this user.
    await this.resetTokenRepository.update(
      { user_id: user.id, used_at: IsNull() },
      { used_at: new Date() },
    );

    const rawCode = generateResetCode();
    const tokenHash = hashToken(rawCode);
    const expiresAt = new Date(
      Date.now() + RESET_CODE_TTL_MINUTES * 60 * 1000,
    );

    await this.resetTokenRepository.save(
      this.resetTokenRepository.create({
        user_id: user.id,
        token_hash: tokenHash,
        expires_at: expiresAt,
        used_at: null,
      }),
    );

    const appName = this.configService.get<string>('MAIL_APP_NAME') || 'SMS';
    const subject = `${appName} password reset code`;
    const text = [
      `You requested a password reset for your ${appName} account.`,
      '',
      `Your reset code is: ${rawCode}`,
      '',
      `This code is valid for ${RESET_CODE_TTL_MINUTES} minutes and can be used once.`,
      'Enter this code on the reset password page to set a new password.',
      '',
      'If you did not request this, you can ignore this email. Your password will not change.',
    ].join('\n');

    const html = `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937">
        <h2 style="margin:0 0 12px">Reset your password</h2>
        <p>You requested a password reset for your <strong>${escapeHtml(appName)}</strong> account.</p>
        <p>Use this code on the reset password page:</p>
        <div style="font-size:28px;font-weight:700;letter-spacing:6px;margin:16px 0;color:#111827">${escapeHtml(rawCode)}</div>
        <p>This code is valid for ${RESET_CODE_TTL_MINUTES} minutes and can be used once.</p>
        <p>If you did not request this, you can ignore this email. Your password will not change.</p>
      </div>
    `;

    await this.mailService.sendMail({
      to: user.email,
      subject,
      text,
      html,
    });

    return genericResponse;
  }

  /**
   * Reset a password using a valid, unexpired, single-use code from email.
   */
  async resetPassword(dto: ResetPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email);

    // Use the same error for missing user/code to avoid leaking which part failed.
    const invalidMessage =
      'This reset code is invalid or has expired. Please request a new one.';

    if (!user) {
      throw new BadRequestException(invalidMessage);
    }

    const tokenHash = hashToken(dto.code.trim());

    const record = await this.resetTokenRepository.findOne({
      where: {
        user_id: user.id,
        token_hash: tokenHash,
        used_at: IsNull(),
      },
    });

    if (!record || record.expires_at.getTime() < Date.now()) {
      throw new BadRequestException(invalidMessage);
    }

    await this.usersService.setPasswordById(user.id, dto.new_password);

    // Mark this code used and invalidate any other outstanding codes for the
    // same user so a leaked older email cannot be reused.
    const now = new Date();
    await this.resetTokenRepository.update(
      { user_id: user.id, used_at: IsNull() },
      { used_at: now },
    );

    return {
      message: 'Password has been reset successfully. You can now sign in.',
    };
  }

  // Registration returns a safe user (no password); login passes the entity.
  private buildAuthResponse(user: UserEntity | SafeUser) {
    const payload = {
      sub: user.id,
      email: user.email,
      username: user.username,
      role_id: user.role_id,
    };

    const safeUser = this.usersService.toSafeUser(user as UserEntity);

    return {
      access_token: this.jwtService.sign(payload),
      token_type: 'Bearer',
      user: {
        ...safeUser,
        name: safeUser.full_name || safeUser.username,
      },
    };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
