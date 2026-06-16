import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { User, IUserDocument } from '../models';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateRandomToken,
  hashToken,
} from '../utils/jwt';
import { AppError } from '../utils/AppError';
import { sendEmail } from '../services/email.service';
import { logger } from '../utils/logger';

// ─── Register ──────────────────────────────────────────────────────────────────
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req as any);
    if (!errors.isEmpty()) {
      throw new AppError('Validation failed', 400, errors.array().map((e) => ({ message: e.msg })));
    }

    const { name, email, password } = req.body as { name: string; email: string; password: string };

    const existingUser = await User.findOne({ email });
    if (existingUser) throw new AppError('Email already registered', 409);

    const verificationToken = generateRandomToken();

    const user = await User.create({
      name,
      email,
      password,
      emailVerificationToken: hashToken(verificationToken),
    });

    // Send verification email — non-fatal, account is created regardless
    const verifyUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
    let emailSent = true;
    try {
      await sendEmail({
        to: email,
        subject: 'Verify your CodeWatch account',
        html: `<p>Hi ${name},</p><p>Click <a href="${verifyUrl}">here</a> to verify your email.</p>`,
      });
    } catch (emailErr) {
      emailSent = false;
      logger.error('Failed to send verification email:', emailErr);
    }

    res.status(201).json({
      success: true,
      message: emailSent
        ? 'Account created. Please check your email to verify your account.'
        : 'Account created successfully. You can log in now.',
      data: { userId: user._id, emailSent },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Login ─────────────────────────────────────────────────────────────────────
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req as any);
    if (!errors.isEmpty()) {
      throw new AppError('Validation failed', 400);
    }

    const { email, password } = req.body as { email: string; password: string };

    const user = await User.findOne({ email }).select('+password +refreshTokens');
    if (!user) throw new AppError('Invalid credentials', 401);
    if (!user.isActive) throw new AppError('Account is deactivated', 403);

    const isMatch = await user.comparePassword(password);
    if (!isMatch) throw new AppError('Invalid credentials', 401);

    const accessToken = generateAccessToken({ userId: user.id, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id, role: user.role });

    user.refreshTokens = [...(user.refreshTokens || []).slice(-4), hashToken(refreshToken)];
    user.lastLoginAt = new Date();
    await user.save();

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: { user, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Refresh Token ─────────────────────────────────────────────────────────────
export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.cookies?.refreshToken || req.body.refreshToken || req.headers['x-refresh-token'];
    if (!token) throw new AppError('Refresh token required', 401);

    const decoded = verifyRefreshToken(token as string);
    const user = await User.findById(decoded.userId).select('+refreshTokens');
    if (!user) throw new AppError('User not found', 401);

    const hashedToken = hashToken(token as string);
    if (!user.refreshTokens?.includes(hashedToken)) {
      throw new AppError('Invalid refresh token', 401);
    }

    const newAccessToken = generateAccessToken({ userId: user.id, role: user.role });
    const newRefreshToken = generateRefreshToken({ userId: user.id, role: user.role });

    user.refreshTokens = user.refreshTokens.filter((t: string) => t !== hashedToken);
    user.refreshTokens.push(hashToken(newRefreshToken));
    await user.save();

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Logout ────────────────────────────────────────────────────────────────────
export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.cookies?.refreshToken || req.body.refreshToken;
    const user = req.user as IUserDocument | undefined;

    if (token && user) {
      const hashedToken = hashToken(token as string);
      user.refreshTokens = (user.refreshTokens || []).filter((t: string) => t !== hashedToken);
      await user.save();
    }

    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

// ─── Get Me ────────────────────────────────────────────────────────────────────
export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json({ success: true, data: { user: req.user } });
  } catch (err) {
    next(err);
  }
};

// ─── Forgot Password ───────────────────────────────────────────────────────────
export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email } = req.body as { email: string };
    const user = await User.findOne({ email });

    if (!user) {
      res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
      return;
    }

    const resetToken = generateRandomToken();
    user.passwordResetToken = hashToken(resetToken);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
    try {
      await sendEmail({
        to: email,
        subject: 'Reset your CodeWatch password',
        html: `<p>Click <a href="${resetUrl}">here</a> to reset your password. Expires in 1 hour.</p>`,
      });
    } catch (emailErr) {
      logger.error('Failed to send password reset email:', emailErr);
    }

    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
};

// ─── Reset Password ────────────────────────────────────────────────────────────
export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token, password } = req.body as { token: string; password: string };
    const hashedToken = hashToken(token);

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) throw new AppError('Invalid or expired reset token', 400);

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = [];
    await user.save();

    res.json({ success: true, message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    next(err);
  }
};

// ─── Verify Email ──────────────────────────────────────────────────────────────
export const verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token } = req.body as { token: string };
    const hashedToken = hashToken(token);

    const user = await User.findOne({ emailVerificationToken: hashedToken });
    if (!user) throw new AppError('Invalid verification token', 400);

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    await user.save();

    res.json({ success: true, message: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
};

// ─── Update Profile ────────────────────────────────────────────────────────────
export const updateProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, avatar } = req.body as { name?: string; avatar?: string };
    const user = req.user as IUserDocument;

    if (name) user.name = name;
    if (avatar) user.avatar = avatar;
    await user.save();

    res.json({ success: true, data: { user }, message: 'Profile updated' });
  } catch (err) {
    next(err);
  }
};
