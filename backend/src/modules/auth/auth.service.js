require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt=require('bcryptjs');
const crypto=require('crypto');
const authRepository=require('./auth.repository');
// const {generateAccessToken, generateRefreshToken, hashRefreshToken}=require('../../config/jwt');
const {generateAccessToken, generateRefreshToken, hashRefreshToken}=require('./utils/token.utils');
const jwt=require('jsonwebtoken');
const {sendEmail}=require('../../utils/mailer');

const User=require('../user/user.model');
const Session = require("./models/session.model");

const SESSION_ABSOLUTE_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 days

const VERIFICATION_TOKEN_DURATION = 15 * 60 * 1000;

const hashVerificationToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

const blacklistRepository=require('../auth/blacklist/blacklist.repository');


exports.signupService = async (data) => {
  const { fullname, email, password } = data;

  if (!fullname || !email || !password) {
    throw new Error('All fields are required');
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await authRepository.findUserByEmail(
    normalizedEmail
  );

  if (existingUser) {
    throw new Error('Email already in use');
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  // Generate raw verification token
  const verificationToken = crypto.randomBytes(32).toString('hex');

  // Store only its SHA-256 hash
  const hashedVerificationToken = hashVerificationToken(
    verificationToken
  );

  const verificationTokenExpiry = new Date(
    Date.now() + VERIFICATION_TOKEN_DURATION
  );

  const user = await authRepository.createUser({
    fullname,
    email: normalizedEmail,
    password: hashedPassword,
    verificationToken: hashedVerificationToken,
    verificationTokenExpiry
  });

  const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, '');

  if (!frontendUrl) {
    throw new Error('FRONTEND_URL is not configured');
  }

  const verificationLink =
    `${frontendUrl}/auth/verify-email/` +
    `${encodeURIComponent(normalizedEmail)}/` +
    `${encodeURIComponent(verificationToken)}`;

  try {
    await sendEmail(
      user.email,
      'Verify Your TaskZen Account',
      `
        <p>Welcome to TaskZen!</p>
        <p>Please verify your email address:</p>
        <a href="${verificationLink}">Verify Email</a>
        <p>This link expires in 15 minutes.</p>
      `
    );
  } catch (error) {
    // Keep the unverified account so the user can
    // request another verification email.
    throw error;
  }

  const safeUser = user.toObject();
  delete safeUser.password;
  delete safeUser.verificationToken;
  delete safeUser.verificationTokenExpiry;

  return safeUser;
};

exports.verifyEmailService = async (email, token) => {
  if (
    !email ||
    typeof email !== 'string' ||
    !token ||
    typeof token !== 'string'
  ) {
    throw new Error('Email and verification token are required');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedToken = token.trim();

  // Validate the expected 32-byte hexadecimal token.
  if (!/^[a-fA-F0-9]{64}$/.test(normalizedToken)) {
    throw new Error('Invalid or expired verification link');
  }

  const user = await authRepository.findUserForEmailVerification(
    normalizedEmail
  );

  if (!user) {
    throw new Error('Invalid or expired verification link');
  }

  if (user.isVerified) {
    throw new Error('Email is already verified');
  }

  if (!user.verificationToken || !user.verificationTokenExpiry) {
    throw new Error('Invalid or expired verification link');
  }

  const hashedToken = hashVerificationToken(normalizedToken);
  const now = new Date();

  if (hashedToken !== user.verificationToken) {
    throw new Error('Invalid or expired verification link');
  }

  if (user.verificationTokenExpiry <= now) {
    throw new Error('Verification link has expired');
  }

  // Atomically verify the account and consume the verification token.
  const verifiedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      email: normalizedEmail,
      isVerified: false,
      verificationToken: hashedToken,
      verificationTokenExpiry: { $gt: now }
    },
    {
      $set: {
        isVerified: true
      },
      $unset: {
        verificationToken: 1,
        verificationTokenExpiry: 1
      }
    },
    {
      new: true,
      runValidators: true
    }
  ).select('-password -verificationToken -verificationTokenExpiry');

  if (!verifiedUser) {
    throw new Error('Invalid or expired verification link');
  }

  return {
    message: 'Email verified successfully',
    user: verifiedUser
  };
};


