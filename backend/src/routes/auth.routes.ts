// auth.routes.ts
import { Router } from 'express';
import { body } from 'express-validator';
import * as AuthController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import passport from '../config/passport';
import { generateAccessToken, generateRefreshToken, hashToken } from '../utils/jwt';
import { IUserDocument } from '../models';

const router = Router();

// ─── OAuth Routes ────────────────────────────────────────────────────────────
const issueTokensAndRedirect = async (req: any, res: any) => {
  const user = req.user as IUserDocument;
  const accessToken = generateAccessToken({ userId: user.id, role: user.role });
  const refreshToken = generateRefreshToken({ userId: user.id, role: user.role });

  user.refreshTokens = [...(user.refreshTokens || []).slice(-4), hashToken(refreshToken)];
  await user.save();

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  // Redirect to frontend with access token (frontend will store it)
  res.redirect(`${process.env.CLIENT_URL}/oauth-callback?token=${accessToken}`);
};

router.get('/google', passport.authenticate('google', { session: false }));
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.CLIENT_URL}/login?error=oauth_failed` }),
  issueTokensAndRedirect
);

router.get('/github', passport.authenticate('github', { session: false }));
router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: `${process.env.CLIENT_URL}/login?error=oauth_failed` }),
  issueTokensAndRedirect
);

router.post('/register', [
  body('name').trim().notEmpty().isLength({ max: 100 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
], AuthController.register);

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], AuthController.login);

router.post('/refresh', AuthController.refreshToken);
router.post('/logout', authenticate, AuthController.logout);
router.get('/me', authenticate, AuthController.getMe);
router.post('/forgot-password', [body('email').isEmail()], AuthController.forgotPassword);
router.post('/reset-password', [
  body('token').notEmpty(),
  body('password').isLength({ min: 8 }),
], AuthController.resetPassword);
router.post('/verify-email', [body('token').notEmpty()], AuthController.verifyEmail);
router.patch('/profile', authenticate, AuthController.updateProfile);

export default router;
