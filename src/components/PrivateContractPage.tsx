import React, { useEffect, useMemo, useState } from 'react';
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Download,
  Eraser,
  FileText,
  Lock,
  LogIn,
  LogOut,
  MailCheck,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  ContractMetadata,
  ContractRule,
  DEFAULT_METADATA,
  DEFAULT_RULES,
} from '../data/contractData';
import { auth, googleProvider } from '../firebase';
import { formatFirebaseAuthError } from '../utils/authHelpers';
import {
  AdminCitizenPatch,
  adminDeleteCitizenAccount,
  adminUpdateCitizenAccount,
  BOARDING_STATUSES,
  BoardingStatus,
  CitizenAccount,
  createRosterEntry,
  deleteRosterEntry,
  EmploymentStatus,
  fetchAllCitizenAccounts,
  fetchCharterState,
  fetchRosterEntries,
  getCreditTier,
  getRecommendedStipend,
  GRADE_LETTERS,
  GradeLetter,
  PRIMARY_ADMIN_EMAIL,
  RosterEntry,
  saveCharterState,
} from '../utils/citizenRecords';
import { generateBoardingCardPng } from '../utils/exportCardPng';
import { generateContractDocx } from '../utils/exportDocx';
import { ContractWorkbench } from './ContractWorkbench';

type PrivateTab = 'accounts' | 'cards' | 'contract';

interface PrivateContractPageProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  roundLogoUrl: string | null;
  onRefreshAuth: () => Promise<void>;
  onOpenCitizenPortal: () => void;
  onBackPublic: () => void;
}