exports.resendVerificationEmailService = async (email) => {
  if (!email) {
    throw new Error('Email is required');
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await authRepository.findUserByEmail(normalizedEmail);

  if (!user) {
    throw new Error('User not found');
  }

  if (user.isVerified) {
    throw new Error('Email is already verified');
  }

  // Generate a cryptographically secure verification token.
  const verificationToken = crypto.randomBytes(32).toString('hex');

  // Store only the hashed token in the database.
  const hashedToken = hashVerificationToken(verificationToken);

  const verificationTokenExpiry = new Date(
    Date.now() + VERIFICATION_TOKEN_DURATION
  );

  // Save the new token only if the account is still unverified.
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      isVerified: false
    },
    {
      $set: {
        verificationToken: hashedToken,
        verificationTokenExpiry
      }
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!updatedUser) {
    throw new Error('Unable to generate verification link');
  }

  try {
    const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, '');

    if (!frontendUrl) {
      throw new Error('FRONTEND_URL is not configured');
    }

    const verificationLink =
      `${frontendUrl}/auth/verify-email/` +
      `${encodeURIComponent(normalizedEmail)}/` +
      `${encodeURIComponent(verificationToken)}`;

    const subject = 'Verify Your TaskZen Account';

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify Your TaskZen Account</title>
        </head>

        <body style="margin:0; padding:0; font-family:Arial,sans-serif; background-color:#f4f4f4;">

          <div style="max-width:600px; margin:30px auto; padding:30px; background-color:#ffffff; border-radius:10px;">

            <h2 style="color:#333333; text-align:center;">
              Welcome to TaskZen!
            </h2>

            <p style="color:#555555; font-size:15px; line-height:1.6;">
              Please verify your email address to activate your TaskZen account.
            </p>

            <div style="text-align:center; margin:30px 0;">
              <a
                href="${verificationLink}"
                style="
                  display:inline-block;
                  padding:14px 28px;
                  background-color:#4f46e5;
                  color:#ffffff;
                  text-decoration:none;
                  border-radius:6px;
                  font-weight:bold;
                "
              >
                Verify Email Address
              </a>
            </div>

            <p style="color:#777777; font-size:14px; line-height:1.6;">
              This verification link expires in 15 minutes.
            </p>

            <p style="color:#777777; font-size:14px; line-height:1.6;">
              If you did not request this email, you can safely ignore it.
            </p>

            <hr style="border:none; border-top:1px solid #eeeeee; margin:25px 0;">

            <p style="color:#999999; font-size:12px; text-align:center;">
              © ${new Date().getFullYear()} TaskZen. All rights reserved.
            </p>

          </div>

        </body>
      </html>
    `;

    await sendEmail(
      normalizedEmail,
      subject,
      html
    );

    return {
      message: 'Verification email sent successfully'
    };

  } catch (error) {
    // Invalidate this token if email delivery fails.
    // The hash condition prevents deleting a newer token generated
    // by another resend request.
    try {
      await User.updateOne(
        {
          _id: user._id,
          verificationToken: hashedToken
        },
        {
          $unset: {
            verificationToken: '',
            verificationTokenExpiry: ''
          }
        }
      );
    } catch (cleanupError) {
      console.error(
        'Failed to clean up verification token:',
        cleanupError.message
      );
    }

    throw error;
  }
};

exports.signinService = async (data) => {
    const { email, password } = data;

    // 1. Validate input
    if (!email || !password) {
        throw new Error('All fields are required');
    }

    // 2. Find user
    const user = await authRepository.findUserByEmail(email);

    if (!user) {
        throw new Error('Invalid credentials');
    }

    // 3. Check email verification
    if (!user.isVerified) {
        throw new Error('Please verify your email first');
    }

    // 4. Check account lock
    const now = new Date();

    if (user.signInBlockedUntil && user.signInBlockedUntil.getTime() > now.getTime()) {
        throw new Error('Too many failed attempts. Try again later.');
    }

    // 5. Reset expired lock
    if (user.signInBlockedUntil && user.signInBlockedUntil.getTime() <= now.getTime()) {
        user.signInAttempts = 0;
        user.signInBlockedUntil = null;
        await user.save();
    }

    // 6. Verify password
    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
        user.signInAttempts = (user.signInAttempts || 0) + 1;

        if (user.signInAttempts >= 5) {
            user.signInAttempts = 0;

            user.signInBlockedUntil = new Date(Date.now() + 15 * 60 * 1000);

            await user.save();

            throw new Error('Too many login attempts. Try again after 15 minutes.');
        }

        await user.save();

        throw new Error('Invalid credentials');
    }

    // 7. Reset failed login attempts after successful login
    user.signInAttempts = 0;
    user.signInBlockedUntil = null;

    await user.save();

    // 8. Generate a unique session ID before generating tokens
    const sessionId = new mongoose.Types.ObjectId();

    // 9. Generate access token
    const accessToken = generateAccessToken(user._id);

    // 10. Generate refresh token with session ID
    const refreshToken = generateRefreshToken(user._id, sessionId);

    // 11. Store only the refresh token hash
    await Session.create({
        _id: sessionId,
        userId: user._id,
        refreshTokenHash: hashRefreshToken(refreshToken),
        absoluteExpiresAt: new Date(Date.now() + SESSION_ABSOLUTE_DURATION),
        isRevoked: false,
        revokedAt: null
    });

    // 12. Exclude password from returned user object
    const safeUser = user.toObject();
    delete safeUser.password;

    // 13. Return authentication data
    return {user: safeUser, accessToken, refreshToken};
};

// exports.refreshTokenService=async(token)=>{
//     if(!token){
//         throw new Error('Refresh token required.');
//     }

//     let decoded;
//     try {
//         decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
//     } catch (err) {
//         throw new Error('Refresh token expired');
//     }

//     const user=await User.findById(decoded.id);

//     if(!user || user.refreshToken !== token){
//         throw new Error('Invalid refresh token');
//     }

//     const newAccessToken=generateAccessToken(user._id);

//     return newAccessToken;
// }

exports.refreshTokenService = async (token) => {
  if (!token) {
    const error = new Error('Refresh token required.');
    error.statusCode = 401;
    throw error;
  }

  let decoded;

  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET
    );
  } catch (err) {
    const error = new Error('Invalid or expired refresh token.');
    error.statusCode = 401;
    throw error;
  }

  if (!decoded.id || !decoded.sessionId) {
    const error = new Error('Invalid refresh token payload.');
    error.statusCode = 401;
    throw error;
  }

  const session = await Session.findById(decoded.sessionId);

  if (!session || session.userId.toString() !== decoded.id) {
    const error = new Error('Invalid session.');
    error.statusCode = 401;
    throw error;
  }

  if (session.isRevoked || session.revokedAt) {
    const error = new Error('Session has been revoked.');
    error.statusCode = 401;
    throw error;
  }

  if (Date.now() >= session.absoluteExpiresAt.getTime()) {
    await Session.updateOne(
      { _id: session._id },
      {
        $set: {
          isRevoked: true,
          revokedAt: new Date()
        }
      }
    );

    const error = new Error('Session has expired.');
    error.statusCode = 401;
    throw error;
  }

  const user = await User.findById(decoded.id);

  if (!user) {
    const error = new Error('User not found.');
    error.statusCode = 401;
    throw error;
  }

  const presentedTokenHash = hashRefreshToken(token);

  // Generate replacement tokens
  const newAccessToken = generateAccessToken(user._id);

  const newRefreshToken = generateRefreshToken(user._id,session._id);

  const newRefreshTokenHash = hashRefreshToken(newRefreshToken);

  // Atomic compare-and-replace operation
  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: session._id,
      userId: user._id,
      refreshTokenHash: presentedTokenHash,
      isRevoked: false,
      absoluteExpiresAt: { $gt: new Date() }
    },
    {
      $set: {
        refreshTokenHash: newRefreshTokenHash
      }
    },
    {
      new: true
    }
  );

  if (!updatedSession) {
    // The presented token is no longer the current token.
    // Apply your refresh-token reuse policy here.
    const error = new Error('Refresh token is invalid or has already been used.');
    error.statusCode = 401;
    throw error;
  }

  return {accessToken: newAccessToken, refreshToken: newRefreshToken};
};

exports.forgotPasswordService = async (data) => {
  const { email } = data;

  if (!email || typeof email !== 'string' || !email.trim()) {
    throw new Error('Email is required');
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await authRepository.findUserByEmail(normalizedEmail);

  // Generic response prevents account enumeration.
  if (!user) {
    return true;
  }

  // Generate a cryptographically secure 6-digit OTP.
  const resetOtp = crypto.randomInt(100000, 1000000).toString();

  // Hash the OTP before storing it.
  const hashedOtp = await bcrypt.hash(resetOtp, 12);

  // OTP expires after 10 minutes.
  const resetOtpExpiry = new Date(Date.now() + 10 * 60 * 1000);

  await authRepository.saveResetToken(
    normalizedEmail,
    null,
    null,
    hashedOtp,
    resetOtpExpiry
  );

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset OTP</title>
      </head>

      <body style="margin:0; padding:0; font-family:Arial,sans-serif; background-color:#f4f4f4;">

        <div style="max-width:600px; margin:30px auto; padding:30px; background-color:#ffffff; border-radius:10px;">

          <h2 style="color:#333333; text-align:center;">
            Password Reset Request
          </h2>

          <p style="color:#555555; font-size:15px; line-height:1.6;">
            We received a request to reset your TaskZen account password.
            Use the OTP below to continue.
          </p>

          <div style="text-align:center; margin:30px 0;">
            <h1 style="
              display:inline-block;
              padding:15px 30px;
              background-color:#f3f4f6;
              color:#4f46e5;
              letter-spacing:8px;
              border-radius:8px;
            ">
              ${resetOtp}
            </h1>
          </div>

          <p style="color:#777777; font-size:14px;">
            This OTP expires in 10 minutes.
          </p>

          <p style="color:#777777; font-size:14px;">
            If you did not request a password reset, please ignore this email.
          </p>

          <hr style="border:none; border-top:1px solid #eeeeee; margin:25px 0;">

          <p style="color:#999999; font-size:12px; text-align:center;">
            © ${new Date().getFullYear()} TaskZen. All rights reserved.
          </p>

        </div>

      </body>
    </html>
  `;

  try {
    await sendEmail(
      normalizedEmail,
      'TaskZen - Password Reset OTP',
      html
    );

    return true;

  } catch (error) {
    // Invalidate this OTP if email delivery fails.
    try {
      await authRepository.saveResetToken(
        normalizedEmail,
        null,
        null,
        null,
        null
      );
    } catch (cleanupError) {
      console.error(
        'Failed to invalidate password reset OTP:',
        cleanupError.message
      );
    }

    throw error;
  }
};

