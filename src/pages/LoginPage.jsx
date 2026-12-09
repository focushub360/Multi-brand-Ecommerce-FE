import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  Mail, 
  Lock, 
  AlertCircle, 
  CheckCircle2, 
  X,
  KeyRound,
  ArrowRight,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { 
  setStoredCustomer, 
  setStoredDealer, 
  authenticateUser, 
  executePendingAction 
} from '../utils/auth';
import { setStoredAdmin } from '../utils/adminAuth';
import { authApi } from '../services/apiClient';
import CategoryShowcase from '../components/auth/CategoryShowcase';

const CURRENT_YEAR = new Date().getFullYear();

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loginSuccess, setLoginSuccess] = useState(null);

  // Forgot Password Modal State ('email' | 'code' | 'reset' | 'success')
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotNewPw, setShowForgotNewPw] = useState(false);
  const [showForgotConfirmPw, setShowForgotConfirmPw] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotNotFound, setForgotNotFound] = useState(false);
  const [forgotInfo, setForgotInfo] = useState('');

  useEffect(() => {
    document.title = 'Sign In | GROVE Marketplace';
    window.scrollTo(0, 0);
  }, []);

  // Validation function for login
  const validateForm = () => {
    const errs = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errs.email = 'Email address is required.';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        errs.email = 'Please enter a valid email address.';
      }
    }

    if (!password) {
      errs.password = 'Password is required.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const res = await authenticateUser(email, password);
      setIsSubmitting(false);

      if (!res.success) {
        setAuthError(res.error);
        return;
      }

      const matchedUser = res.user;
      const userRole = matchedUser.role;

      if (userRole === 'customer') {
        // Authenticate customer session in localStorage (strictly no password)
        setStoredCustomer({
          id: matchedUser.id,
          name: matchedUser.name,
          email: matchedUser.email,
          role: 'customer',
          token: matchedUser.token
        });

        // Execute any pending shopping action (Add to Cart, Wishlist, Buy Now)
        const pendingDest = executePendingAction(matchedUser);

        setLoginSuccess({
          name: matchedUser.name,
          targetText: 'Customer authenticated. Restoring your session...'
        });

        setTimeout(() => {
          const destination = pendingDest || location.state?.from || '/';
          navigate(destination, { replace: true });
        }, 700);
      } else if (userRole === 'dealer') {
        const needsPasswordReset = Boolean(matchedUser.mustChangePassword);
        const needsOnboarding =
          needsPasswordReset ||
          (matchedUser.status === 'PENDING_KYC' && !matchedUser.onboardingConfirmed);

        // Authenticate dealer session in localStorage (strictly no password)
        setStoredDealer({
          id: matchedUser.id,
          name: matchedUser.name,
          email: matchedUser.email,
          role: 'dealer',
          dealerId: matchedUser.dealerId || (
            matchedUser.email?.toLowerCase().includes('dealer2') ? 'DEALER_002' :
            matchedUser.email?.toLowerCase().includes('dealer3') ? 'DEALER_003' :
            matchedUser.email?.toLowerCase().includes('dealer4') ? 'DEALER_004' :
            'DEALER_001'
          ),
          primaryCategory: matchedUser.primaryCategory,
          status: matchedUser.status,
          bankVerificationStatus: matchedUser.bankVerificationStatus,
          onboardingConfirmed: Boolean(matchedUser.onboardingConfirmed),
          mustChangePassword: needsPasswordReset,
          token: matchedUser.token
        });

        if (needsOnboarding) {
          setLoginSuccess({
            name: matchedUser.name,
            targetText: needsPasswordReset
              ? 'Temporary password verified. Please set your permanent password...'
              : 'Please complete your dealership onboarding setup...'
          });

          setTimeout(() => {
            navigate('/reset-password', { replace: true, state: { email: matchedUser.email } });
          }, 700);
        } else {
          setLoginSuccess({
            name: matchedUser.name,
            targetText: 'Dealer authenticated. Redirecting to Dealer Dashboard...'
          });

          setTimeout(() => {
            navigate('/dealer/overview', { replace: true });
          }, 700);
        }
      } else if (userRole === 'admin') {
        // Authenticate admin session in localStorage
        setStoredAdmin({
          id: matchedUser.id,
          name: matchedUser.name,
          email: matchedUser.email,
          role: 'Super Admin',
          token: matchedUser.token
        });

        setLoginSuccess({
          name: matchedUser.name,
          targetText: 'Super Admin authenticated. Redirecting to Admin Dashboard...'
        });

        setTimeout(() => {
          navigate('/admin/dashboard', { replace: true });
        }, 700);
      } else {
        setAuthError(`Access restricted: Unsupported role "${userRole}". Please contact GROVE support.`);
      }
    } catch (err) {
      setIsSubmitting(false);
      setAuthError(err.message || 'Authentication error. Please try again.');
    }
  };

  const forgotPasswordRules = {
    minLength: forgotNewPassword.length >= 8,
    hasUpper: /[A-Z]/.test(forgotNewPassword),
    hasLower: /[a-z]/.test(forgotNewPassword),
    hasNumber: /\d/.test(forgotNewPassword),
    hasSpecial: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~]/.test(forgotNewPassword),
    matches: Boolean(forgotConfirmPassword) && forgotNewPassword === forgotConfirmPassword
  };
  const isForgotPasswordValid = Object.values(forgotPasswordRules).every(Boolean);

  // Step 1: Validate email & check DB before sending 6-digit code
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotNotFound(false);
    setForgotInfo('');

    const trimmed = forgotEmail.trim();
    if (!trimmed) {
      setForgotError('Please enter your email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await authApi.sendForgotPasswordCode(trimmed);
      setForgotEmail(trimmed);
      setForgotInfo(res?.message || `Verification code sent to ${trimmed}.`);
      setForgotStep('code');
    } catch (err) {
      if (err?.status === 404) {
        setForgotNotFound(true);
        setForgotError(err.message || 'Invalid mail — no account found. Try signing up.');
      } else {
        setForgotError(err?.message || 'Unable to send verification code. Please try again.');
      }
    } finally {
      setForgotLoading(false);
    }
  };

  // Step 2: Verify 6-digit OTP code
  const handleVerifyForgotCode = async (e) => {
    e.preventDefault();
    setForgotError('');
    const cleanCode = forgotCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setForgotError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setForgotLoading(true);
    try {
      await authApi.verifyForgotPasswordCode(forgotEmail, cleanCode);
      setForgotStep('reset');
    } catch (err) {
      setForgotError(err?.message || 'Invalid or expired verification code.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Step 3: Reset password with strong password conditions
  const handleResetForgotPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    if (!isForgotPasswordValid) {
      setForgotError('Please satisfy all password requirements and ensure both passwords match.');
      return;
    }

    setForgotLoading(true);
    try {
      await authApi.resetForgotPassword({
        email: forgotEmail,
        code: forgotCode.trim(),
        newPassword: forgotNewPassword,
        confirmPassword: forgotConfirmPassword
      });
      setEmail(forgotEmail);
      setForgotStep('success');
    } catch (err) {
      setForgotError(err?.message || 'Failed to reset password. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  const closeForgotModal = () => {
    setForgotModalOpen(false);
    setForgotStep('email');
    setForgotEmail('');
    setForgotCode('');
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setShowForgotNewPw(false);
    setShowForgotConfirmPw(false);
    setForgotError('');
    setForgotNotFound(false);
    setForgotInfo('');
  };

  return (
    <main className="min-h-screen bg-[#F8FAF5] text-neutral-900 flex flex-col justify-between font-sans selection:bg-[#1B4332] selection:text-white px-4 sm:px-6 md:px-8 py-6 sm:py-10">
      {/* Top Bar with Brand and Return Link */}
      <div className="max-w-[1140px] w-full mx-auto flex items-center justify-between pb-4 sm:pb-6">
        <Link 
          to="/" 
          className="font-extrabold text-[24px] sm:text-[28px] tracking-[-0.03em] text-[#012D1D] hover:opacity-90 transition-opacity focus:outline-none"
        >
          GROVE
        </Link>

        <button
          type="button"
          onClick={() => {
            if (window.history.state?.idx > 0) navigate(-1);
            else navigate('/');
          }}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-neutral-600 hover:text-[#1B4332] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden min-[380px]:inline">Back</span>
          <span className="min-[380px]:hidden">Back</span>
        </button>
      </div>

      {/* Main Authentication Grid */}
      <div className="flex-1 flex items-center justify-center w-full my-auto py-4">
        <div className="w-full max-w-[1140px] bg-white rounded-[26px] sm:rounded-[32px] border border-neutral-200/80 shadow-[0_20px_50px_rgba(1,45,29,0.06)] overflow-hidden grid grid-cols-1 lg:grid-cols-2">
          {/* Left Column: Sign In Form */}
          <div className="p-6 sm:p-10 flex flex-col justify-between">
            {/* Mobile Category Showcase Banner */}
            <div className="block lg:hidden mb-6">
              <CategoryShowcase isMobile={true} />
            </div>

            <div>
              {/* Form Header */}
              <div className="mb-6 sm:mb-8">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#1B4332] bg-[#EBF4EE] px-3 py-1 rounded-full inline-block mb-2.5">
                  Account Access
                </span>
                <h1 
                  className="text-2xl sm:text-3xl font-extrabold text-[#081C15] tracking-tight leading-tight"
                  style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                >
                  Welcome back to GROVE
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-neutral-500 font-normal leading-relaxed">
                  Sign in to manage verified agricultural products, tractor delivery tracking, and partner orders.
                </p>
              </div>

            {/* Shopping Action Login Prompt */}
            {location.state?.message && !authError && !loginSuccess && (
              <div className="mb-5 p-3.5 rounded-[14px] bg-[#E9F3ED] border border-[#1B4332]/25 text-[#1B4332] flex items-center gap-2.5 text-xs font-bold animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-[#1B4332] shrink-0" />
                <span>{location.state.message}</span>
              </div>
            )}

            {/* Login Success Alert */}
            {loginSuccess && (
              <div className="mb-6 p-4 rounded-[16px] bg-[#EBF4EE] border border-[#40916C]/40 text-[#081C15] flex items-center gap-3 animate-in fade-in duration-200">
                <CheckCircle2 className="w-5 h-5 text-[#40916C] shrink-0" />
                <div className="text-xs">
                  <p className="font-bold">Welcome, {loginSuccess.name}!</p>
                  <p className="text-neutral-600 mt-0.5">{loginSuccess.targetText || 'Credentials authenticated. Redirecting...'}</p>
                </div>
              </div>
            )}

            {/* Invalid Credentials Error Banner */}
            {authError && (
              <div className="mb-5 p-3.5 rounded-[14px] bg-red-50 border border-red-200 text-red-700 flex items-start gap-2.5 text-xs animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold leading-snug">{authError}</p>
                </div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                  {/* Email Field */}
                  <div>
                    <label 
                      htmlFor="login-email"
                      className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5"
                    >
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <Mail className="absolute left-3.5 w-4 h-4 text-neutral-400 pointer-events-none" />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                          if (authError) setAuthError('');
                        }}
                        placeholder="e.g. dealer@grove.com"
                        disabled={isSubmitting || loginSuccess}
                        className={`w-full pl-10 pr-3.5 py-3 bg-[#F8FAF5] border rounded-[14px] text-xs sm:text-sm font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white transition-all ${
                          errors.email 
                            ? 'border-red-400 ring-2 ring-red-100' 
                            : 'border-neutral-200 focus:border-[#1B4332] focus:ring-2 focus:ring-[#1B4332]/10'
                        }`}
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1.5 text-[11.5px] font-semibold text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.email}</span>
                      </p>
                    )}
                  </div>

                  {/* Password Field */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label 
                        htmlFor="login-password"
                        className="block text-xs font-bold text-neutral-700 uppercase tracking-wider"
                      >
                        Password <span className="text-red-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(email);
                          setForgotModalOpen(true);
                        }}
                        className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>

                    <div className="relative flex items-center">
                      <Lock className="absolute left-3.5 w-4 h-4 text-neutral-400 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                          if (authError) setAuthError('');
                        }}
                        placeholder="Enter your password"
                        disabled={isSubmitting || loginSuccess}
                        className={`w-full pl-10 pr-10 py-3 bg-[#F8FAF5] border rounded-[14px] text-xs sm:text-sm font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white transition-all ${
                          errors.password 
                            ? 'border-red-400 ring-2 ring-red-100' 
                            : 'border-neutral-200 focus:border-[#1B4332] focus:ring-2 focus:ring-[#1B4332]/10'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4 stroke-[2]" />
                        ) : (
                          <Eye className="w-4 h-4 stroke-[2]" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1.5 text-[11.5px] font-semibold text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.password}</span>
                      </p>
                    )}
                  </div>

                  {/* Primary Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting || Boolean(loginSuccess)}
                      className="w-full py-3.5 px-6 rounded-[14px] bg-[#012D1D] hover:bg-[#081C15] text-white font-extrabold text-xs sm:text-sm transition-all duration-200 shadow-md shadow-[#012D1D]/15 hover:shadow-lg active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Verifying Credentials...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In to GROVE</span>
                          <ArrowRight className="w-4 h-4 stroke-[2.2]" />
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Bottom Switch Link to Sign Up */}
                <div className="mt-6 pt-5 border-t border-neutral-100 text-center text-xs sm:text-[13px] text-neutral-600">
                  <span>Don&apos;t have an account? </span>
                  <Link 
                    to="/signup" 
                    className="font-bold text-[#012D1D] hover:text-[#1B4332] hover:underline focus:outline-none"
                  >
                    Create an account
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column: Category Showcase Sidebar */}
            <div className="hidden lg:block w-full h-[570px] overflow-hidden p-3 sm:p-4 bg-[#F8FAF5]/60">
              <CategoryShowcase />
            </div>
          </div>
        </div>

      {/* Footer copyright */}
      <div className="max-w-[1140px] w-full mx-auto text-center pt-6 text-xs text-neutral-400">
        <p>© {CURRENT_YEAR} GROVE Marketplace. All rights reserved. Secure SSL Authentication.</p>
      </div>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div 
          role="dialog" 
          aria-modal="true" 
          className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="w-full max-w-md bg-white rounded-[24px] p-6 sm:p-7 shadow-2xl border border-neutral-200 relative animate-in zoom-in-95 duration-150">
            {/* Close Button */}
            <button
              type="button"
              onClick={closeForgotModal}
              aria-label="Close modal"
              className="absolute top-5 right-5 p-1 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-[#EBF4EE] text-[#1B4332] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#081C15] tracking-tight">
                  Reset Password
                </h3>
                <p className="text-xs text-neutral-500 font-medium">
                  GROVE Account Recovery
                </p>
              </div>
            </div>

            {forgotStep === 'success' ? (
              <div className="space-y-4">
                <div className="p-4 rounded-[16px] bg-[#EBF4EE] border border-[#40916C]/30 text-xs text-neutral-800 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-[#1B4332]">
                    <CheckCircle2 className="w-4 h-4 text-[#40916C]" />
                    <span>Password Reset Successful</span>
                  </div>
                  <p className="text-neutral-600 leading-relaxed text-[11.5px]">
                    Your password for <strong>{forgotEmail}</strong> has been updated. You can now sign in with your new password.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeForgotModal}
                  className="w-full py-2.5 rounded-[12px] bg-[#012D1D] hover:bg-[#081C15] text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            ) : forgotStep === 'code' ? (
              <form onSubmit={handleVerifyForgotCode} noValidate className="space-y-3.5">
                {forgotInfo && (
                  <div className="p-3 rounded-[12px] bg-[#EBF4EE] border border-[#40916C]/30 text-[11.5px] text-[#1B4332] font-medium">
                    {forgotInfo}
                  </div>
                )}

                <div>
                  <label htmlFor="forgot-code" className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    6-Digit Verification Code
                  </label>
                  <div className="relative flex items-center">
                    <ShieldCheck className="absolute left-3 w-4 h-4 text-neutral-400 pointer-events-none" />
                    <input
                      id="forgot-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={forgotCode}
                      onChange={(e) => {
                        setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                        if (forgotError) setForgotError('');
                      }}
                      placeholder="Enter 6-digit code"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#F8FAF5] border border-neutral-300 rounded-[12px] text-sm font-mono tracking-[0.25em] font-bold text-neutral-900 placeholder:tracking-normal placeholder:font-sans placeholder:font-medium placeholder:text-neutral-400 focus:outline-none focus:border-[#1B4332] focus:bg-white transition-all"
                    />
                  </div>
                  {forgotError && (
                    <p className="mt-1.5 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{forgotError}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    disabled={forgotLoading}
                    onClick={handleForgotSubmit}
                    className="font-semibold text-[#1B4332] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Resend code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep('email');
                      setForgotError('');
                    }}
                    className="text-neutral-500 hover:text-neutral-800 cursor-pointer"
                  >
                    Change email
                  </button>
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="flex-1 py-2.5 px-4 rounded-[12px] bg-[#012D1D] hover:bg-[#081C15] text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {forgotLoading ? 'Verifying...' : 'Verify Code'}
                  </button>
                  <button
                    type="button"
                    onClick={closeForgotModal}
                    className="py-2.5 px-4 rounded-[12px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : forgotStep === 'reset' ? (
              <form onSubmit={handleResetForgotPassword} noValidate className="space-y-3.5">
                <p className="text-xs text-neutral-600">
                  Create a strong new password for <strong>{forgotEmail}</strong>.
                </p>

                <div>
                  <label htmlFor="forgot-new-password" className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    New Password
                  </label>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 w-4 h-4 text-neutral-400 pointer-events-none" />
                    <input
                      id="forgot-new-password"
                      type={showForgotNewPw ? 'text' : 'password'}
                      value={forgotNewPassword}
                      onChange={(e) => {
                        setForgotNewPassword(e.target.value);
                        if (forgotError) setForgotError('');
                      }}
                      placeholder="Enter new password"
                      className="w-full pl-9 pr-10 py-2.5 bg-[#F8FAF5] border border-neutral-300 rounded-[12px] text-xs font-medium text-neutral-900 focus:outline-none focus:border-[#1B4332] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotNewPw((p) => !p)}
                      className="absolute right-3 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                      aria-label={showForgotNewPw ? 'Hide password' : 'Show password'}
                    >
                      {showForgotNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="forgot-confirm-password" className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Confirm Password
                  </label>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 w-4 h-4 text-neutral-400 pointer-events-none" />
                    <input
                      id="forgot-confirm-password"
                      type={showForgotConfirmPw ? 'text' : 'password'}
                      value={forgotConfirmPassword}
                      onChange={(e) => {
                        setForgotConfirmPassword(e.target.value);
                        if (forgotError) setForgotError('');
                      }}
                      placeholder="Re-enter new password"
                      className="w-full pl-9 pr-10 py-2.5 bg-[#F8FAF5] border border-neutral-300 rounded-[12px] text-xs font-medium text-neutral-900 focus:outline-none focus:border-[#1B4332] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotConfirmPw((p) => !p)}
                      className="absolute right-3 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                      aria-label={showForgotConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showForgotConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Live Password Conditions */}
                <div className="p-3 rounded-[12px] bg-[#F8FAF5] border border-neutral-200 grid grid-cols-2 gap-1.5 text-[11px]">
                  {[
                    { ok: forgotPasswordRules.minLength, label: '8+ characters' },
                    { ok: forgotPasswordRules.hasUpper, label: 'Uppercase (A-Z)' },
                    { ok: forgotPasswordRules.hasLower, label: 'Lowercase (a-z)' },
                    { ok: forgotPasswordRules.hasNumber, label: 'Number (0-9)' },
                    { ok: forgotPasswordRules.hasSpecial, label: 'Special (@#$!...)' },
                    { ok: forgotPasswordRules.matches, label: 'Passwords match' }
                  ].map((rule) => (
                    <div
                      key={rule.label}
                      className={`flex items-center gap-1.5 font-medium ${rule.ok ? 'text-emerald-700' : 'text-neutral-500'}`}
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${rule.ok ? 'text-emerald-600' : 'text-neutral-300'}`} />
                      <span>{rule.label}</span>
                    </div>
                  ))}
                </div>

                {forgotError && (
                  <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{forgotError}</span>
                  </p>
                )}

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={forgotLoading || !isForgotPasswordValid}
                    className="flex-1 py-2.5 px-4 rounded-[12px] bg-[#012D1D] hover:bg-[#081C15] text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {forgotLoading ? 'Resetting...' : 'Reset Password'}
                  </button>
                  <button
                    type="button"
                    onClick={closeForgotModal}
                    className="py-2.5 px-4 rounded-[12px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleForgotSubmit} noValidate className="space-y-3.5">
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Enter your registered GROVE email address. We will verify your account and send a 6-digit code to your inbox.
                </p>

                <div>
                  <label htmlFor="forgot-email" className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3 w-4 h-4 text-neutral-400 pointer-events-none" />
                    <input
                      id="forgot-email"
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (forgotError) setForgotError('');
                        if (forgotNotFound) setForgotNotFound(false);
                      }}
                      placeholder="e.g. user@example.com"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#F8FAF5] border border-neutral-300 rounded-[12px] text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#1B4332] focus:bg-white transition-all"
                    />
                  </div>
                  {forgotError && (
                    <div className="mt-1.5 text-[11px] font-semibold text-red-600 flex items-start justify-between gap-2">
                      <span className="flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        <span>{forgotError}</span>
                      </span>
                      {forgotNotFound && (
                        <Link
                          to="/signup"
                          onClick={closeForgotModal}
                          className="text-[#1B4332] font-bold underline whitespace-nowrap shrink-0"
                        >
                          Try Sign Up &rarr;
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="flex-1 py-2.5 px-4 rounded-[12px] bg-[#012D1D] hover:bg-[#081C15] text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {forgotLoading ? 'Checking & Sending...' : 'Send Verification Code'}
                  </button>
                  <button
                    type="button"
                    onClick={closeForgotModal}
                    className="py-2.5 px-4 rounded-[12px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