export const PrivateContractPage: React.FC<PrivateContractPageProps> = ({
  user,
  authReady,
  isAdmin,
  roundLogoUrl,
  onRefreshAuth,
  onOpenCitizenPortal,
  onBackPublic,
}) => {
  const [activeTab, setActiveTab] = useState<PrivateTab>('accounts');
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [refreshingAuth, setRefreshingAuth] = useState(false);

  // Admin data states
  const [citizens, setCitizens] = useState<CitizenAccount[]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [citizenSearch, setCitizenSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'All' | GradeLetter>('All');
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // Citizen editor state
  const [draft, setDraft] = useState<AdminCitizenPatch | null>(null);
  const [savingCitizen, setSavingCitizen] = useState(false);
  const [citizenSavedBanner, setCitizenSavedBanner] = useState<string | null>(
    null
  );
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  // Roster & Cabin Card state
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [rosterGrade, setRosterGrade] = useState<GradeLetter>('A');
  const [rosterCreditScore, setRosterCreditScore] = useState<number>(740);
  const [rosterNotes, setRosterNotes] = useState<string>('');
  const [addingManifest, setAddingManifest] = useState(false);
  const [addedOk, setAddedOk] = useState(false);
  const [isSavingPng, setIsSavingPng] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Contract Workbench state
  const [metadata, setMetadata] = useState<ContractMetadata>(DEFAULT_METADATA);
  const [rules, setRules] = useState<ContractRule[]>(DEFAULT_RULES);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    let active = true;
    setLoadingAdminData(true);

    Promise.all([
      fetchAllCitizenAccounts(),
      fetchRosterEntries(),
      fetchCharterState(),
    ])
      .then(([citizenList, rosterList, charterState]) => {
        if (!active) return;
        setCitizens(citizenList);
        if (citizenList.length > 0) {
          const first = citizenList[0];
          setSelectedUid(first.uid);
          setDraft(accountToPatch(first));
        }
        setRoster(rosterList);
        setMetadata(charterState.metadata);
        setRules(charterState.rules);
        setLoadingAdminData(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadingAdminData(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  function accountToPatch(c: CitizenAccount): AdminCitizenPatch {
    return {
      displayName: c.displayName,
      cabinId: c.cabinId,
      deck: c.deck,
      role: c.role,
      shipDuty: c.shipDuty,
      boardingStatus: c.boardingStatus,
      contractSigned: c.contractSigned,
      gradeLetter: c.gradeLetter,
      gradePercent: c.gradePercent,
      employmentStatus: c.employmentStatus,
      stipendCredits: c.stipendCredits,
      creditScore: c.creditScore,
      creditBalance: c.creditBalance,
      meritPoints: c.meritPoints,
      attendancePct: c.attendancePct,
      infractionsCount: c.infractionsCount,
      advisorNotes: c.advisorNotes,
    };
  }

  const handleSelectCitizen = (c: CitizenAccount) => {
    setSelectedUid(c.uid);
    setDraft(accountToPatch(c));
    setConfirmDeleteUid(null);
    setCitizenSavedBanner(null);
  };

  const filteredCitizens = useMemo(() => {
    const q = citizenSearch.trim().toLowerCase();
    return citizens.filter((c) => {
      if (gradeFilter !== 'All' && c.gradeLetter !== gradeFilter) return false;
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.cabinId.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q)
      );
    });
  }, [citizens, citizenSearch, gradeFilter]);

  const selectedCitizen = useMemo(
    () => citizens.find((c) => c.uid === selectedUid) ?? null,
    [citizens, selectedUid]
  );

  const accountStats = useMemo(() => {
    const total = citizens.length;
    const avgCredit =
      total > 0
        ? Math.round(
            citizens.reduce((acc, c) => acc + c.creditScore, 0) / total
          )
        : 0;
    const signed = citizens.filter((c) => c.contractSigned).length;
    const honors = citizens.filter((c) => c.gradeLetter === 'A').length;
    return { total, avgCredit, signed, honors };
  }, [citizens]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    if (!adminEmailInput.trim() || !adminPasswordInput) {
      setAuthError('Enter your administrator email and password.');
      return;
    }
    setSigningIn(true);
    try {
      await signInWithEmailAndPassword(
        auth,
        adminEmailInput.trim(),
        adminPasswordInput
      );
      setAdminPasswordInput('');
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSwitchAccount = async () => {
    await signOut(auth);
    setAuthError(null);
    setAuthNotice(null);
  };

  const handleRefreshAdminVerification = async () => {
    setRefreshingAuth(true);
    setAuthError(null);
    try {
      await onRefreshAuth();
    } finally {
      setRefreshingAuth(false);
    }
  };

  const handleSaveCitizenRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCitizen || !draft) return;
    setSavingCitizen(true);
    setCitizenSavedBanner(null);
    try {
      await adminUpdateCitizenAccount(selectedCitizen.uid, draft);
      setCitizens((prev) =>
        prev.map((c) =>
          c.uid === selectedCitizen.uid ? { ...c, ...draft } : c
        )
      );
      setCitizenSavedBanner(`Saved ${draft.displayName}'s citizen record.`);
      setTimeout(() => setCitizenSavedBanner(null), 3500);
    } finally {
      setSavingCitizen(false);
    }
  };

  const handleDeleteCitizen = async (uid: string) => {
    await adminDeleteCitizenAccount(uid);
    const remaining = citizens.filter((c) => c.uid !== uid);
    setCitizens(remaining);
    setConfirmDeleteUid(null);
    if (remaining.length > 0) {
      setSelectedUid(remaining[0].uid);
      setDraft(accountToPatch(remaining[0]));
    } else {
      setSelectedUid(null);
      setDraft(null);
    }
  };

  const handleLoadCitizenIntoCard = (c: CitizenAccount) => {
    const nextMeta: ContractMetadata = {
      ...metadata,
      citizenName: c.displayName,
      cabinId: c.cabinId,
      citizenRole: c.role,
      keepSignatureBlankInWord: false,
    };
    setMetadata(nextMeta);
    if (user) {
      void saveCharterState(user.uid, nextMeta, rules);
    }
    setActiveTab('cards');
  };

  const persistCharter = (
    nextMeta: ContractMetadata,
    nextRules: ContractRule[]
  ) => {
    if (!user || !isAdmin) return;
    void saveCharterState(user.uid, nextMeta, nextRules);
  };

  const handleChangeMetadata = (patch: Partial<ContractMetadata>) => {
    const next = { ...metadata, ...patch };
    setMetadata(next);
    persistCharter(next, rules);
  };

  const handleUpdateRule = (
    ruleNumber: number,
    field: keyof Pick<
      ContractRule,
      'title' | 'clause' | 'firstOffense' | 'repeatOffense'
    >,
    value: string
  ) => {
    const nextRules = rules.map((rule) =>
      rule.number === ruleNumber ? { ...rule, [field]: value } : rule
    );
    setRules(nextRules);
    persistCharter(metadata, nextRules);
  };

  const handleResetAll = () => {
    setMetadata(DEFAULT_METADATA);
    setRules(DEFAULT_RULES);
    persistCharter(DEFAULT_METADATA, DEFAULT_RULES);
    setSaveBanner('Contract text reset to defaults.');
    setTimeout(() => setSaveBanner(null), 2500);
  };

  const handleDownloadWord = async () => {
    setIsExporting(true);
    setExportError(null);
    setExportSuccess(false);
    try {
      const blob = await generateContractDocx(metadata, rules);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeName = metadata.shipName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      link.download = `${safeName || 'proanship'}_150_year_contract.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3500);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Could not generate Word document.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const hasCardFields =
    metadata.citizenName.trim().length > 0 || metadata.cabinId.trim().length > 0;

  const handleAddCardToManifest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || !hasCardFields) return;
    setAddingManifest(true);
    try {
      const entry = await createRosterEntry(user.uid, {
        name: metadata.citizenName.trim(),
        cabinId: metadata.cabinId.trim(),
        role: metadata.citizenRole.trim() || 'Student & Citizen',
        gradeLetter: rosterGrade,
        creditScore: rosterCreditScore,
        notes: rosterNotes,
      });
      setRoster((prev) => [entry, ...prev]);
      setRosterNotes('');
      setAddedOk(true);
      setTimeout(() => setAddedOk(false), 2500);
    } finally {
      setAddingManifest(false);
    }
  };

  const handleRemoveRosterEntry = async (id: string) => {
    await deleteRosterEntry(id);
    setRoster((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDownloadCurrentCard = async () => {
    setIsSavingPng(true);
    try {
      const blob = await generateBoardingCardPng(metadata);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const slug = (
        metadata.citizenName.trim() ||
        metadata.cabinId.trim() ||
        'citizen'
      )
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      link.download = `proanship_card_${slug}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsSavingPng(false);
    }
  };

  const handleDownloadTargetWord = async (
    name: string,
    cabinId: string,
    role: string,
    idKey: string
  ) => {
    setDownloadingId(idKey);
    try {
      const targetMeta: ContractMetadata = {
        ...metadata,
        citizenName: name,
        cabinId,
        citizenRole: role,
        keepSignatureBlankInWord: false,
      };
      const blob = await generateContractDocx(targetMeta, rules);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const slug = (name || cabinId || 'citizen')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      link.download = `proanship_contract_${slug}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadTargetCard = async (
    name: string,
    cabinId: string,
    role: string
  ) => {
    const blob = await generateBoardingCardPng({
      ...metadata,
      citizenName: name,
      cabinId,
      citizenRole: role,
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = (name || cabinId || 'citizen')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    link.download = `proanship_card_${slug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <p className="text-sm text-stone-600">Checking administrator access...</p>
      </div>
    );
  }

  // Gate 1: Not signed in yet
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
                <Lock className="w-5 h-5 text-[#7F1D1D]" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                Owner &amp; Admin Only
              </p>
              <h1 className="font-display text-2xl font-bold text-stone-900">
                Private Access Control
              </h1>
            </div>
          </div>

          <p className="text-sm text-stone-700 leading-relaxed">
            Sign in as Ship Administrator (
            <span className="font-mono text-xs">{PRIMARY_ADMIN_EMAIL}</span>) to
            manage citizen grades, credit scores, Cabin IDs, boarding status,
            and the 1-page Word (.docx) contract.
          </p>

          <form onSubmit={handleEmailSignIn} className="space-y-3.5">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Administrator Email
              </label>
              <input
                id="admin-login-email"
                type="email"
                autoComplete="email"
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                placeholder={PRIMARY_ADMIN_EMAIL}
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Password
              </label>
              <input
                id="admin-login-password"
                type="password"
                autoComplete="current-password"
                value={adminPasswordInput}
                onChange={(e) => setAdminPasswordInput(e.target.value)}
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

            <button
              type="submit"
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {signingIn ? 'Signing In...' : 'Admin Sign In with Email'}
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
            disabled={signingIn}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
          >
            <span>Continue with Google</span>
          </button>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackPublic}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Public Site</span>
            </button>
            <button
              type="button"
              onClick={onOpenCitizenPortal}
              className="text-xs font-semibold text-[#7F1D1D] hover:underline cursor-pointer"
            >
              Citizen Sign In / Sign Up
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 1b: Signed in with matching admin email, but email not yet verified
  if (user.email === PRIMARY_ADMIN_EMAIL && !user.emailVerified) {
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
                Email Verification Required
              </p>
              <h1 className="font-display text-2xl font-bold text-stone-900">
                Verify Admin Email
              </h1>
            </div>
          </div>

          <p className="text-sm text-stone-700 leading-relaxed">
            For security, <strong>{user.email}</strong> must be verified before
            unlocking administrator controls. Click the verification link sent
            to your email or sign in directly with Google.
          </p>

          {authNotice && (
            <p className="text-xs font-medium text-[#14532D] bg-[#F0FDF4] border border-[#14532D]/25 rounded-md px-3 py-2">
              {authNotice}
            </p>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void handleRefreshAdminVerification()}
              disabled={refreshingAuth}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] rounded-md transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {refreshingAuth ? 'Checking...' : "I've Verified — Refresh"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                void sendEmailVerification(user).then(() =>
                  setAuthNotice(`Verification email sent to ${user.email}.`)
                );
              }}
              className="w-full px-4 py-2.5 text-sm font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => void handleSwitchAccount()}
              className="w-full px-4 py-2 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              Sign Out &amp; Use Another Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Signed in as regular citizen, not admin
  if (!isAdmin) {
    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-stone-300 rounded-lg p-7 sm:p-9 shadow-sm space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-stone-200">
            <Lock className="w-6 h-6 text-[#7F1D1D] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                Restricted Area
              </p>
              <h1 className="font-display text-2xl font-bold text-stone-900">
                Administrator Access Required
              </h1>
            </div>
          </div>

          <p className="text-sm text-stone-700 leading-relaxed">
            You are signed in as <strong>{user.email}</strong>. Private Access
            is restricted strictly to{' '}
            <span className="font-mono text-xs">{PRIMARY_ADMIN_EMAIL}</span>.
          </p>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenCitizenPortal}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] rounded-md transition-colors cursor-pointer"
            >
              <span>Go to My Citizen Account</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSwitchAccount()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer"
            >
              <span>Sign Out &amp; Switch Account</span>
            </button>
          </div>

          <div className="pt-4 border-t border-stone-200">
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

  // Unlocked Admin Console
  return (
    <div className="pb-16">
      {/* Admin Header Strip */}
      <div className="no-print bg-white border-b border-stone-300/80">
        <div className="max-w-[1340px] mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck
              className="w-5 h-5 text-[#7F1D1D] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-stone-900">
                Private Access · Ship Administrator Console
              </p>
              <p className="text-xs text-stone-500">
                Signed in as {user.email} ·{' '}
                {saveBanner || 'Synced with Firestore'}
              </p>
            </div>
          </div>

          {/* Workspace Mode Switch (below top bar) */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Private Access workspace tabs"
              className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-md border border-stone-200"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'accounts'}
                onClick={() => setActiveTab('accounts')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'accounts'
                    ? 'bg-[#7F1D1D] text-white'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                Citizen Accounts ({citizens.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'cards'}
                onClick={() => setActiveTab('cards')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'cards'
                    ? 'bg-[#7F1D1D] text-white'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                Cabin Cards &amp; Roster ({roster.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'contract'}
                onClick={() => setActiveTab('contract')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'contract'
                    ? 'bg-[#7F1D1D] text-white'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                Word Contract (.docx)
              </button>
            </div>

            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: Citizen Accounts Manager (Grades, Credit Score, Stipends & Records) */}
      {activeTab === 'accounts' && (
        <section className="no-print max-w-[1340px] mx-auto px-4 sm:px-6 pt-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
                Citizen Accounts &amp; Standing · Admin Controls
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-stone-900 text-balance">
                Set Grades, Credit Scores, Stipends &amp; Ship Records
              </h1>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                Select any registered citizen below to set their school grade,
                credit score, monthly credit stipend, Cabin ID, boarding status,
                conduct record, and advisor notes. Changes appear immediately in
                their Citizen Account portal.
              </p>
            </div>
          </div>

          {/* 4-Column Admin KPI Strip */}
          <div className="bg-white border border-stone-300/90 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-stone-200">
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Registered Accounts
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                {accountStats.total}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Avg Credit Score
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#7F1D1D] tabular-nums">
                {accountStats.avgCredit || '—'}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Grade A Scholars
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                {accountStats.honors}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Contracts Signed
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                {accountStats.signed} / {accountStats.total}
              </p>
            </div>
          </div>

          {loadingAdminData ? (
            <div className="bg-white border border-stone-300/90 rounded-lg p-12 text-center text-sm text-stone-600">
              Loading citizen accounts...
            </div>
          ) : citizens.length === 0 ? (
            <div className="bg-white border border-stone-300/90 rounded-lg p-12 text-center space-y-3">
              <Users
                className="w-8 h-8 text-[#7F1D1D] mx-auto"
                aria-hidden="true"
              />
              <h2 className="font-display text-2xl font-semibold text-stone-900">
                No Citizen Accounts Signed In Yet
              </h2>
              <p className="text-sm text-stone-600 max-w-lg mx-auto leading-relaxed">
                When classmates or passengers sign in via{' '}
                <strong>My Account</strong>, their citizen profile appears here
                automatically so you can assign their grades, credit score,
                credits, and Cabin ID. You can also create manual Cabin Cards
                anytime in the <strong>Cabin Cards &amp; Roster</strong> tab.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('cards')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] rounded-md transition-colors cursor-pointer"
                >
                  Open Cabin Cards &amp; Roster
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Searchable Citizen Accounts List */}
              <div className="lg:col-span-5 bg-white border border-stone-300/90 rounded-lg overflow-hidden">
                <div className="p-4 border-b border-stone-200 space-y-3 bg-[#FAF6F0]">
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={citizenSearch}
                      onChange={(e) => setCitizenSearch(e.target.value)}
                      placeholder="Search by name, email, or Cabin ID..."
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {(['All', ...GRADE_LETTERS] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGradeFilter(g)}
                        className={`px-2.5 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer ${
                          gradeFilter === g
                            ? 'bg-[#7F1D1D] text-white'
                            : 'bg-white text-stone-700 border border-stone-300 hover:border-[#7F1D1D]/50'
                        }`}
                      >
                        {g === 'All' ? 'All' : `Grade ${g}`}
                      </button>
                    ))}
                  </div>
                </div>

                <ul className="divide-y divide-stone-200 max-h-[680px] overflow-y-auto">
                  {filteredCitizens.map((c) => {
                    const isSelected = c.uid === selectedUid;
                    return (
                      <li key={c.uid}>
                        <button
                          type="button"
                          onClick={() => handleSelectCitizen(c)}
                          className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#FAF6F0]'
                              : 'bg-white hover:bg-stone-50'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="font-display text-xl font-semibold text-stone-900 truncate">
                              {c.displayName}
                            </p>
                            <span className="font-mono text-xs font-semibold text-[#7F1D1D] tabular-nums shrink-0">
                              Grade {c.gradeLetter} · {c.creditScore} CS
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-stone-500 truncate">
                            {c.email}
                          </p>
                          <p className="mt-1.5 text-xs text-stone-600 tabular-nums">
                            <span>Cabin: {c.cabinId}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{c.boardingStatus}</span>
                          </p>
                        </button>
                      </li>
                    );
                  })}
                  {filteredCitizens.length === 0 && (
                    <li className="p-6 text-center text-sm text-stone-500">
                      No matching citizen accounts.
                    </li>
                  )}
                </ul>
              </div>

              {/* Right: Comprehensive Citizen Editor */}
              {selectedCitizen && draft && (
                <form
                  onSubmit={handleSaveCitizenRecord}
                  className="lg:col-span-7 bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 space-y-7"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-stone-200 pb-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                        Editing Citizen Record · {selectedCitizen.email}
                      </p>
                      <h2 className="mt-1 font-display text-3xl font-semibold text-stone-900">
                        {draft.displayName}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleLoadCitizenIntoCard(selectedCitizen)
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Load to Cabin Card
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDownloadTargetWord(
                            draft.displayName,
                            draft.cabinId,
                            draft.role,
                            selectedCitizen.uid
                          )
                        }
                        disabled={downloadingId === selectedCitizen.uid}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#7F1D1D] bg-[#FAF6F0] hover:bg-[#F1E9DC] border border-[#7F1D1D]/30 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Word (.docx)</span>
                      </button>
                    </div>
                  </div>

                  {/* Section 1: Grades & Stipend */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        01. Academic Grades &amp; Monthly Stipend (Rule 5)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            stipendCredits: getRecommendedStipend(
                              draft.gradeLetter,
                              draft.employmentStatus
                            ),
                          })
                        }
                        className="text-xs font-semibold text-[#7F1D1D] hover:underline cursor-pointer"
                      >
                        Auto-calculate stipend from grade
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs font-semibold text-stone-700 mb-1.5">
                          Grade Letter
                        </p>
                        <div className="grid grid-cols-5 gap-1">
                          {GRADE_LETTERS.map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => {
                                const suggestedPercent =
                                  g === 'A'
                                    ? 95
                                    : g === 'B'
                                    ? 85
                                    : g === 'C'
                                    ? 75
                                    : g === 'D'
                                    ? 65
                                    : 50;
                                setDraft({
                                  ...draft,
                                  gradeLetter: g,
                                  gradePercent: suggestedPercent,
                                  stipendCredits: getRecommendedStipend(
                                    g,
                                    draft.employmentStatus
                                  ),
                                });
                              }}
                              className={`py-2 text-xs font-mono font-semibold rounded border transition-colors cursor-pointer ${
                                draft.gradeLetter === g
                                  ? 'bg-[#7F1D1D] text-white border-[#7F1D1D]'
                                  : 'bg-stone-50 text-stone-800 border-stone-300 hover:border-[#7F1D1D]/50'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-grade-percent"
                          className="block text-xs font-semibold text-stone-700 mb-1.5"
                        >
                          Grade Score (%)
                        </label>
                        <input
                          id="admin-grade-percent"
                          type="number"
                          min={0}
                          max={100}
                          value={draft.gradePercent}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              gradePercent: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 font-mono text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-employment-status"
                          className="block text-xs font-semibold text-stone-700 mb-1.5"
                        >
                          Employment Track
                        </label>
                        <select
                          id="admin-employment-status"
                          value={draft.employmentStatus}
                          onChange={(e) => {
                            const status = e.target.value as EmploymentStatus;
                            setDraft({
                              ...draft,
                              employmentStatus: status,
                              stipendCredits: getRecommendedStipend(
                                draft.gradeLetter,
                                status
                              ),
                            });
                          }}
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          <option value="student">Student (Stipend)</option>
                          <option value="employed">Employed Worker</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Credit Score & Credits */}
                  <div className="pt-5 border-t border-stone-200 space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        02. Citizen Credit Score &amp; Credit Balance
                      </p>
                      <span className="font-mono text-xs font-semibold text-[#7F1D1D] tabular-nums">
                        {draft.creditScore} / 850 ·{' '}
                        {getCreditTier(draft.creditScore).label}
                      </span>
                    </div>

                    <div className="bg-[#FAF6F0] border border-stone-200 rounded-md p-4 space-y-3">
                      <div className="flex items-center gap-4">
                        <input
                          type="range"
                          aria-label="Credit score slider"
                          min={300}
                          max={850}
                          value={draft.creditScore}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              creditScore: Number(e.target.value),
                            })
                          }
                          className="flex-1 accent-[#7F1D1D] cursor-pointer"
                        />
                        <input
                          type="number"
                          aria-label="Credit score exact value"
                          min={300}
                          max={850}
                          value={draft.creditScore}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              creditScore: Number(e.target.value),
                            })
                          }
                          className="w-24 px-3 py-1.5 font-mono text-sm font-semibold bg-white border border-stone-300 rounded-md text-stone-900 text-center"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div>
                          <label
                            htmlFor="admin-stipend-credits"
                            className="block text-xs font-semibold text-stone-700 mb-1"
                          >
                            Monthly Stipend / Salary (Credits/mo)
                          </label>
                          <input
                            id="admin-stipend-credits"
                            type="number"
                            min={0}
                            max={50000}
                            value={draft.stipendCredits}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                stipendCredits: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 font-mono text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="admin-credit-balance"
                            className="block text-xs font-semibold text-stone-700 mb-1"
                          >
                            Current Credit Balance
                          </label>
                          <input
                            id="admin-credit-balance"
                            type="number"
                            min={0}
                            max={1000000}
                            value={draft.creditBalance}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                creditBalance: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 font-mono text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Cabin, Role & Conduct */}
                  <div className="pt-5 border-t border-stone-200 space-y-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      03. Cabin Assignment, Duty &amp; Conduct Record
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="admin-display-name"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Citizen Full Name
                        </label>
                        <input
                          id="admin-display-name"
                          type="text"
                          maxLength={80}
                          value={draft.displayName}
                          onChange={(e) =>
                            setDraft({ ...draft, displayName: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-cabin-id"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Cabin ID
                        </label>
                        <input
                          id="admin-cabin-id"
                          type="text"
                          maxLength={48}
                          value={draft.cabinId}
                          onChange={(e) =>
                            setDraft({ ...draft, cabinId: e.target.value })
                          }
                          placeholder="e.g., Cabin B-14"
                          className="w-full px-3 py-2 font-mono text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-deck"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Assigned Deck
                        </label>
                        <input
                          id="admin-deck"
                          type="text"
                          maxLength={48}
                          value={draft.deck}
                          onChange={(e) =>
                            setDraft({ ...draft, deck: e.target.value })
                          }
                          placeholder="e.g., Deck 03 Habitat Ring"
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-role"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Role Aboard Ship
                        </label>
                        <input
                          id="admin-role"
                          type="text"
                          maxLength={60}
                          value={draft.role}
                          onChange={(e) =>
                            setDraft({ ...draft, role: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-ship-duty"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Ship Duty / Academy Track
                        </label>
                        <input
                          id="admin-ship-duty"
                          type="text"
                          maxLength={80}
                          value={draft.shipDuty}
                          onChange={(e) =>
                            setDraft({ ...draft, shipDuty: e.target.value })
                          }
                          placeholder="e.g., Biodome Botany"
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-boarding-status"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Boarding &amp; Conduct Status
                        </label>
                        <select
                          id="admin-boarding-status"
                          value={draft.boardingStatus}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              boardingStatus: e.target.value as BoardingStatus,
                            })
                          }
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          {BOARDING_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label
                          htmlFor="admin-attendance"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          10 AM Attendance (%)
                        </label>
                        <input
                          id="admin-attendance"
                          type="number"
                          min={0}
                          max={100}
                          value={draft.attendancePct}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              attendancePct: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 font-mono text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-merits"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Merit Points
                        </label>
                        <input
                          id="admin-merits"
                          type="number"
                          min={0}
                          max={10000}
                          value={draft.meritPoints}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              meritPoints: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 font-mono text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-infractions"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Rule Infractions
                        </label>
                        <input
                          id="admin-infractions"
                          type="number"
                          min={0}
                          max={100}
                          value={draft.infractionsCount}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              infractionsCount: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 font-mono text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={draft.contractSigned}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            contractSigned: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-stone-300 accent-[#7F1D1D]"
                      />
                      <span className="text-sm font-medium text-stone-800">
                        Citizen has signed the 150-Year Proanship Boarding Contract
                      </span>
                    </label>

                    <div>
                      <label
                        htmlFor="admin-advisor-notes"
                        className="block text-xs font-semibold text-stone-700 mb-1"
                      >
                        Advisor &amp; Steward Notes (Shown on Citizen Portal)
                      </label>
                      <textarea
                        id="admin-advisor-notes"
                        rows={3}
                        maxLength={500}
                        value={draft.advisorNotes}
                        onChange={(e) =>
                          setDraft({ ...draft, advisorNotes: e.target.value })
                        }
                        placeholder="Add academic feedback, commendations, or boarding reminders..."
                        className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    </div>
                  </div>

                  {citizenSavedBanner && (
                    <p className="text-xs font-semibold text-[#14532D] bg-[#F0FDF4] border border-[#14532D]/25 rounded-md px-3.5 py-2.5">
                      {citizenSavedBanner}
                    </p>
                  )}

                  <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="submit"
                      disabled={savingCitizen}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {savingCitizen
                          ? 'Saving Record...'
                          : 'Save Citizen Record'}
                      </span>
                    </button>

                    {confirmDeleteUid === selectedCitizen.uid ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleDeleteCitizen(selectedCitizen.uid)
                          }
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUid(null)}
                          className="px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUid(selectedCitizen.uid)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove Record</span>
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Cabin Cards & Boarding Roster */}
      {activeTab === 'cards' && (
        <section className="no-print max-w-[1340px] mx-auto px-4 sm:px-6 pt-10">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
              Private Boarding Studio · Owner Only
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-stone-900 text-balance">
              Create Cabin Cards &amp; Boarding Roster
            </h1>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Write a passenger’s Name, Cabin ID, Grade, and Credit Score below
              to save them to your cloud roster, sync with the 1-page Word
              contract, or download their PNG Cabin Card.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Writable Citizen Cabin Card */}
            <div className="lg:col-span-6">
              <form
                onSubmit={handleAddCardToManifest}
                className="bg-white border-2 border-[#7F1D1D] rounded-lg overflow-hidden shadow-xs"
              >
                <div className="bg-[#FAF6F0] border-b border-[#7F1D1D]/40 px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-full overflow-hidden shrink-0 bg-white border border-[#7F1D1D]/40 flex items-center justify-center">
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
                          alt="Proanship round emblem"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain rounded-full"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        {metadata.shipName} · {metadata.voyageYears}-Year Voyage ·{' '}
                        {metadata.motto}
                      </p>
                      <h2 className="font-display text-2xl font-bold text-stone-900">
                        Citizen Boarding &amp; Cabin Card
                      </h2>
                    </div>
                  </div>

                  {hasCardFields && (
                    <button
                      type="button"
                      onClick={() =>
                        handleChangeMetadata({ citizenName: '', cabinId: '' })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer shrink-0"
                    >
                      <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                <div className="p-6 space-y-5">
                  <div>
                    <label
                      htmlFor="vault-citizen-name"
                      className="block text-[11px] font-semibold uppercase tracking-wider text-[#7F1D1D] mb-1.5"
                    >
                      Passenger Full Name
                    </label>
                    <input
                      id="vault-citizen-name"
                      type="text"
                      value={metadata.citizenName}
                      onChange={(e) =>
                        handleChangeMetadata({ citizenName: e.target.value })
                      }
                      placeholder="Write passenger name here..."
                      className="w-full px-3.5 py-2.5 font-display text-2xl font-semibold bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="vault-cabin-id"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#7F1D1D] mb-1.5"
                      >
                        Cabin / Deck ID
                      </label>
                      <input
                        id="vault-cabin-id"
                        type="text"
                        value={metadata.cabinId}
                        onChange={(e) =>
                          handleChangeMetadata({ cabinId: e.target.value })
                        }
                        placeholder="e.g., Deck 4 · Cabin B-14"
                        className="w-full px-3.5 py-2.5 font-mono text-base font-medium bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="vault-citizen-role"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                      >
                        Role Aboard Ship
                      </label>
                      <input
                        id="vault-citizen-role"
                        type="text"
                        value={metadata.citizenRole}
                        onChange={(e) =>
                          handleChangeMetadata({ citizenRole: e.target.value })
                        }
                        placeholder="Student & Citizen"
                        className="w-full px-3.5 py-2.5 text-base font-medium bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="roster-grade-select"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                      >
                        Initial Grade Letter
                      </label>
                      <select
                        id="roster-grade-select"
                        value={rosterGrade}
                        onChange={(e) =>
                          setRosterGrade(e.target.value as GradeLetter)
                        }
                        className="w-full px-3 py-2 font-mono text-sm bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                      >
                        {GRADE_LETTERS.map((g) => (
                          <option key={g} value={g}>
                            Grade {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="roster-credit-score"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                      >
                        Credit Score (300–850)
                      </label>
                      <input
                        id="roster-credit-score"
                        type="number"
                        min={300}
                        max={850}
                        value={rosterCreditScore}
                        onChange={(e) =>
                          setRosterCreditScore(Number(e.target.value))
                        }
                        className="w-full px-3 py-2 font-mono text-sm bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="roster-notes-input"
                      className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                    >
                      Optional Boarding Notes
                    </label>
                    <input
                      id="roster-notes-input"
                      type="text"
                      maxLength={300}
                      value={rosterNotes}
                      onChange={(e) => setRosterNotes(e.target.value)}
                      placeholder="Optional note for roster..."
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                    />
                  </div>

                  <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={metadata.keepSignatureBlankInWord}
                      onChange={(e) =>
                        handleChangeMetadata({
                          keepSignatureBlankInWord: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-stone-300 accent-[#7F1D1D]"
                    />
                    <span className="text-xs text-stone-600">
                      Keep Word contract signature lines blank when downloading
                    </span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={!hasCardFields || addingManifest}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-45 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {addedOk ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Added to Roster</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {addingManifest
                              ? 'Adding...'
                              : 'Add to Boarding Roster'}
                          </span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadCurrentCard}
                      disabled={isSavingPng}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#7F1D1D] bg-[#FAF6F0] hover:bg-[#F1E9DC] border border-[#7F1D1D]/35 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {isSavingPng ? 'Rendering Card...' : 'Download Card (.png)'}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Right: Private Boarding Roster */}
            <div className="lg:col-span-6 bg-white border border-stone-300/90 rounded-lg p-6 sm:p-7">
              <div className="flex items-baseline justify-between border-b border-stone-200 pb-3.5">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">
                    Private Boarding Roster
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                    {roster.length}{' '}
                    {roster.length === 1 ? 'citizen' : 'citizens'} saved in cloud
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('contract')}
                  className="text-xs font-semibold text-[#7F1D1D] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  Open Word Contract
                </button>
              </div>

              {loadingAdminData ? (
                <p className="py-10 text-sm text-stone-500 text-center">
                  Loading passenger roster...
                </p>
              ) : roster.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="font-display text-xl text-stone-800">
                    No cabin cards saved yet
                  </p>
                  <p className="text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                    Type a passenger’s Name and Cabin ID on your Cabin Card and
                    click <strong>Add to Boarding Roster</strong> to save them
                    to Firestore and generate personalized Word contracts.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-stone-200 mt-2">
                  {roster.map((person) => (
                    <li
                      key={person.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-xl font-semibold text-stone-900 truncate">
                          {person.name}
                        </p>
                        <p className="text-xs text-stone-600 flex flex-wrap items-center gap-2 mt-0.5 tabular-nums">
                          <span className="font-mono font-medium text-[#7F1D1D]">
                            {person.cabinId}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{person.role}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">
                            Grade {person.gradeLetter} · {person.creditScore} CS
                          </span>
                        </p>
                        {person.notes && (
                          <p className="mt-1 text-xs text-stone-500">
                            {person.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleChangeMetadata({
                              citizenName: person.name,
                              cabinId: person.cabinId,
                              citizenRole: person.role,
                              keepSignatureBlankInWord: false,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Select</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleDownloadTargetWord(
                              person.name,
                              person.cabinId,
                              person.role,
                              person.id
                            )
                          }
                          disabled={downloadingId === person.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#7F1D1D] bg-[#FAF6F0] hover:bg-[#F1E9DC] border border-[#7F1D1D]/25 rounded transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {downloadingId === person.id ? 'Saving...' : 'Word'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleDownloadTargetCard(
                              person.name,
                              person.cabinId,
                              person.role
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Card</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleRemoveRosterEntry(person.id)}
                          aria-label={`Remove ${person.name}`}
                          className="inline-flex items-center justify-center p-1.5 text-stone-400 hover:text-red-700 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: Full Contract Workbench */}
      {activeTab === 'contract' && (
        <ContractWorkbench
          metadata={metadata}
          rules={rules}
          roundLogoUrl={roundLogoUrl}
          isExporting={isExporting}
          exportSuccess={exportSuccess}
          exportError={exportError}
          onChangeMetadata={handleChangeMetadata}
          onUpdateRule={handleUpdateRule}
          onResetAll={handleResetAll}
          onDownloadWord={handleDownloadWord}
        />
      )}
    </div>
  );
};
