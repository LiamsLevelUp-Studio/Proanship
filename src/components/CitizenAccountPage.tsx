import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Download,
  Lock,
  LogIn,
  LogOut,
  MailCheck,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { formatFirebaseAuthError } from '../utils/authHelpers';
import {
  CitizenAccount,
  ensureCitizenAccount,
  getCreditTier,
  updateOwnCitizenProfile,
} from '../utils/citizenRecords';
import { DEFAULT_METADATA } from '../data/contractData';
import { generateBoardingCardPng } from '../utils/exportCardPng';

type AuthMode = 'signin' | 'signup';

interface CitizenAccountPageProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  roundLogoUrl: string | null;
  onRefreshAuth: () => Promise<void>;
  onOpenPrivateAccess: () => void;
  onBackPublic: () => void;
}

export const CitizenAccountPage: React.FC<CitizenAccountPageProps> = ({
  user,
  authReady,
  isAdmin,
  roundLogoUrl,
  onRefreshAuth,
  onOpenPrivateAccess,
  onBackPublic,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [fullNameInput, setFullNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [refreshingVerification, setRefreshingVerification] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);

  const [account, setAccount] = useState<CitizenAccount | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [favoriteDeck, setFavoriteDeck] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [downloadingCard, setDownloadingCard] = useState(false);

  const isVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    if (!authReady || !user || !isVerified) {
      setAccount(null);
      return;
    }
    let active = true;
    setLoadingAccount(true);
    setAuthError(null);
    ensureCitizenAccount(user)
      .then((data) => {
        if (!active) return;
        setAccount(data);
        setDisplayName(data.displayName);
        setFavoriteDeck(data.favoriteDeck);
        setBio(data.bio);
        setLoadingAccount(false);
      })
      .catch(() => {
        if (!active) return;
        setAuthError('Could not load your citizen account record.');
        setLoadingAccount(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, isVerified]);

  const handleGoogleSignIn = async () => {
    setSubmittingAuth(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const email = emailInput.trim();
    if (!email || !passwordInput) {
      setAuthError('Please enter both your email and password.');
      return;
    }

    if (authMode === 'signup' && !fullNameInput.trim()) {
      setAuthError('Please enter your full name to register.');
      return;
    }

    setSubmittingAuth(true);
    try {
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email,
          passwordInput
        );
        await updateProfile(cred.user, {
          displayName: fullNameInput.trim().slice(0, 80),
        });
        await sendEmailVerification(cred.user);
        setPasswordInput('');
        setAuthNotice(
          `Verification link sent to ${email}. Click the link in your inbox, then refresh below.`
        );
      } else {
        await signInWithEmailAndPassword(auth, email, passwordInput);
        setPasswordInput('');
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError(null);
    setAuthNotice(null);
    const email = emailInput.trim();
    if (!email) {
      setAuthError('Enter your email above first, then click Forgot Password.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthNotice(`Password reset email sent to ${email}.`);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    }
  };

  const handleRefreshVerification = async () => {
    setRefreshingVerification(true);
    setAuthError(null);
    try {
      await onRefreshAuth();
      if (auth.currentUser && !auth.currentUser.emailVerified) {
        setAuthError(
          'Your email is not verified yet. Please click the verification link in your inbox first.'
        );
      }
    } finally {
      setRefreshingVerification(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setResendingEmail(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendEmailVerification(user);
      setAuthNotice(`Fresh verification email sent to ${user.email}.`);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setResendingEmail(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setAccount(null);
    setAuthError(null);
    setAuthNotice(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !account) return;
    setSavingProfile(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      await updateOwnCitizenProfile(user.uid, {
        displayName,
        bio,
        favoriteDeck,
      });
      setAccount({
        ...account,
        displayName: displayName.trim() || account.displayName,
        bio: bio.trim(),
        favoriteDeck: favoriteDeck.trim(),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch {
      setSaveError('Could not save profile changes. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDownloadMyCard = async () => {
    if (!account) return;
    setDownloadingCard(true);
    try {
      const blob = await generateBoardingCardPng({
        ...DEFAULT_METADATA,
        citizenName: account.displayName,
        cabinId: account.cabinId,
        citizenRole: account.role,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const slug = account.displayName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      link.download = `proanship_card_${slug || 'citizen'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingCard(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <p className="text-sm text-stone-600">Checking session status...</p>
      </div>
    );
  }

  // Sign-In & Sign-Up View
  if (!user) {
    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-stone-300 rounded-lg p-7 sm:p-9 shadow-sm space-y-6">
          <div className="flex items-center gap-3.5 pb-5 border-b border-stone-200">
            <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-white border border-[#7F1D1D]/40 flex items-center justify-center">
              {roundLogoUrl ? (
                <img
                  src={roundLogoUrl}
                  alt="Proanship round seal"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full"
                />
              ) : (
                <img
                  src={`${import.meta.env.BASE_URL}assets/aistudio/Proanship_logo_c2158fc1.png`}
                  alt="Proanship emblem"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full"
                />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                Citizen Account Portal
              </p>
              <h1 className="font-display text-2xl font-bold text-stone-900">
                {authMode === 'signup'
                  ? 'Create Citizen Account'
                  : 'Sign In to Proanship'}
              </h1>
            </div>
          </div>

          {/* Mode Toggle: Sign In vs Sign Up */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-md border border-stone-200">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setAuthError(null);
                setAuthNotice(null);
              }}
              className={`py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                authMode === 'signin'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setAuthError(null);
                setAuthNotice(null);
              }}
              className={`py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                authMode === 'signup'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {authMode === 'signup' && (
              <div>
                <label
                  htmlFor="citizen-signup-name"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="citizen-signup-name"
                  type="text"
                  maxLength={80}
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder="Write your full name"
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="citizen-auth-email"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Email Address
              </label>
              <input
                id="citizen-auth-email"
                type="email"
                autoComplete="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="citizen-auth-password"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Password {authMode === 'signup' && '(min 6 characters)'}
                </label>
                {authMode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => void handlePasswordReset()}
                    className="text-xs font-medium text-[#7F1D1D] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="citizen-auth-password"
                type="password"
                autoComplete={
                  authMode === 'signup' ? 'new-password' : 'current-password'
                }
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
              />
            </div>

            {authError && (
              <p
                role="alert"
                className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
              >
                {authError}
              </p>
            )}

            {authNotice && (
              <p className="text-xs font-medium text-[#14532D] bg-[#F0FDF4] border border-[#14532D]/25 rounded-md px-3 py-2">
                {authNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {submittingAuth
                  ? 'Please wait...'
                  : authMode === 'signup'
                  ? 'Sign Up with Email'
                  : 'Sign In with Email'}
              </span>
            </button>
          </form>

          <div className="relative py-1">
            <div className="border-t border-stone-200" />
            <span className="px-2.5 bg-white text-xs text-stone-500 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              or
            </span>
          </div>

          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            disabled={submittingAuth}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
          >
            <span>Continue with Google</span>
          </button>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onBackPublic}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Public Website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Email Verification Gate for newly registered Email/Password accounts
  if (!isVerified) {
    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-stone-300 rounded-lg p-7 sm:p-9 shadow-sm space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-stone-200">
            <MailCheck
              className="w-6 h-6 text-[#7F1D1D] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                Verify Your Email
              </p>
              <h1 className="font-display text-2xl font-bold text-stone-900">
                Confirm Your Citizen Account
              </h1>
            </div>
          </div>

          <p className="text-sm text-stone-700 leading-relaxed">
            We sent a verification link to <strong>{user.email}</strong>. Click
            that link in your inbox to activate your Proanship account, then
            click refresh below.
          </p>

          {authError && (
            <p
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
            >
              {authError}
            </p>
          )}

          {authNotice && (
            <p className="text-xs font-medium text-[#14532D] bg-[#F0FDF4] border border-[#14532D]/25 rounded-md px-3 py-2">
              {authNotice}
            </p>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void handleRefreshVerification()}
              disabled={refreshingVerification}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {refreshingVerification
                  ? 'Checking...'
                  : "I've Verified — Refresh"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleResendVerification()}
              disabled={resendingEmail}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer"
            >
              <span>
                {resendingEmail ? 'Sending...' : 'Resend Verification Email'}
              </span>
            </button>
          </div>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onBackPublic}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Website</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const creditTier = getCreditTier(account?.creditScore ?? 680);

  return (
    <div className="py-10 sm:py-14">
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Top Citizen Bar */}
        <div className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 bg-white border border-[#7F1D1D]/40 flex items-center justify-center">
              {roundLogoUrl ? (
                <img
                  src={roundLogoUrl}
                  alt="Proanship round seal"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full"
                />
              ) : (
                <img
                  src={`${import.meta.env.BASE_URL}assets/aistudio/Proanship_logo_c2158fc1.png`}
                  alt="Proanship emblem"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full"
                />
              )}
            </div>

            <div>
              <p className="text-xs text-stone-500">
                <span className="font-semibold uppercase tracking-wider text-[#7F1D1D]">
                  Citizen Account
                </span>
                <span aria-hidden="true"> · </span>
                <span>{user.email}</span>
                {isAdmin && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-stone-900">
                      Ship Administrator
                    </span>
                  </>
                )}
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-stone-900">
                {account?.displayName || user.displayName || 'Proanship Citizen'}
              </h1>
              <p className="mt-0.5 text-sm text-stone-600">
                <span>{account?.role || 'Student & Citizen'}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono text-[#7F1D1D] font-medium tabular-nums">
                  Cabin: {account?.cabinId || 'Unassigned'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenPrivateAccess}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Open Private Access</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {loadingAccount ? (
          <div className="bg-white border border-stone-300/90 rounded-lg p-10 text-center text-sm text-stone-600">
            Loading your Proanship citizen record...
          </div>
        ) : account ? (
          <>
            {/* 4-Column Standing Metrics Strip */}
            <div className="bg-white border border-stone-300/90 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-stone-200">
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Academic Grade
                </p>
                <p className="mt-1.5 font-mono text-3xl font-semibold text-[#7F1D1D] tabular-nums">
                  {account.gradeLetter} · {account.gradePercent}%
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  {account.employmentStatus === 'employed'
                    ? 'Employed Worker Track'
                    : 'Rule 5 Grade-Scaled Standing'}
                </p>
              </div>

              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Citizen Credit Score
                </p>
                <p className="mt-1.5 font-mono text-3xl font-semibold text-stone-900 tabular-nums">
                  {account.creditScore}{' '}
                  <span className="text-sm font-normal text-stone-500">
                    / 850
                  </span>
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  Tier: <strong>{creditTier.label}</strong>
                </p>
              </div>

              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Credits &amp; Stipend
                </p>
                <p className="mt-1.5 font-mono text-3xl font-semibold text-stone-900 tabular-nums">
                  {account.creditBalance.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-stone-600 tabular-nums">
                  Monthly Stipend: {account.stipendCredits.toLocaleString()}{' '}
                  Credits/mo
                </p>
              </div>

              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Attendance &amp; Merit
                </p>
                <p className="mt-1.5 font-mono text-3xl font-semibold text-stone-900 tabular-nums">
                  {account.attendancePct}%
                </p>
                <p className="mt-1 text-xs text-stone-600 tabular-nums">
                  {account.meritPoints} Merit Pts · {account.infractionsCount}{' '}
                  Infractions
                </p>
              </div>
            </div>

            {/* Detail Columns */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Official Ship Assignment & Notes */}
              <div className="lg:col-span-6 bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                      Official Ship Record
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                      Assignments, Standing &amp; Notes
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDownloadMyCard()}
                    disabled={downloadingCard}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#7F1D1D] bg-[#FAF6F0] hover:bg-[#F1E9DC] border border-[#7F1D1D]/30 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {downloadingCard ? 'Saving...' : 'Download Cabin Card'}
                    </span>
                  </button>
                </div>

                <dl className="divide-y divide-stone-200">
                  <div className="py-3 grid grid-cols-3 gap-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Cabin &amp; Deck
                    </dt>
                    <dd className="col-span-2 text-sm text-stone-900 font-mono">
                      {account.cabinId} · {account.deck}
                    </dd>
                  </div>
                  <div className="py-3 grid grid-cols-3 gap-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Boarding Status
                    </dt>
                    <dd className="col-span-2 text-sm font-medium text-stone-900">
                      {account.boardingStatus} ·{' '}
                      {account.contractSigned
                        ? 'Contract Signed'
                        : 'Contract Signature Pending'}
                    </dd>
                  </div>
                  <div className="py-3 grid grid-cols-3 gap-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Ship Duty / Club
                    </dt>
                    <dd className="col-span-2 text-sm text-stone-800">
                      {account.shipDuty || 'General Academy'}
                    </dd>
                  </div>
                  <div className="py-3 grid grid-cols-3 gap-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Credit Rating
                    </dt>
                    <dd className="col-span-2 text-sm text-stone-700">
                      <strong>{creditTier.label}:</strong>{' '}
                      {creditTier.description}
                    </dd>
                  </div>
                </dl>

                <div className="bg-[#FAF6F0] border border-stone-200 rounded-md p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Advisor &amp; Ship Steward Notes
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-800">
                    {account.advisorNotes.trim()
                      ? account.advisorNotes
                      : 'No advisor notes added yet. Grades, credit score, cabin assignment, and notes can be updated by the Ship Administrator in Private Access.'}
                  </p>
                </div>
              </div>

              {/* Right: Citizen Self-Service Profile Preferences */}
              <form
                onSubmit={handleSaveProfile}
                className="lg:col-span-6 bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 space-y-5"
              >
                <div className="border-b border-stone-200 pb-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Personal Profile Settings
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                    Customize Your Citizen Card Details
                  </h2>
                </div>

                <div>
                  <label
                    htmlFor="citizen-display-name"
                    className="block text-xs font-semibold text-stone-700 mb-1"
                  >
                    Display Name
                  </label>
                  <input
                    id="citizen-display-name"
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="citizen-favorite-deck"
                    className="block text-xs font-semibold text-stone-700 mb-1"
                  >
                    Favorite Deck or Evening Activity
                  </label>
                  <input
                    id="citizen-favorite-deck"
                    type="text"
                    maxLength={48}
                    value={favoriteDeck}
                    onChange={(e) => setFavoriteDeck(e.target.value)}
                    placeholder="e.g., Deck 02 Oxygen Forests · Stargazing"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="citizen-bio"
                    className="block text-xs font-semibold text-stone-700 mb-1"
                  >
                    Personal Bio &amp; 150-Year Mission Goal
                  </label>
                  <textarea
                    id="citizen-bio"
                    rows={3}
                    maxLength={240}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your study interests or what you hope to build aboard Proanship..."
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                  />
                </div>

                <p className="text-xs text-stone-500 flex items-center gap-2">
                  <ShieldCheck
                    className="w-4 h-4 text-[#7F1D1D] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Official grades, credit score, cabin ID, and credits are
                    protected and set only by the Ship Administrator.
                  </span>
                </p>

                {saveError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                  >
                    {saveError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {saveSuccess ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Profile Saved</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                      </span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="bg-white border border-stone-300/90 rounded-lg p-8 text-center text-sm text-red-700">
            {authError || 'Could not initialize citizen record.'}
          </div>
        )}
      </div>
    </div>
  );
};
