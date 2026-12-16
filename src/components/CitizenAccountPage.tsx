import React, { useEffect, useRef, useState } from 'react';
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
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MailCheck,
  Printer,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { formatFirebaseAuthError } from '../utils/authHelpers';
import {
  CitizenAccount,
  EmploymentStatus,
  ensureCitizenAccount,
  getCreditTier,
  getGradeBandDescription,
  getKeyStageLabel,
  PRIMARY_ADMIN_EMAIL,
  requestYearOrDetailChange,
  submitInitialCitizenSetup,
  subscribeToCitizenAccount,
  updateCitizenSafePreferences,
  YEAR_GROUPS,
  YearGroup,
} from '../utils/citizenRecords';
import { DEFAULT_METADATA } from '../data/contractData';
import { getKeycardLevel, type KeycardId } from '../data/keycards';
import { generateBoardingCardPng } from '../utils/exportCardPng';
import {
  generateKeycardDataUrl,
  generateKeycardPng,
  generateKeycardSheetPng,
  type KeycardRenderInput,
  sanitizeFilenameSegment,
  triggerBlobDownload,
} from '../utils/exportKeycardPng';
import {
  KeycardPrintSheet,
  type PrintableKeycardItem,
} from './KeycardPrintSheet';
import { KeycardVisual } from './KeycardVisual';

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

  // Initial unlocked setup states
  const [setupName, setSetupName] = useState('');
  const [setupYear, setSetupYear] = useState<YearGroup>('Year 7');
  const [setupTutor, setSetupTutor] = useState('');
  const [setupTrack, setSetupTrack] = useState<EmploymentStatus>('student');
  const [setupDuty, setSetupDuty] = useState('General Academy');
  const [setupDeck, setSetupDeck] = useState('');
  const [setupBio, setSetupBio] = useState('');
  const [submittingSetup, setSubmittingSetup] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  // Locked change request state
  const [reqYear, setReqYear] = useState<YearGroup>('Year 8');
  const [reqReason, setReqReason] = useState('');
  const [submittingChangeReq, setSubmittingChangeReq] = useState(false);
  const [changeReqError, setChangeReqError] = useState<string | null>(null);
  const [changeReqSuccess, setChangeReqSuccess] = useState(false);

  // Safe profile preferences (deck & bio)
  const [favoriteDeck, setFavoriteDeck] = useState('');
  const [bio, setBio] = useState('');
  const [prefsDirty, setPrefsDirty] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSuccess, setPrefsSuccess] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  const [downloadingCard, setDownloadingCard] = useState(false);
  const [keycardBusy, setKeycardBusy] = useState<string | null>(null);
  const [keycardError, setKeycardError] = useState<string | null>(null);
  const [printJob, setPrintJob] = useState<{
    title: string;
    items: PrintableKeycardItem[];
  } | null>(null);

  const prefsDirtyRef = useRef(false);
  prefsDirtyRef.current = prefsDirty;
  const userRef = useRef<User | null>(user);
  userRef.current = user;

  const isVerified = Boolean(user?.emailVerified);
  const currentUid = user?.uid ?? null;

  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintJob(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  useEffect(() => {
    if (!authReady || !currentUid || isVerified) return;
    const handleFocus = () => {
      void onRefreshAuth();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [authReady, currentUid, isVerified, onRefreshAuth]);

  useEffect(() => {
    const activeUser = userRef.current;
    if (!authReady || !currentUid || !activeUser || !isVerified) {
      setAccount(null);
      setPrefsDirty(false);
      return;
    }
    let active = true;
    let unsubscribe: (() => void) | null = null;
    setLoadingAccount(true);
    setAuthError(null);
    setPrefsDirty(false);

    ensureCitizenAccount(activeUser)
      .then((data) => {
        if (!active) return;
        setAccount(data);
        setSetupName(data.displayName);
        setSetupYear(data.yearGroup);
        setSetupTutor(data.tutorGroup === 'Unassigned' ? '' : data.tutorGroup);
        setSetupTrack(data.employmentStatus);
        setSetupDuty(data.shipDuty);
        setSetupDeck(data.favoriteDeck);
        setSetupBio(data.bio);
        setReqYear(data.yearGroup);
        setFavoriteDeck(data.favoriteDeck);
        setBio(data.bio);
        setLoadingAccount(false);

        unsubscribe = subscribeToCitizenAccount(
          currentUid,
          (liveAccount) => {
            if (!active) return;
            setAccount(liveAccount);
            if (!prefsDirtyRef.current) {
              setFavoriteDeck(liveAccount.favoriteDeck);
              setBio(liveAccount.bio);
            }
          },
          () => {
            // Retain the loaded citizen record if real-time sync briefly pauses
          }
        );
      })
      .catch(() => {
        if (!active) return;
        setAuthError('Could not load your citizen account record.');
        setLoadingAccount(false);
      });
    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [authReady, currentUid, isVerified]);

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

  const handleSubmitInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !account) return;
    setSetupError(null);
    const cleanName = setupName.trim();
    const cleanTutor = setupTutor.trim();
    if (!cleanName) {
      setSetupError('Please enter your full name before locking your setup.');
      return;
    }
    if (!cleanTutor) {
      setSetupError('Please enter your Tutor / Form Group (e.g., 9T or 10A).');
      return;
    }
    setSubmittingSetup(true);
    try {
      await submitInitialCitizenSetup(user.uid, {
        displayName: cleanName,
        yearGroup: setupYear,
        tutorGroup: cleanTutor,
        employmentStatus: setupTrack,
        shipDuty: setupDuty.trim() || 'General Academy',
        favoriteDeck: setupDeck.trim(),
        bio: setupBio.trim(),
      });
      setAccount({
        ...account,
        displayName: cleanName,
        yearGroup: setupYear,
        tutorGroup: cleanTutor,
        employmentStatus: setupTrack,
        shipDuty: setupDuty.trim() || 'General Academy',
        favoriteDeck: setupDeck.trim(),
        bio: setupBio.trim(),
        enrollmentLocked: true,
        validationStatus: 'Pending Validation',
      });
      setFavoriteDeck(setupDeck.trim());
      setBio(setupBio.trim());
      setReqYear(setupYear);
    } catch {
      setSetupError(
        'Could not lock your enrollment details. Please try again.'
      );
    } finally {
      setSubmittingSetup(false);
    }
  };

  const handleRequestChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !account) return;
    setChangeReqError(null);
    setChangeReqSuccess(false);

    const reason = reqReason.trim();
    if (reason.length < 5) {
      setChangeReqError(
        'Please write at least 5 characters explaining what you want changed (year group, form, or track).'
      );
      return;
    }

    setSubmittingChangeReq(true);
    try {
      await requestYearOrDetailChange(user.uid, {
        requestedYearGroup: reqYear,
        requestedReason: reason,
      });
      setAccount({
        ...account,
        changeRequestStatus: 'Pending Review',
        requestedYearGroup: reqYear,
        requestedReason: reason,
      });
      setReqReason('');
      setChangeReqSuccess(true);
      setTimeout(() => setChangeReqSuccess(false), 4000);
    } catch {
      setChangeReqError('Could not send your change request. Please try again.');
    } finally {
      setSubmittingChangeReq(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !account) return;
    setSavingPrefs(true);
    setPrefsError(null);
    setPrefsSuccess(false);
    try {
      await updateCitizenSafePreferences(user.uid, {
        bio,
        favoriteDeck,
      });
      setAccount({
        ...account,
        bio: bio.trim(),
        favoriteDeck: favoriteDeck.trim(),
      });
      setPrefsDirty(false);
      setPrefsSuccess(true);
      setTimeout(() => setPrefsSuccess(false), 3000);
    } catch {
      setPrefsError('Could not save preferences. Please try again.');
    } finally {
      setSavingPrefs(false);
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
        citizenRole: `${account.yearGroup} · ${account.role}`,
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

  const buildMyKeycardInput = (
    citizen: CitizenAccount,
    levelId: KeycardId
  ): KeycardRenderInput => ({
    levelId,
    holderName: citizen.displayName,
    holderMeta: `${citizen.cabinId} · ${citizen.yearGroup}`,
    holderSeed: `${citizen.uid}-${citizen.displayName}`,
    blank: false,
    shipName: DEFAULT_METADATA.shipName,
  });

  const handleDownloadKeycard = async (levelId: KeycardId) => {
    if (!account) return;
    setKeycardError(null);
    setKeycardBusy(`dl-${levelId}`);
    try {
      const level = getKeycardLevel(levelId);
      const blob = await generateKeycardPng(
        buildMyKeycardInput(account, levelId)
      );
      const levelSlug = sanitizeFilenameSegment(level.code);
      const nameSlug = sanitizeFilenameSegment(account.displayName);
      triggerBlobDownload(
        blob,
        `proanship-keycard-${levelSlug}-${nameSlug}.png`
      );
    } catch {
      setKeycardError('Could not download that keycard PNG. Please try again.');
    } finally {
      setKeycardBusy(null);
    }
  };

  const handleDownloadAllKeycards = async () => {
    if (!account || account.keycards.length === 0) return;
    setKeycardError(null);
    setKeycardBusy('dl-all');
    try {
      const inputs = account.keycards.map((id) =>
        buildMyKeycardInput(account, id)
      );
      const blob = await generateKeycardSheetPng(
        inputs,
        `${DEFAULT_METADATA.shipName} · ${account.displayName}'s Keycards`
      );
      const nameSlug = sanitizeFilenameSegment(account.displayName);
      triggerBlobDownload(blob, `proanship-keycards-${nameSlug}.png`);
    } catch {
      setKeycardError(
        'Could not download your keycards sheet. Please try again.'
      );
    } finally {
      setKeycardBusy(null);
    }
  };

  const handlePrintKeycards = async (levelIds: KeycardId[], title: string) => {
    if (!account || levelIds.length === 0) return;
    setKeycardError(null);
    setKeycardBusy(levelIds.length === 1 ? `pr-${levelIds[0]}` : 'pr-all');
    try {
      const items: PrintableKeycardItem[] = await Promise.all(
        levelIds.map(async (id, idx) => {
          const level = getKeycardLevel(id);
          const dataUrl = await generateKeycardDataUrl(
            buildMyKeycardInput(account, id)
          );
          return {
            id: `${id}-${idx}`,
            dataUrl,
            label: `${level.code} ${level.zone} keycard for ${account.displayName}`,
          };
        })
      );
      setPrintJob({ title, items });
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      await new Promise<void>((resolve) => window.setTimeout(resolve, 150));
      window.print();
    } catch {
      setPrintJob(null);
      setKeycardError('Could not prepare keycards for printing.');
    } finally {
      setKeycardBusy(null);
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

  // Email Verification Gate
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
            that link in your inbox (check Spam/Junk too) to activate your
            Proanship account, then click refresh below. Your account becomes
            visible in Private Access as soon as it is verified.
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
    <>
      <div className="no-print py-10 sm:py-14">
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
                {account && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-stone-800">
                      {account.validationStatus}
                    </span>
                  </>
                )}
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
              <p className="mt-0.5 text-sm text-stone-600 tabular-nums">
                <span>
                  {account ? `${account.yearGroup} (Form ${account.tutorGroup})` : 'Proanship Academy'}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{account?.role || 'Student & Citizen'}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono text-[#7F1D1D] font-medium">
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
            {/* 4-Column Standing Metrics Strip (Thomas Adams English Assessment + Ship Standing) */}
            <div className="bg-white border border-stone-300/90 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-stone-200">
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Thomas Adams 9–1 Grade
                </p>
                <p className="mt-1.5 font-mono text-3xl font-semibold text-[#7F1D1D] tabular-nums">
                  Grade {account.gradeDisplay}
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  {getGradeBandDescription(account.gradeBand)} · Target:{' '}
                  <strong className="font-mono">{account.targetGrade}</strong>
                </p>
              </div>

              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Flight Path &amp; AtL
                </p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  {account.flightPathStatus}
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  Attitude to Learning: <strong>{account.atlRating}</strong>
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
                <p className="mt-1 text-xs text-stone-600 tabular-nums">
                  {creditTier.label} ·{' '}
                  {account.creditBalance.toLocaleString()} Credits
                </p>
              </div>

              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Year Group &amp; Attendance
                </p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  {account.yearGroup}
                </p>
                <p className="mt-1 text-xs text-stone-600 tabular-nums">
                  {getKeyStageLabel(account.yearGroup)} · {account.attendancePct}%
                  Attendance
                </p>
              </div>
            </div>

            {/* Detail Columns */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Official Ship Record */}
              <div className="lg:col-span-6 bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                      Official Ship Record
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                      Year Group, Standing &amp; Notes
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
                      Year &amp; Form
                    </dt>
                    <dd className="col-span-2 text-sm text-stone-900">
                      <strong>{account.yearGroup}</strong> ·{' '}
                      {getKeyStageLabel(account.yearGroup)} · Form:{' '}
                      <span className="font-mono">{account.tutorGroup}</span>
                    </dd>
                  </div>
                  <div className="py-3 grid grid-cols-3 gap-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Admin Validation
                    </dt>
                    <dd className="col-span-2 text-sm font-medium text-stone-900">
                      {account.validationStatus}
                      {account.enrollmentLocked
                        ? ' · Enrollment Locked'
                        : ' · Unlocked (Complete setup on right)'}
                    </dd>
                  </div>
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
                      Track &amp; Stipend
                    </dt>
                    <dd className="col-span-2 text-sm text-stone-800 tabular-nums">
                      {account.employmentStatus === 'employed'
                        ? 'Employed Worker Track'
                        : 'Rule 5 Student Stipend Track'}{' '}
                      · {account.stipendCredits.toLocaleString()} Credits/mo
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
                      Merit &amp; Conduct
                    </dt>
                    <dd className="col-span-2 text-sm text-stone-700 tabular-nums">
                      {account.meritPoints} Merit Points ·{' '}
                      {account.infractionsCount} Rule Infractions · Duty:{' '}
                      {account.shipDuty || 'General Academy'}
                    </dd>
                  </div>
                  <div className="py-3 grid grid-cols-3 gap-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Keycards
                    </dt>
                    <dd className="col-span-2 text-sm text-stone-800">
                      {account.keycards.length > 0 ? (
                        <span className="font-mono text-xs font-medium text-stone-900">
                          {account.keycards
                            .map((id) => getKeycardLevel(id).code)
                            .join(' · ')}
                        </span>
                      ) : (
                        <span className="text-stone-500">None assigned</span>
                      )}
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
                      : 'No advisor notes added yet. Grades, target flight path, credit score, and validation status are managed by the Ship Administrator in Private Access.'}
                  </p>
                </div>
              </div>

              {/* Right Column: Either One-Time Setup OR Locked Change Request + Preferences */}
              <div className="lg:col-span-6 space-y-6">
                {!account.enrollmentLocked ? (
                  <form
                    onSubmit={handleSubmitInitialSetup}
                    className="bg-white border-2 border-[#7F1D1D] rounded-lg p-6 sm:p-8 space-y-5"
                  >
                    <div className="border-b border-stone-200 pb-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                        First-Time Citizen Registration · Unlocked
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                        Choose Your Year Group &amp; Academy Details
                      </h2>
                      <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                        Select your English school Year Group, Form/Tutor group,
                        and ship details below.{' '}
                        <strong className="text-stone-900">
                          Once you submit, these details lock and are sent to{' '}
                          {PRIMARY_ADMIN_EMAIL} for validation.
                        </strong>
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="setup-display-name"
                        className="block text-xs font-semibold text-stone-700 mb-1"
                      >
                        Full Name
                      </label>
                      <input
                        id="setup-display-name"
                        type="text"
                        maxLength={80}
                        value={setupName}
                        onChange={(e) => setSetupName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="setup-year-group"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          School Year Group
                        </label>
                        <select
                          id="setup-year-group"
                          value={setupYear}
                          onChange={(e) =>
                            setSetupYear(e.target.value as YearGroup)
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          {YEAR_GROUPS.map((yg) => (
                            <option key={yg} value={yg}>
                              {yg} ({getKeyStageLabel(yg)})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="setup-tutor-group"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Form / Tutor Group
                        </label>
                        <input
                          id="setup-tutor-group"
                          type="text"
                          maxLength={24}
                          value={setupTutor}
                          onChange={(e) => setSetupTutor(e.target.value)}
                          placeholder="e.g., 9T, 10A, 8M"
                          className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="setup-track"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Ship Track
                        </label>
                        <select
                          id="setup-track"
                          value={setupTrack}
                          onChange={(e) =>
                            setSetupTrack(e.target.value as EmploymentStatus)
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          <option value="student">
                            Student (Grade-Scaled Stipend)
                          </option>
                          <option value="employed">
                            Employed Worker Track
                          </option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="setup-duty"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Ship Duty / Subject Focus
                        </label>
                        <input
                          id="setup-duty"
                          type="text"
                          maxLength={80}
                          value={setupDuty}
                          onChange={(e) => setSetupDuty(e.target.value)}
                          placeholder="e.g., Biodome Science / Engineering"
                          className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="setup-deck"
                        className="block text-xs font-semibold text-stone-700 mb-1"
                      >
                        Favorite Deck or Evening Club (Optional)
                      </label>
                      <input
                        id="setup-deck"
                        type="text"
                        maxLength={48}
                        value={setupDeck}
                        onChange={(e) => setSetupDeck(e.target.value)}
                        placeholder="e.g., Deck 02 Oxygen Forests · Robotics"
                        className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="setup-bio"
                        className="block text-xs font-semibold text-stone-700 mb-1"
                      >
                        Personal Bio &amp; 150-Year Goal (Optional)
                      </label>
                      <textarea
                        id="setup-bio"
                        rows={3}
                        maxLength={240}
                        value={setupBio}
                        onChange={(e) => setSetupBio(e.target.value)}
                        placeholder="Share what you hope to study and contribute aboard Proanship..."
                        className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    </div>

                    {setupError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                      >
                        {setupError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submittingSetup}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                    >
                      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {submittingSetup
                          ? 'Locking & Submitting...'
                          : 'Lock Details & Submit for Admin Validation'}
                      </span>
                    </button>
                  </form>
                ) : (
                  <>
                    {/* Locked Status & Change Request Card */}
                    <form
                      onSubmit={handleRequestChange}
                      className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 space-y-5"
                    >
                      <div className="border-b border-stone-200 pb-4">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            Enrollment Locked · {account.validationStatus}
                          </span>
                        </div>
                        <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                          Request Year Group or Track Change
                        </h2>
                        <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                          Your Year Group ({account.yearGroup}) and Form (
                          {account.tutorGroup}) are locked. To change them or
                          update your track, send a request to the Ship
                          Administrator ({PRIMARY_ADMIN_EMAIL}) to review and
                          validate.
                        </p>
                      </div>

                      {account.changeRequestStatus !== 'None' && (
                        <div className="bg-[#FAF6F0] border border-stone-300/80 rounded-md p-4 space-y-1">
                          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                            Latest Change Request ·{' '}
                            <span className="text-[#7F1D1D]">
                              {account.changeRequestStatus}
                            </span>
                          </p>
                          <p className="text-sm text-stone-900">
                            Requested Year:{' '}
                            <strong>{account.requestedYearGroup}</strong>
                          </p>
                          {account.requestedReason && (
                            <p className="text-xs text-stone-600">
                              Reason: “{account.requestedReason}”
                            </p>
                          )}
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="request-year-group"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Requested Year Group
                        </label>
                        <select
                          id="request-year-group"
                          value={reqYear}
                          onChange={(e) =>
                            setReqYear(e.target.value as YearGroup)
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          {YEAR_GROUPS.map((yg) => (
                            <option key={yg} value={yg}>
                              {yg} ({getKeyStageLabel(yg)})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="request-change-reason"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Reason &amp; Details for Admin Review (Form, Track, or
                          Year)
                        </label>
                        <textarea
                          id="request-change-reason"
                          rows={2}
                          maxLength={300}
                          value={reqReason}
                          onChange={(e) => setReqReason(e.target.value)}
                          placeholder="Explain which year group, form tutor, or track needs updating..."
                          className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      {changeReqError && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                        >
                          {changeReqError}
                        </p>
                      )}

                      {changeReqSuccess && (
                        <p className="text-xs font-medium text-[#14532D] bg-[#F0FDF4] border border-[#14532D]/25 rounded-md px-3 py-2">
                          Change request sent to {PRIMARY_ADMIN_EMAIL} for
                          validation.
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submittingChangeReq}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                      >
                        <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {submittingChangeReq
                            ? 'Sending Request...'
                            : 'Request Admin Validation & Change'}
                        </span>
                      </button>
                    </form>

                    {/* Always-Editable Safe Preferences */}
                    <form
                      onSubmit={handleSavePreferences}
                      className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 space-y-4"
                    >
                      <div className="border-b border-stone-200 pb-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                          Personal Card Preferences
                        </p>
                        <h3 className="mt-0.5 font-display text-xl font-semibold text-stone-900">
                          Deck &amp; Bio Note
                        </h3>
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
                          onChange={(e) => {
                            setFavoriteDeck(e.target.value);
                            setPrefsDirty(true);
                          }}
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
                          rows={2}
                          maxLength={240}
                          value={bio}
                          onChange={(e) => {
                            setBio(e.target.value);
                            setPrefsDirty(true);
                          }}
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
                          Thomas Adams 9–1 grades, Year Group, validation
                          status, keycards, and credit scores are locked to
                          Admin approval.
                        </span>
                      </p>

                      {prefsError && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                        >
                          {prefsError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={savingPrefs}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {prefsSuccess ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Preferences Saved</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {savingPrefs
                                ? 'Saving...'
                                : 'Save Deck & Bio Note'}
                            </span>
                          </>
                        )}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>

            {/* Assigned Ship Security Keycards */}
            <section className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                    Security Access Passes
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                    Assigned Ship Keycards
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-stone-600">
                    Keycards handed out by the Ship Administrator appear here
                    automatically. Download or print them at true CR80 card size
                    (85.6 × 54 mm).
                  </p>
                </div>

                {account.keycards.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleDownloadAllKeycards()}
                      disabled={Boolean(keycardBusy)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {keycardBusy === 'dl-all'
                          ? 'Saving...'
                          : `Download All (${account.keycards.length})`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handlePrintKeycards(
                          account.keycards,
                          `${DEFAULT_METADATA.shipName} · ${account.displayName}'s Keycards`
                        )
                      }
                      disabled={Boolean(keycardBusy)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {keycardBusy === 'pr-all' ? 'Preparing...' : 'Print All'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {keycardError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5"
                >
                  {keycardError}
                </p>
              )}

              {account.keycards.length === 0 ? (
                <div className="py-8 text-center space-y-2 bg-[#FAF6F0] border border-stone-200 rounded-md px-4">
                  <KeyRound
                    className="w-6 h-6 text-stone-400 mx-auto"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-stone-800">
                    No keycards assigned yet
                  </p>
                  <p className="text-xs text-stone-600 max-w-md mx-auto">
                    When the Ship Administrator hands you a keycard (from LVL 1
                    Kitchen up to LVL ADMIN), it will show up here ready to view,
                    download, or print.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {account.keycards.map((id) => {
                    const level = getKeycardLevel(id);
                    return (
                      <div key={id} className="space-y-3">
                        <KeycardVisual
                          levelId={id}
                          holderName={account.displayName}
                          holderMeta={`${account.cabinId} · ${account.yearGroup}`}
                          holderSeed={`${account.uid}-${account.displayName}`}
                          roundLogoUrl={roundLogoUrl ?? ''}
                          shipName={DEFAULT_METADATA.shipName}
                          size="md"
                        />
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <p className="text-xs text-stone-700 truncate">
                            <span className="font-mono font-semibold text-stone-900">
                              {level.code}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>
                              {level.id === 'LVL_ADMIN'
                                ? 'All Access'
                                : level.zone}
                            </span>
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleDownloadKeycard(id)}
                              disabled={Boolean(keycardBusy)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 border border-stone-200 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Download
                                className="w-3 h-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {keycardBusy === `dl-${id}` ? '...' : 'PNG'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handlePrintKeycards(
                                  [id],
                                  `${DEFAULT_METADATA.shipName} · ${level.code} ${level.zone} (${account.displayName})`
                                )
                              }
                              disabled={Boolean(keycardBusy)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#7F1D1D] bg-[#FAF6F0] hover:bg-[#F1E9DC] border border-[#7F1D1D]/30 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Printer
                                className="w-3 h-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {keycardBusy === `pr-${id}` ? '...' : 'Print'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        ) : (
          <div className="bg-white border border-stone-300/90 rounded-lg p-8 text-center text-sm text-red-700">
            {authError || 'Could not initialize citizen record.'}
          </div>
        )}
      </div>
      </div>

      <KeycardPrintSheet
        items={printJob?.items ?? []}
        title={printJob?.title}
      />
    </>
  );
};
