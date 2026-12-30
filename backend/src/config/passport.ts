
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { User } from '../models';

// Google OAuth - register only when credentials exist
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback',
        scope: ['profile', 'email'],
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          let user = await User.findOne({ googleId: profile.id });

          if (!user) {
            const email = profile.emails?.[0]?.value;
            user = await User.findOne({ email });

            if (user) {
              user.googleId = profile.id;
              if (!user.avatar) user.avatar = profile.photos?.[0]?.value;
              await user.save();
            } else {
              user = await User.create({
                googleId: profile.id,
                email,
                name: profile.displayName,
                avatar: profile.photos?.[0]?.value,
                isEmailVerified: true,
              });
            }
          }

          return done(null, user);
        } catch (err) {
          return done(err as Error);
        }
      }
    )
  );
}

// GitHub OAuth - register only when credentials exist
if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: process.env.GITHUB_CALLBACK_URL || 'http://localhost:5000/api/auth/github/callback',
        scope: ['repo', 'read:user', 'user:email'],
      },
      async (accessToken: string, _refreshToken: string, profile: any, done: any) => {
        try {
          let user = await User.findOne({ githubId: profile.id });

          if (!user) {
            const email = profile.emails?.[0]?.value || `${profile.username}@users.noreply.github.com`;
            user = await User.findOne({ email });

            if (user) {
              user.githubId = profile.id;
              user.githubAccessToken = accessToken;
              user.githubUsername = profile.username;
              await user.save();
            } else {
              user = await User.create({
                githubId: profile.id,
                githubAccessToken: accessToken,
                githubUsername: profile.username,
                email,
                name: profile.displayName || profile.username,
                avatar: profile.photos?.[0]?.value,
                isEmailVerified: true,
              });
            }
          } else {
            user.githubAccessToken = accessToken;
            await user.save();
          }

          return done(null, user);
        } catch (err) {
          return done(err as Error);
        }
      }
    )
  );
}

passport.serializeUser((user: any, done) => done(null, user._id));

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err);
  }
});

export default passport;