exports.verifyOtpService = async ({ email, otp }) => {
  if (!email || !otp) {
    throw new Error('Email and OTP are required');
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!/^\d{6}$/.test(String(otp))) {
    throw new Error('Invalid OTP');
  }

  const user = await authRepository.findUserByEmail(normalizedEmail);

  if (!user || !user.resetOtp || !user.resetOtpExpiry) {
    throw new Error('Invalid or expired OTP');
  }

  const now = new Date();

  // Check whether OTP verification is blocked.
  if (user.otpBlockedUntil && user.otpBlockedUntil > now) {
    throw new Error('Too many OTP attempts. Try again later.');
  }

  // Check OTP expiry.
  if (user.resetOtpExpiry <= now) {
    throw new Error('OTP expired');
  }

  const isOtpMatch = await bcrypt.compare(
    String(otp),
    user.resetOtp
  );

  // Handle incorrect OTP.
  if (!isOtpMatch) {
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        resetOtp: user.resetOtp,
        resetOtpExpiry: { $gt: new Date() },
        $or: [
          { otpBlockedUntil: null },
          { otpBlockedUntil: { $exists: false } },
          { otpBlockedUntil: { $lte: new Date() } }
        ]
      },
      {
        $inc: { otpAttempts: 1 }
      },
      {
        new: true
      }
    );

    if (!updatedUser) {
      throw new Error('Invalid or expired OTP');
    }

    if (updatedUser.otpAttempts >= 5) {
      await User.findOneAndUpdate(
        {
          _id: user._id,
          resetOtp: user.resetOtp
        },
        {
          $set: {
            otpAttempts: 0,
            otpBlockedUntil: new Date(Date.now() + 10 * 60 * 1000)
          }
        }
      );

      throw new Error(
        'Too many attempts. OTP blocked for 10 minutes.'
      );
    }

    throw new Error('Invalid OTP');
  }

  // Atomically consume the OTP to prevent reuse.
  const consumedOtp = await User.findOneAndUpdate(
    {
      _id: user._id,
      resetOtp: user.resetOtp,
      resetOtpExpiry: { $gt: new Date() },
      $or: [
        { otpBlockedUntil: null },
        { otpBlockedUntil: { $exists: false } },
        { otpBlockedUntil: { $lte: new Date() } }
      ]
    },
    {
      $unset: {
        resetOtp: '',
        resetOtpExpiry: ''
      },
      $set: {
        otpAttempts: 0,
        otpBlockedUntil: null
      }
    },
    {
      new: true
    }
  );

  if (!consumedOtp) {
    throw new Error('Invalid or expired OTP');
  }

  // Generate a password-reset token.
  const resetToken = crypto.randomBytes(32).toString('hex');

  const resetTokenExpiry = new Date(
    Date.now() + 60 * 60 * 1000
  );

  // Save the reset token using your existing repository method.
  await authRepository.saveResetToken(
    normalizedEmail,
    resetToken,
    resetTokenExpiry,
    null,
    null
  );

  try {
    const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, '');

    if (!frontendUrl) {
      throw new Error('FRONTEND_URL is not configured');
    }

    const resetLink =
      `${frontendUrl}/auth/reset-password/` +
      encodeURIComponent(resetToken);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Your TaskZen Password</title>
        </head>

        <body style="margin:0; padding:0; font-family:Arial,sans-serif; background-color:#f4f4f4;">

          <div style="max-width:600px; margin:30px auto; padding:30px; background-color:#ffffff; border-radius:10px;">

            <h2 style="color:#333333; text-align:center;">
              Password Reset
            </h2>

            <p style="color:#555555; font-size:15px; line-height:1.6;">
              Your OTP has been verified successfully.
              Click the button below to reset your TaskZen password.
            </p>

            <div style="text-align:center; margin:30px 0;">
              <a
                href="${resetLink}"
                style="
                  display:inline-block;
                  padding:14px 28px;
                  background-color:#4f46e5;
                  color:#ffffff;
                  text-decoration:none;
                  border-radius:6px;
                  font-weight:bold;
                "
              >
                Reset Password
              </a>
            </div>

            <p style="color:#777777; font-size:14px; line-height:1.6;">
              This link expires in 1 hour and can only be used once.
            </p>

            <p style="color:#777777; font-size:14px; line-height:1.6;">
              If you did not request a password reset, please ignore this email.
            </p>

            <hr style="border:none; border-top:1px solid #eeeeee; margin:25px 0;">

            <p style="color:#999999; font-size:12px; text-align:center;">
              © ${new Date().getFullYear()} TaskZen. All rights reserved.
            </p>

          </div>

        </body>
      </html>
    `;

    await sendEmail(
      normalizedEmail,
      'TaskZen - Reset Your Password',
      html
    );

    return true;

  } catch (error) {
    // Invalidate the reset token if email delivery fails.
    try {
      await authRepository.saveResetToken(
        normalizedEmail,
        null,
        null,
        null,
        null
      );
    } catch (cleanupError) {
      console.error(
        'Failed to clean up password reset token:',
        cleanupError.message
      );
    }

    throw error;
  }
};

exports.resendOtpService = async (email) => {
  if (!email || typeof email !== 'string' || !email.trim()) {
    throw new Error('Email is required');
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await authRepository.findUserByEmail(normalizedEmail);

  // Avoid revealing whether an account exists.
  if (!user || !user.isVerified) {
    return true;
  }

  const now = new Date();

  // Do not allow OTP resend while the account is blocked.
  if (user.otpBlockedUntil && user.otpBlockedUntil > now) {
    throw new Error('Too many OTP attempts. Try again later.');
  }

  const cooldown = 30 * 1000;
  const cooldownCutoff = new Date(Date.now() - cooldown);

  // Generate a cryptographically secure 6-digit OTP.
  const resetOtp = crypto.randomInt(100000, 1000000).toString();

  const hashedOtp = await bcrypt.hash(resetOtp, 12);

  const resetOtpExpiry = new Date(
    Date.now() + 10 * 60 * 1000
  );

  // Atomically enforce cooldown and save the new OTP.
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      isVerified: true,
      $or: [
        { resetOtpRequestedAt: null },
        { resetOtpRequestedAt: { $exists: false } },
        { resetOtpRequestedAt: { $lte: cooldownCutoff } }
      ]
    },
    {
      $set: {
        resetOtp: hashedOtp,
        resetOtpExpiry,
        resetOtpRequestedAt: now
      }
    },
    {
      new: true
    }
  );

  if (!updatedUser) {
    throw new Error('Please wait before requesting another OTP.');
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Password Reset OTP</title>
      </head>

      <body style="margin:0; padding:0; font-family:Arial,sans-serif; background-color:#f4f4f4;">

        <div style="max-width:600px; margin:30px auto; padding:30px; background-color:#ffffff; border-radius:10px;">

          <h2 style="color:#333333; text-align:center;">
            Your New Password Reset OTP
          </h2>

          <p style="color:#555555; font-size:15px; line-height:1.6;">
            Use the OTP below to continue resetting your TaskZen password.
          </p>

          <div style="text-align:center; margin:30px 0;">
            <h1 style="
              display:inline-block;
              padding:15px 30px;
              background-color:#f3f4f6;
              color:#4f46e5;
              letter-spacing:8px;
              border-radius:8px;
            ">
              ${resetOtp}
            </h1>
          </div>

          <p style="color:#777777; font-size:14px;">
            This OTP expires in 10 minutes.
          </p>

          <p style="color:#777777; font-size:14px;">
            If you did not request this OTP, please ignore this email.
          </p>

          <hr style="border:none; border-top:1px solid #eeeeee; margin:25px 0;">

          <p style="color:#999999; font-size:12px; text-align:center;">
            © ${new Date().getFullYear()} TaskZen. All rights reserved.
          </p>

        </div>

      </body>
    </html>
  `;

  try {
    await sendEmail(
      normalizedEmail,
      'TaskZen - New Password Reset OTP',
      html
    );

    return true;

  } catch (error) {
    // Clear only the OTP generated by this request.
    try {
      await User.updateOne(
        {
          _id: user._id,
          resetOtp: hashedOtp
        },
        {
          $unset: {
            resetOtp: '',
            resetOtpExpiry: ''
          }
        }
      );
    } catch (cleanupError) {
      console.error(
        'Failed to clean up resent OTP:',
        cleanupError.message
      );
    }

    throw error;
  }
};


