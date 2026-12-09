const authService=require('./auth.service');

const {clearRefreshCookieOptions} = require("./utils/cookie.utils");

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production'
    ? 'none'
    : 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000
};

// Sign up controller
exports.signup=async(req,res,next)=>{
    try{
        const user=await authService.signupService(req.body);

        res.status(201).json({
            status:201,
            message:'User created successfully',
            user        
        })
    }catch(error){
        next(error);
    }
}

// Email verification controller
exports.verifyEmail=async(req,res,next)=>{
    try{
        const {email, token}=req.params;

        await authService.verifyEmailService(email, token);

        res.status(200).json({
            status:200,
            message:'Email verified successfully',
        })
    }catch(error){
        next(error);
    }
}

exports.resendVerificationEmail = async (req, res, next) => {
  try {
    const { email } = req.body;

    await authService.resendVerificationEmailService(email);

    return res.status(200).json({
      status: 200,
      message: 'If the account exists and requires verification, a verification email will be sent.'
    });
  } catch (error) {
    next(error);
  }
};

// Sign in controller
exports.signin=async(req,res,next)=>{
    try{
        const {user, accessToken, refreshToken}=await authService.signinService(req.body);

        // SET COOKIE
        res.cookie('refreshToken', refreshToken, refreshCookieOptions);

        res.status(200).json({
            status:200,
            message:'User signed in successfully',
            user,
            accessToken,
        })
    }catch(error){
        next(error);
    }
}

exports.refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;

    const { accessToken, refreshToken } = await authService.refreshTokenService(token);

    // Rotate the HTTP-only refresh cookie
    res.cookie('refreshToken', refreshToken, refreshCookieOptions);

    res.status(200).json({
      status: 200,
      message: 'Token refreshed successfully',
      accessToken
    });
  }catch (error) {
    next(error);
  }
};

// Forgot password controller
exports.forgotPassword = async (req, res, next) => {
  try {
    await authService.forgotPasswordService(req.body);

    return res.status(200).json({
      status: 200,
      message: 'If an account exists with this email, a password reset OTP will be sent.'
    });

  } catch (error) {
    next(error);
  }
};

// Verify OTP controller
// exports.verifyOtp=async(req,res,next)=>{
//     try{
//         const {email, otp}=req.body;

//         const resetToken=await authService.verifyOtpService({email, otp});

//         res.status(200).json({
//             status:200,
//             message:`<h3>OTP Verified</h3>
//               <p>You're all set! A password reset link has been sent to your email. 
//               Please check your inbox to continue.</p>`,
//             token:resetToken
//         })
//     }catch(error){
//         next(error);
//     }
// }


exports.verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    await authService.verifyOtpService({ email, otp });

    return res.status(200).json({
      status: 200,
      message: 'OTP verified successfully. A password reset link has been sent to your email.'
    });

  } catch (error) {
    next(error);
  }
};

exports.resendOtp = async (req, res, next) => {
    try {

        const { email } = req.body;

        await authService.resendOtpService(email);

        res.status(200).json({
            status: 200,
            message: 'OTP resent successfully'
        });

    } catch (error) {
        // next(error);
        res.status(400).json({
            status:400,
            message:error.message
        })
    }
};

//  Reset password controller
exports.resetPassword=async(req,res,next)=>{
    try{
        const data={
            token: req.params.token,
            password: req.body.password,
        }

        await authService.resetPasswordService(data);

        res.status(200).json({
            status:200,
            message:'Password reset successfully',
        })
    }catch(error){
        next(error);
    }
}

// Logout Controller
exports.signout = async (req, res, next) => {
    try {
        const refreshToken = req.cookies?.refreshToken;

        await authService.logoutService(refreshToken);

        // Clear HTTP-only refresh token cookie.
        res.clearCookie(
            'refreshToken',
            clearRefreshCookieOptions
        );

        return res.status(200).json({
            status: 200,
            message: 'Signed out successfully'
        });

    } catch (error) {
        // Always clear the browser cookie,
        // even if session revocation encounters an error.
        res.clearCookie(
            'refreshToken',
            clearRefreshCookieOptions
        );

        return next(error);
    }
};