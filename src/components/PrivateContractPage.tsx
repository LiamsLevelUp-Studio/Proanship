import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Eraser,
  FileText,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  ContractMetadata,
  ContractRule,
  DEFAULT_METADATA,
  DEFAULT_RULES,
} from '../data/contractData';
import { generateBoardingCardPng } from '../utils/exportCardPng';
import { generateContractDocx } from '../utils/exportDocx';
import { ContractWorkbench } from './ContractWorkbench';

export interface VaultPassenger {
  id: string;
  name: string;
  cabinId: string;
  role: string;
  savedAt: string;
}

interface AuthStatus {
  configuredByEnv: boolean;
  needsSetup: boolean;
}

interface PrivateContractPageProps {
  authToken: string | null;
  roundLogoUrl: string | null;
  onAuthenticated: (token: string) => void;
  onLock: () => void;
  onBackPublic: () => void;
}

export const PrivateContractPage: React.FC<PrivateContractPageProps> = ({
  authToken,
  roundLogoUrl,
  onAuthenticated,
  onLock,
  onBackPublic,
}) => {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [metadata, setMetadata] = useState<ContractMetadata>(DEFAULT_METADATA);
  const [rules, setRules] = useState<ContractRule[]>(DEFAULT_RULES);
  const [manifest, setManifest] = useState<VaultPassenger[]>([]);
  const [vaultLoading, setVaultLoading] = useState(false);

  const [isSavingPng, setIsSavingPng] = useState(false);
  const [addingManifest, setAddingManifest] = useState(false);
  const [addedOk, setAddedOk] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  // Check server auth configuration status when unauthenticated
  useEffect(() => {
    if (authToken) {
      setStatusLoading(false);
      return;
    }
    let active = true;
    setStatusLoading(true);
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: AuthStatus) => {
        if (active) {
          setAuthStatus(data);
          setStatusLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setAuthError('Unable to reach server authentication service.');
          setStatusLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [authToken]);

  // Load protected vault data when authenticated
  useEffect(() => {
    if (!authToken) return;
    let active = true;
    setVaultLoading(true);
    fetch('/api/vault', {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    })
      .then(async (res) => {
        if (res.status === 401) {
          onLock();
          throw new Error('Session expired');
        }
        return res.json();
      })
      .then(
        (data: {
          manifest?: VaultPassenger[];
          contractSettings?: Partial<ContractMetadata> | null;
          contractRules?: ContractRule[] | null;
        }) => {
          if (!active) return;
          if (Array.isArray(data.manifest)) {
            setManifest(data.manifest);
          }
          if (data.contractSettings) {
            setMetadata({ ...DEFAULT_METADATA, ...data.contractSettings });
          }
          if (
            Array.isArray(data.contractRules) &&
            data.contractRules.length > 0
          ) {
            setRules(data.contractRules);
          }
          setVaultLoading(false);
        }
      )
      .catch(() => {
        if (active) setVaultLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authToken, onLock]);

  const handleSetupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (password.length < 6) {
      setAuthError('Please choose a password of at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not set password.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token);
    } catch {
      setAuthError('Network error while setting password.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect password.');
        return;
      }
      setPassword('');
      onAuthenticated(data.token);
    } catch {
      setAuthError('Network error while verifying password.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const persistContractToServer = async (
    nextMeta: ContractMetadata,
    nextRules: ContractRule[]
  ) => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/vault/contract', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          contractSettings: nextMeta,
          contractRules: nextRules,
        }),
      });
      if (res.status === 401) {
        onLock();
      }
    } catch {
      // Ignore background save network glitches
    }
  };

  const handleChangeMetadata = (patch: Partial<ContractMetadata>) => {
    const next = { ...metadata, ...patch };
    setMetadata(next);
    void persistContractToServer(next, rules);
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
    void persistContractToServer(metadata, nextRules);
  };

  const handleResetAll = () => {
    setMetadata(DEFAULT_METADATA);
    setRules(DEFAULT_RULES);
    void persistContractToServer(DEFAULT_METADATA, DEFAULT_RULES);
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
    if (!authToken || !hasCardFields) return;
    setAddingManifest(true);
    try {
      const res = await fetch('/api/vault/manifest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: metadata.citizenName.trim(),
          cabinId: metadata.cabinId.trim(),
          role: metadata.citizenRole.trim() || 'Student & Citizen',
        }),
      });
      if (res.status === 401) {
        onLock();
        return;
      }
      const data = (await res.json()) as { entry?: VaultPassenger };
      if (data.entry) {
        setManifest((prev) => [data.entry!, ...prev]);
        setAddedOk(true);
        setTimeout(() => setAddedOk(false), 2500);
      }
    } finally {
      setAddingManifest(false);
    }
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

  const handleRemovePassenger = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/vault/manifest/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });
    if (res.status === 401) {
      onLock();
      return;
    }
    if (res.ok) {
      setManifest((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const handleDownloadPassengerWord = async (passenger: VaultPassenger) => {
    setDownloadingId(passenger.id);
    try {
      const targetMeta: ContractMetadata = {
        ...metadata,
        citizenName: passenger.name,
        cabinId: passenger.cabinId,
        citizenRole: passenger.role,
        keepSignatureBlankInWord: false,
      };
      const blob = await generateContractDocx(targetMeta, rules);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const slug = (passenger.name || passenger.cabinId || 'citizen')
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

  const handleDownloadPassengerCard = async (passenger: VaultPassenger) => {
    const blob = await generateBoardingCardPng({
      ...metadata,
      citizenName: passenger.name,
      cabinId: passenger.cabinId,
      citizenRole: passenger.role,
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = (passenger.name || passenger.cabinId || 'citizen')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    link.download = `proanship_card_${slug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Unauthenticated Gate (Setup or Password Prompt)
  if (!authToken) {
    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-stone-300 rounded-lg p-7 sm:p-9 shadow-sm">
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
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7F1D1D]">
                Protected Owner Page
              </p>
              <h1 className="font-display text-2xl font-bold text-stone-900">
                {authStatus?.needsSetup
                  ? 'Set Your Private Password'
                  : 'Private Contract & Cabin Cards'}
              </h1>
            </div>
          </div>

          {statusLoading ? (
            <p className="py-8 text-sm text-stone-600 text-center">
              Checking access status...
            </p>
          ) : authStatus?.needsSetup ? (
            <form onSubmit={handleSetupPassword} className="mt-5 space-y-4">
              <p className="text-sm text-stone-600 leading-relaxed">
                Create a private password so only you can create Citizen Cabin
                Cards, manage the Boarding Roster, and download the 1-page Word
                (.docx) contract.
              </p>

              <div>
                <label
                  htmlFor="setup-password"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  New Password (min 6 characters)
                </label>
                <input
                  id="setup-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter private password"
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-confirm"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  Confirm Password
                </label>
                <input
                  id="setup-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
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
                disabled={submittingAuth}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {submittingAuth ? 'Saving...' : 'Save Password & Unlock'}
                </span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <p className="text-sm text-stone-600 leading-relaxed">
                Enter your password to access your private Cabin Card maker,
                citizen roster, and Word (.docx) contract.
              </p>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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
                disabled={submittingAuth}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {submittingAuth ? 'Verifying...' : 'Unlock Private Page'}
                </span>
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-stone-200 flex items-center justify-between">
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

  // Unlocked Private Cabin Card + Manifest + Contract View
  return (
    <div className="pb-16">
      {/* Private Page Header Strip */}
      <div className="no-print bg-white border-b border-stone-300/80">
        <div className="max-w-[1340px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck
              className="w-5 h-5 text-[#7F1D1D] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-stone-900">
                Private Cabin Cards &amp; Word Contract Unlocked
              </p>
              <p className="text-xs text-stone-500">
                Only visible with your password ·{' '}
                {saveBanner || 'Changes save automatically'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackPublic}
              className="px-3.5 py-2 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              View Public Website
            </button>
            <button
              type="button"
              onClick={onLock}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Lock Page</span>
            </button>
          </div>
        </div>
      </div>

      {/* Private Cabin Card Maker & Boarding Roster */}
      <section className="no-print max-w-[1340px] mx-auto px-4 sm:px-6 pt-10">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
            Private Boarding Studio · Owner Only
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-stone-900 text-balance">
            Create Cabin Cards &amp; Boarding Roster
          </h1>
          <p className="mt-2 text-sm text-stone-600 leading-relaxed">
            Write a passenger’s Name and Cabin ID on the card below to sync
            with the 1-page Word contract, save them to your roster, or
            download their PNG Cabin Card.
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
                        src="/assets/aistudio/Proanship_logo_c2158fc1.png"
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
                          {addingManifest ? 'Adding...' : 'Add to Boarding Roster'}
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
                  {manifest.length}{' '}
                  {manifest.length === 1 ? 'citizen' : 'citizens'} saved
                </p>
              </div>
              <a
                href="#contract"
                className="text-xs font-semibold text-[#7F1D1D] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Jump to Contract
              </a>
            </div>

            {vaultLoading ? (
              <p className="py-10 text-sm text-stone-500 text-center">
                Loading passenger roster...
              </p>
            ) : manifest.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="font-display text-xl text-stone-800">
                  No cabin cards saved yet
                </p>
                <p className="text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                  Type a passenger’s Name and Cabin ID on your Cabin Card and
                  click <strong>Add to Boarding Roster</strong> to save them
                  here and generate personalized Word contracts.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-stone-200 mt-2">
                {manifest.map((person) => (
                  <li
                    key={person.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-xl font-semibold text-stone-900 truncate">
                        {person.name}
                      </p>
                      <p className="text-xs text-stone-600 flex items-center gap-2 mt-0.5">
                        <span className="font-mono font-medium text-[#7F1D1D] tabular-nums">
                          {person.cabinId}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{person.role}</span>
                      </p>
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
                        onClick={() => handleDownloadPassengerWord(person)}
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
                        onClick={() => handleDownloadPassengerCard(person)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Card</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemovePassenger(person.id)}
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

      {/* Full Contract Workbench */}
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
    </div>
  );
};