exports.resetPasswordService = async (data) => {
  const { token, password } = data;

  // 1. Validate input
  if (!token || !password) {
    throw new Error('All fields are required');
  }

  if (typeof password !== 'string' || password.length < 8) {
    throw new Error('Password must be at least 8 characters long');
  }

  // 2. Find user using a valid, unexpired reset token
  const user = await authRepository.findUserByResetToken(token);

  if (!user) {
    throw new Error('Invalid or expired reset token');
  }

  // 3. Prevent reuse of current password
  const isSameAsCurrent = await bcrypt.compare(password, user.password);

  if (isSameAsCurrent) {
    throw new Error('New password cannot be same as current password');
  }

  // 4. Prevent reuse of the last two passwords
  const previousPasswords = (user.passwordHistory || []).slice(-2);

  for (const oldPassword of previousPasswords) {
    const isMatch = await bcrypt.compare(password, oldPassword);

    if (isMatch) {
      throw new Error('You cannot reuse your last 2 passwords');
    }
  }

  // 5. Hash new password
  const hashedPassword = await bcrypt.hash(password, 12);

  // 6. Add current password to password history
  const updatedHistory = [...(user.passwordHistory || []), user.password].slice(-2);

  // 7. Update password and invalidate reset token
  const updatedUser = await authRepository.updatePassword(user._id, hashedPassword, updatedHistory);

  if (!updatedUser) {
    throw new Error('Password reset failed. Please try again.');
  }

  return true;
};

exports.logoutService = async (refreshToken) => {
    // No refresh cookie: nothing to revoke.
    // Local sign-out should still succeed.
    if (!refreshToken) {
        return true;
    }

    try {
        // Verify the refresh token signature and expiry.
        const decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET,
            {
                algorithms: ['HS256']
            }
        );

        // Validate required payload fields.
        if (!decoded.id || !decoded.sessionId) {
            return true;
        }

        // Revoke only the session belonging to this user.
        await Session.updateOne(
            {
                _id: decoded.sessionId,
                userId: decoded.id,
                isRevoked: false
            },
            {
                $set: {
                    isRevoked: true,
                    revokedAt: new Date()
                }
            }
        );

    } catch (error) {
        // Invalid or expired refresh tokens should not
        // prevent the user from signing out.
        //
        // Do not revoke a session using an unverified
        // decoded JWT payload.
    }

    return true;
};