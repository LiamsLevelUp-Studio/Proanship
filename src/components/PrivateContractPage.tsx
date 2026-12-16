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
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MailCheck,
  Plus,
  Printer,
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
import {
  getKeycardLevel,
  KEYCARD_IDS,
  KEYCARD_LEVELS,
  type KeycardId,
  sanitizeKeycards,
} from '../data/keycards';
import { auth, googleProvider } from '../firebase';
import { formatFirebaseAuthError } from '../utils/authHelpers';
import {
  AdminCitizenPatch,
  adminDeleteCitizenAccount,
  AdminInvite,
  AdminRoleGrant,
  adminUpdateCitizenAccount,
  adminUpdateCitizenKeycards,
  ATL_RATINGS,
  AtlRating,
  BOARDING_STATUSES,
  BoardingStatus,
  CitizenAccount,
  createAdminInvite,
  createRosterEntry,
  deleteAdminInvite,
  deleteRosterEntry,
  EmploymentStatus,
  fetchAllCitizenAccounts,
  fetchCharterState,
  fetchRosterEntries,
  FLIGHT_PATH_STATUSES,
  FlightPathStatus,
  formatGradeDisplay,
  getCreditTier,
  getGradeBandDescription,
  getKeyStageLabel,
  getRecommendedStipend,
  GRADE_BANDS,
  GradeBand,
  GradeModifier,
  grantAdminRole,
  normalizeAdminEmail,
  parseGradeDisplay,
  revokeAdminRole,
  RosterEntry,
  saveCharterState,
  subscribeToAdminInvites,
  subscribeToAdminRoles,
  subscribeToCitizenAccounts,
  subscribeToRosterEntries,
  VALIDATION_STATUSES,
  ValidationStatus,
  YEAR_GROUPS,
  YearGroup,
} from '../utils/citizenRecords';
import {
  generateBlankCitizenshipSheetPng,
  generateBoardingCardPng,
} from '../utils/exportCardPng';
import { generateContractDocx } from '../utils/exportDocx';
import {
  generateKeycardDataUrl,
  generateKeycardPng,
  generateKeycardSheetPng,
  type KeycardRenderInput,
  sanitizeFilenameSegment,
  triggerBlobDownload,
} from '../utils/exportKeycardPng';
import { AdminsManager } from './AdminsManager';
import { ContractWorkbench } from './ContractWorkbench';
import {
  KeycardPrintSheet,
  type PrintableKeycardItem,
} from './KeycardPrintSheet';
import { KeycardsStudio } from './KeycardsStudio';

type PrivateTab = 'accounts' | 'keycards' | 'cards' | 'contract' | 'admins';
type CitizenFilter = 'All' | 'Needs Action' | YearGroup;

interface PrivateContractPageProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  roundLogoUrl: string | null;
  onRefreshAuth: () => Promise<void>;
  onOpenCitizenPortal: () => void;
  onBackPublic: () => void;
}

export const PrivateContractPage: React.FC<PrivateContractPageProps> = ({
  user,
  authReady,
  isAdmin,
  isPrimaryAdmin,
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
  const [citizenFilter, setCitizenFilter] = useState<CitizenFilter>('All');
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // Citizen editor state
  const [draft, setDraft] = useState<AdminCitizenPatch | null>(null);
  const [draftDirty, setDraftDirty] = useState(false);
  const [savingCitizen, setSavingCitizen] = useState(false);
  const [citizenSavedBanner, setCitizenSavedBanner] = useState<string | null>(
    null
  );
  const [citizenSaveError, setCitizenSaveError] = useState<string | null>(null);
  const [adminLoadError, setAdminLoadError] = useState<string | null>(null);
  const [refreshingList, setRefreshingList] = useState(false);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  // Roster & Cabin Card state
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [rosterYearGroup, setRosterYearGroup] = useState<YearGroup>('Year 9');
  const [rosterGradeBand, setRosterGradeBand] = useState<GradeBand>('7');
  const [rosterGradeMod, setRosterGradeMod] = useState<GradeModifier>('');
  const [rosterCreditScore, setRosterCreditScore] = useState<number>(740);
  const [rosterNotes, setRosterNotes] = useState<string>('');
  const [addingManifest, setAddingManifest] = useState(false);
  const [addedOk, setAddedOk] = useState(false);
  const [isSavingPng, setIsSavingPng] = useState(false);
  const [isSavingBlankCard, setIsSavingBlankCard] = useState(false);
  const [isSavingBlankSheet, setIsSavingBlankSheet] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Contract Workbench state
  const [metadata, setMetadata] = useState<ContractMetadata>(DEFAULT_METADATA);
  const [rules, setRules] = useState<ContractRule[]>(DEFAULT_RULES);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  // Keycards Studio & CR80 print job state
  const [updatingKeycardKey, setUpdatingKeycardKey] = useState<string | null>(
    null
  );
  const [keycardStudioError, setKeycardStudioError] = useState<string | null>(
    null
  );
  const [keycardStudioSuccess, setKeycardStudioSuccess] = useState<
    string | null
  >(null);
  const [printingKeycards, setPrintingKeycards] = useState(false);
  const [downloadingDraftKeycards, setDownloadingDraftKeycards] =
    useState(false);
  const [printJob, setPrintJob] = useState<{
    title: string;
    items: PrintableKeycardItem[];
  } | null>(null);

  // Co-administrator management state (primary owner only)
  const [adminRoles, setAdminRoles] = useState<AdminRoleGrant[]>([]);
  const [adminInvites, setAdminInvites] = useState<AdminInvite[]>([]);
  const [adminActionBusyKey, setAdminActionBusyKey] = useState<string | null>(
    null
  );
  const [adminActionError, setAdminActionError] = useState<string | null>(null);
  const [adminActionSuccess, setAdminActionSuccess] = useState<string | null>(
    null
  );

  const selectedUidRef = React.useRef<string | null>(null);
  selectedUidRef.current = selectedUid;
  const draftDirtyRef = React.useRef<boolean>(false);
  draftDirtyRef.current = draftDirty;

  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintJob(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  useEffect(() => {
    if (activeTab === 'contract') {
      setPrintJob(null);
    }
    if (!isPrimaryAdmin && activeTab === 'admins') {
      setActiveTab('accounts');
    }
  }, [activeTab, isPrimaryAdmin]);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    let active = true;
    setLoadingAdminData(true);
    setAdminLoadError(null);

    const unsubCitizens = subscribeToCitizenAccounts(
      (citizenList) => {
        if (!active) return;
        setCitizens(citizenList);
        setLoadingAdminData(false);

        const curSelected = selectedUidRef.current;
        if (citizenList.length === 0) {
          setSelectedUid(null);
          setDraft(null);
          setDraftDirty(false);
          return;
        }
        const match = curSelected
          ? citizenList.find((c) => c.uid === curSelected)
          : undefined;
        if (!match) {
          const first = citizenList[0];
          setSelectedUid(first.uid);
          setDraft(accountToPatch(first));
          setDraftDirty(false);
        } else if (!draftDirtyRef.current) {
          setDraft(accountToPatch(match));
        }
      },
      () => {
        if (!active) return;
        setAdminLoadError(
          'Could not sync live citizen accounts. Click Refresh to try again.'
        );
        setLoadingAdminData(false);
      }
    );

    const unsubRoster = subscribeToRosterEntries(
      (rosterList) => {
        if (!active) return;
        setRoster(rosterList);
      },
      () => {
        if (!active) return;
      }
    );

    fetchCharterState()
      .then((charterState) => {
        if (!active) return;
        setMetadata(charterState.metadata);
        setRules(charterState.rules);
      })
      .catch(() => {
        // Keep defaults if offline
      });

    return () => {
      active = false;
      unsubCitizens();
      unsubRoster();
    };
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    if (!authReady || !user || !isAdmin || !isPrimaryAdmin) {
      setAdminRoles([]);
      setAdminInvites([]);
      return;
    }
    let active = true;
    const unsubRoles = subscribeToAdminRoles(
      (roles) => {
        if (active) setAdminRoles(roles);
      },
      () => {
        if (active) {
          setAdminActionError('Could not load additional administrators.');
        }
      }
    );
    const unsubInvites = subscribeToAdminInvites(
      (invites) => {
        if (active) setAdminInvites(invites);
      },
      () => {
        if (active) {
          setAdminActionError('Could not load pending administrator invites.');
        }
      }
    );
    return () => {
      active = false;
      unsubRoles();
      unsubInvites();
    };
  }, [authReady, user, isAdmin, isPrimaryAdmin]);

  const coAdminCount = useMemo(() => {
    const ownerEmail = (user?.email ?? '').trim().toLowerCase();
    const emails = new Set<string>();
    for (const r of adminRoles) {
      const e = r.email.trim().toLowerCase();
      if (e && e !== ownerEmail) emails.add(e);
    }
    for (const inv of adminInvites) {
      const e = inv.email.trim().toLowerCase();
      if (e && e !== ownerEmail) emails.add(e);
    }
    return emails.size;
  }, [adminRoles, adminInvites, user?.email]);

  const coAdminEmailSet = useMemo(() => {
    const set = new Set<string>();
    for (const r of adminRoles) set.add(r.email.trim().toLowerCase());
    for (const inv of adminInvites) set.add(inv.email.trim().toLowerCase());
    return set;
  }, [adminRoles, adminInvites]);

  const coAdminUidSet = useMemo(
    () => new Set(adminRoles.map((r) => r.uid)),
    [adminRoles]
  );

  const flashAdminSuccess = (msg: string) => {
    setAdminActionSuccess(msg);
    window.setTimeout(() => {
      setAdminActionSuccess((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleAddAdminByEmail = async (rawEmail: string) => {
    if (!user || !isPrimaryAdmin) return;
    const cleanEmail = normalizeAdminEmail(rawEmail);
    if (!cleanEmail) {
      throw new Error(
        'Please enter a valid email address (for example, example@example.com).'
      );
    }
    setAdminActionBusyKey('add-email');
    setAdminActionError(null);
    setAdminActionSuccess(null);
    try {
      const matchedCitizen = citizens.find(
        (c) => c.email.trim().toLowerCase() === cleanEmail
      );
      if (matchedCitizen) {
        await grantAdminRole(matchedCitizen.uid, cleanEmail, user.uid);
        flashAdminSuccess(
          `Added ${matchedCitizen.displayName} (${cleanEmail}) as an administrator.`
        );
      } else {
        await createAdminInvite(cleanEmail, user.uid);
        flashAdminSuccess(
          `Pre-approved ${cleanEmail}. They will get Private Access as soon as they sign in with that verified email.`
        );
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('permission')
          ? 'Could not add administrator (only the primary owner can manage admins, or this email is already added).'
          : 'Could not add administrator. Please try again.';
      setAdminActionError(message);
      throw new Error(message);
    } finally {
      setAdminActionBusyKey(null);
    }
  };

  const handlePromoteCitizenToAdmin = async (citizen: CitizenAccount) => {
    if (!user || !isPrimaryAdmin) return;
    setAdminActionBusyKey(`promote:${citizen.uid}`);
    setAdminActionError(null);
    setAdminActionSuccess(null);
    try {
      await grantAdminRole(citizen.uid, citizen.email, user.uid);
      flashAdminSuccess(
        `Added ${citizen.displayName} (${citizen.email}) as an administrator.`
      );
    } catch {
      setAdminActionError(
        `Could not add ${citizen.displayName} as an administrator. Please try again.`
      );
    } finally {
      setAdminActionBusyKey(null);
    }
  };

  const handleRemoveAdmin = async (target: {
    email: string;
    uid?: string;
    inviteId?: string;
  }) => {
    if (!user || !isPrimaryAdmin) return;
    const cleanEmail = target.email.trim().toLowerCase();
    setAdminActionBusyKey(`remove:${cleanEmail}`);
    setAdminActionError(null);
    setAdminActionSuccess(null);
    try {
      const tasks: Promise<void>[] = [];
      const uidsToRemove = new Set<string>();
      if (target.uid) uidsToRemove.add(target.uid);
      for (const r of adminRoles) {
        if (r.email.trim().toLowerCase() === cleanEmail) {
          uidsToRemove.add(r.uid);
        }
      }
      for (const uid of uidsToRemove) {
        tasks.push(revokeAdminRole(uid));
      }

      const inviteIdsToRemove = new Set<string>();
      if (target.inviteId) inviteIdsToRemove.add(target.inviteId);
      for (const inv of adminInvites) {
        if (inv.email.trim().toLowerCase() === cleanEmail) {
          inviteIdsToRemove.add(inv.id);
        }
      }
      for (const id of inviteIdsToRemove) {
        tasks.push(deleteAdminInvite(id));
      }

      await Promise.all(tasks);
      flashAdminSuccess(`Removed administrator access for ${cleanEmail}.`);
    } catch {
      setAdminActionError(
        `Could not remove administrator access for ${cleanEmail}. Please try again.`
      );
    } finally {
      setAdminActionBusyKey(null);
    }
  };

  function accountToPatch(c: CitizenAccount): AdminCitizenPatch {
    return {
      displayName: c.displayName,
      yearGroup: c.yearGroup,
      tutorGroup: c.tutorGroup,
      enrollmentLocked: c.enrollmentLocked,
      validationStatus: c.validationStatus,
      changeRequestStatus: c.changeRequestStatus,
      requestedYearGroup: c.requestedYearGroup,
      requestedReason: c.requestedReason,
      cabinId: c.cabinId,
      deck: c.deck,
      role: c.role,
      shipDuty: c.shipDuty,
      boardingStatus: c.boardingStatus,
      contractSigned: c.contractSigned,
      gradeBand: c.gradeBand,
      gradeDisplay: c.gradeDisplay,
      targetGrade: c.targetGrade,
      flightPathStatus: c.flightPathStatus,
      atlRating: c.atlRating,
      employmentStatus: c.employmentStatus,
      stipendCredits: c.stipendCredits,
      creditScore: c.creditScore,
      creditBalance: c.creditBalance,
      meritPoints: c.meritPoints,
      attendancePct: c.attendancePct,
      infractionsCount: c.infractionsCount,
      advisorNotes: c.advisorNotes,
      keycards: sanitizeKeycards(c.keycards),
    };
  }

  const updateDraft = (next: AdminCitizenPatch) => {
    setDraft(next);
    setDraftDirty(true);
  };

  const handleSelectCitizen = (c: CitizenAccount) => {
    setSelectedUid(c.uid);
    setDraft(accountToPatch(c));
    setDraftDirty(false);
    setConfirmDeleteUid(null);
    setCitizenSavedBanner(null);
    setCitizenSaveError(null);
  };

  const handleManualRefresh = async () => {
    if (!user || !isAdmin) return;
    setRefreshingList(true);
    setAdminLoadError(null);
    try {
      const [citizenList, rosterList] = await Promise.all([
        fetchAllCitizenAccounts(),
        fetchRosterEntries(),
      ]);
      setCitizens(citizenList);
      setRoster(rosterList);
      const match = selectedUid
        ? citizenList.find((c) => c.uid === selectedUid)
        : citizenList[0];
      if (match) {
        setSelectedUid(match.uid);
        setDraft(accountToPatch(match));
        setDraftDirty(false);
      }
      setSaveBanner('Synced with Firestore just now');
      setTimeout(() => setSaveBanner(null), 3000);
    } catch {
      setAdminLoadError(
        'Could not refresh records. Make sure you are signed in with a verified administrator account.'
      );
    } finally {
      setRefreshingList(false);
    }
  };

  const filteredCitizens = useMemo(() => {
    const q = citizenSearch.trim().toLowerCase();
    return citizens.filter((c) => {
      if (citizenFilter === 'Needs Action') {
        if (
          c.validationStatus !== 'Pending Validation' &&
          c.changeRequestStatus !== 'Pending Review'
        ) {
          return false;
        }
      } else if (citizenFilter !== 'All' && c.yearGroup !== citizenFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.cabinId.toLowerCase().includes(q) ||
        c.tutorGroup.toLowerCase().includes(q) ||
        c.yearGroup.toLowerCase().includes(q)
      );
    });
  }, [citizens, citizenSearch, citizenFilter]);

  const selectedCitizen = useMemo(
    () => citizens.find((c) => c.uid === selectedUid) ?? null,
    [citizens, selectedUid]
  );

  const accountStats = useMemo(() => {
    const total = citizens.length;
    const needsAction = citizens.filter(
      (c) =>
        c.validationStatus === 'Pending Validation' ||
        c.changeRequestStatus === 'Pending Review'
    ).length;
    const avgCredit =
      total > 0
        ? Math.round(
            citizens.reduce((acc, c) => acc + c.creditScore, 0) / total
          )
        : 0;
    const topScholars = citizens.filter((c) =>
      ['9', '8', '7'].includes(c.gradeBand)
    ).length;
    return { total, needsAction, avgCredit, topScholars };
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
    setCitizenSaveError(null);
    try {
      await adminUpdateCitizenAccount(selectedCitizen.uid, draft);
      setCitizens((prev) =>
        prev.map((c) =>
          c.uid === selectedCitizen.uid ? { ...c, ...draft } : c
        )
      );
      setDraftDirty(false);
      setCitizenSavedBanner(`Saved ${draft.displayName}'s citizen record.`);
      setTimeout(() => setCitizenSavedBanner(null), 3500);
    } catch (err) {
      setCitizenSaveError(
        err instanceof Error && err.message.includes('permission')
          ? 'Save blocked by database permissions. Please ensure you are signed in with a verified administrator account.'
          : 'Could not save citizen record. Please verify fields and try again.'
      );
    } finally {
      setSavingCitizen(false);
    }
  };

  const handleQuickPatchSave = async (
    patchUpdate: Partial<AdminCitizenPatch>,
    bannerMsg: string
  ) => {
    if (!selectedCitizen || !draft) return;
    const nextDraft: AdminCitizenPatch = { ...draft, ...patchUpdate };
    setDraft(nextDraft);
    setSavingCitizen(true);
    setCitizenSavedBanner(null);
    setCitizenSaveError(null);
    try {
      await adminUpdateCitizenAccount(selectedCitizen.uid, nextDraft);
      setCitizens((prev) =>
        prev.map((c) =>
          c.uid === selectedCitizen.uid ? { ...c, ...nextDraft } : c
        )
      );
      setDraftDirty(false);
      setCitizenSavedBanner(bannerMsg);
      setTimeout(() => setCitizenSavedBanner(null), 3500);
    } catch {
      setCitizenSaveError(
        'Could not update validation status. Check your admin connection and try again.'
      );
    } finally {
      setSavingCitizen(false);
    }
  };

  const handleDeleteCitizen = async (uid: string) => {
    setCitizenSaveError(null);
    try {
      await adminDeleteCitizenAccount(uid);
      const remaining = citizens.filter((c) => c.uid !== uid);
      setCitizens(remaining);
      setConfirmDeleteUid(null);
      setDraftDirty(false);
      if (remaining.length > 0) {
        setSelectedUid(remaining[0].uid);
        setDraft(accountToPatch(remaining[0]));
      } else {
        setSelectedUid(null);
        setDraft(null);
      }
    } catch {
      setCitizenSaveError('Could not delete citizen record.');
    }
  };

  const handleToggleCitizenKeycard = async (
    citizen: CitizenAccount,
    levelId: KeycardId
  ) => {
    const key = `${citizen.uid}:${levelId}`;
    const level = getKeycardLevel(levelId);
    const hasCard = citizen.keycards.includes(levelId);
    const nextKeycards = hasCard
      ? citizen.keycards.filter((id) => id !== levelId)
      : sanitizeKeycards([...citizen.keycards, levelId]);

    setUpdatingKeycardKey(key);
    setKeycardStudioError(null);
    setKeycardStudioSuccess(null);
    try {
      await adminUpdateCitizenKeycards(citizen.uid, nextKeycards);
      setCitizens((prev) =>
        prev.map((c) =>
          c.uid === citizen.uid ? { ...c, keycards: nextKeycards } : c
        )
      );
      setDraft((prev) =>
        prev && selectedUidRef.current === citizen.uid
          ? { ...prev, keycards: nextKeycards }
          : prev
      );
      const msg = hasCard
        ? `Revoked ${level.code} (${level.zone}) from ${citizen.displayName}.`
        : `Handed out ${level.code} (${level.zone}) to ${citizen.displayName}.`;
      setKeycardStudioSuccess(msg);
      window.setTimeout(() => {
        setKeycardStudioSuccess((prev) => (prev === msg ? null : prev));
      }, 3500);
    } catch {
      setKeycardStudioError(
        `Could not update ${level.code} for ${citizen.displayName}. Make sure their record is saved and try again.`
      );
    } finally {
      setUpdatingKeycardKey(null);
    }
  };

  const handlePrintKeycards = async (
    inputs: KeycardRenderInput[],
    title: string
  ) => {
    if (inputs.length === 0) return;
    setPrintingKeycards(true);
    try {
      const items: PrintableKeycardItem[] = await Promise.all(
        inputs.map(async (input, idx) => {
          const level = getKeycardLevel(input.levelId);
          const dataUrl = await generateKeycardDataUrl(input);
          return {
            id: `${input.levelId}-${idx}`,
            dataUrl,
            label: `${level.code} ${level.zone} keycard`,
          };
        })
      );
      setPrintJob({ title, items });
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      await new Promise<void>((resolve) => window.setTimeout(resolve, 150));
      window.print();
    } catch (err) {
      setPrintJob(null);
      throw err;
    } finally {
      setPrintingKeycards(false);
    }
  };

  const buildDraftKeycardInputs = (
    citizen: CitizenAccount,
    currentDraft: AdminCitizenPatch
  ): KeycardRenderInput[] =>
    sanitizeKeycards(currentDraft.keycards).map((levelId) => ({
      levelId,
      holderName: currentDraft.displayName,
      holderMeta: `${currentDraft.cabinId} · ${currentDraft.yearGroup}`,
      holderSeed: `${citizen.uid}-${currentDraft.displayName}`,
      blank: false,
      shipName: metadata.shipName,
    }));

  const handleDownloadDraftKeycards = async (
    citizen: CitizenAccount,
    currentDraft: AdminCitizenPatch
  ) => {
    const inputs = buildDraftKeycardInputs(citizen, currentDraft);
    if (inputs.length === 0) return;
    setDownloadingDraftKeycards(true);
    setCitizenSaveError(null);
    try {
      const nameSlug = sanitizeFilenameSegment(currentDraft.displayName);
      if (inputs.length === 1) {
        const level = getKeycardLevel(inputs[0].levelId);
        const blob = await generateKeycardPng(inputs[0]);
        triggerBlobDownload(
          blob,
          `proanship-keycard-${sanitizeFilenameSegment(level.code)}-${nameSlug}.png`
        );
      } else {
        const blob = await generateKeycardSheetPng(
          inputs,
          `${metadata.shipName} · ${currentDraft.displayName}'s Keycards`
        );
        triggerBlobDownload(blob, `proanship-keycards-${nameSlug}.png`);
      }
    } catch {
      setCitizenSaveError('Could not download assigned keycards.');
    } finally {
      setDownloadingDraftKeycards(false);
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
        yearGroup: rosterYearGroup,
        gradeDisplay: formatGradeDisplay(rosterGradeBand, rosterGradeMod),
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

  const handleDownloadBlankCard = async () => {
    setIsSavingBlankCard(true);
    try {
      const blob = await generateBoardingCardPng(metadata, { blank: true });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'proanship_blank_citizenship_card.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsSavingBlankCard(false);
    }
  };

  const handleDownloadBlankSheet = async () => {
    setIsSavingBlankSheet(true);
    try {
      const blob = await generateBlankCitizenshipSheetPng(metadata);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'proanship_blank_citizenship_cards_4up.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsSavingBlankSheet(false);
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
            Sign in with a verified Ship Administrator account to manage citizen
            grades, credit scores, keycards, Cabin IDs, boarding status, and the
            1-page Word (.docx) contract.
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
                placeholder="example@example.com"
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

  // Gate 1b: Signed in, but email not yet verified
  if (!user.emailVerified) {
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
                Verify Your Email
              </h1>
            </div>
          </div>

          <p className="text-sm text-stone-700 leading-relaxed">
            For security, <strong>{user.email}</strong> must be verified before
            checking administrator access. Click the verification link sent to
            your inbox, or sign in directly with Google.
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
            is restricted to authorized Ship Administrators.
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
    <div className="pb-16 print:pb-0">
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
                {isPrimaryAdmin ? 'Primary Owner' : 'Co-Administrator'} ·{' '}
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
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
                aria-selected={activeTab === 'keycards'}
                onClick={() => setActiveTab('keycards')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'keycards'
                    ? 'bg-[#7F1D1D] text-white'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                Keycards
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'cards'}
                onClick={() => setActiveTab('cards')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'contract'
                    ? 'bg-[#7F1D1D] text-white'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                Word Contract (.docx)
              </button>
              {isPrimaryAdmin && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'admins'}
                  onClick={() => setActiveTab('admins')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'admins'
                      ? 'bg-[#7F1D1D] text-white'
                      : 'text-stone-700 hover:text-stone-950'
                  }`}
                >
                  Admins ({1 + coAdminCount})
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleManualRefresh()}
              disabled={refreshingList}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${refreshingList ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{refreshingList ? 'Refreshing...' : 'Refresh'}</span>
            </button>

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

      {adminLoadError && (
        <div className="no-print max-w-[1340px] mx-auto px-4 sm:px-6 pt-6">
          <p
            role="alert"
            className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3"
          >
            {adminLoadError}
          </p>
        </div>
      )}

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
                Pending Validation / Requests
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#7F1D1D] tabular-nums">
                {accountStats.needsAction}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Avg Credit Score
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                {accountStats.avgCredit || '—'}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Grades 7–9 Scholars
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                {accountStats.topScholars} / {accountStats.total}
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
                automatically so you can validate their Year Group, assign
                Thomas Adams 9–1 grades, credit score, credits, and Cabin ID.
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
                      placeholder="Search name, email, form, or Cabin ID..."
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {(['All', 'Needs Action', ...YEAR_GROUPS] as const).map(
                      (f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setCitizenFilter(f)}
                          className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                            citizenFilter === f
                              ? 'bg-[#7F1D1D] text-white'
                              : 'bg-white text-stone-700 border border-stone-300 hover:border-[#7F1D1D]/50'
                          }`}
                        >
                          {f === 'Needs Action'
                            ? `Needs Action (${accountStats.needsAction})`
                            : f}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <ul className="divide-y divide-stone-200 max-h-[720px] overflow-y-auto">
                  {filteredCitizens.map((c) => {
                    const isSelected = c.uid === selectedUid;
                    const needsAttention =
                      c.validationStatus === 'Pending Validation' ||
                      c.changeRequestStatus === 'Pending Review';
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
                              Grade {c.gradeDisplay} · {c.creditScore} CS
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-stone-600 truncate">
                            {c.yearGroup} (Form {c.tutorGroup}) ·{' '}
                            <span
                              className={
                                needsAttention
                                  ? 'font-semibold text-[#7F1D1D]'
                                  : ''
                              }
                            >
                              {c.changeRequestStatus === 'Pending Review'
                                ? 'Change Requested'
                                : c.validationStatus}
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-stone-500 tabular-nums truncate">
                            <span>{c.email}</span>
                            <span aria-hidden="true"> · </span>
                            <span>Cabin: {c.cabinId}</span>
                            {c.keycards.length > 0 && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="font-mono text-stone-700 font-medium">
                                  {c.keycards.includes('LVL_ADMIN')
                                    ? c.keycards.length === 1
                                      ? 'LVL ADMIN'
                                      : `${c.keycards.length} keycards · LVL ADMIN`
                                    : `${c.keycards.length} ${
                                        c.keycards.length === 1
                                          ? 'keycard'
                                          : 'keycards'
                                      }`}
                                </span>
                              </>
                            )}
                            {isPrimaryAdmin &&
                              c.uid !== user.uid &&
                              (coAdminUidSet.has(c.uid) ||
                                coAdminEmailSet.has(
                                  c.email.trim().toLowerCase()
                                )) && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-mono text-[#7F1D1D] font-semibold">
                                    Co-Admin
                                  </span>
                                </>
                              )}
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
                      <p className="mt-0.5 text-xs text-stone-600">
                        {draft.yearGroup} · {getKeyStageLabel(draft.yearGroup)} ·
                        Form {draft.tutorGroup} · {draft.validationStatus}
                      </p>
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

                  {/* Admin Validation & Citizen Change Request Bar */}
                  <div className="bg-[#FAF6F0] border border-stone-300/80 rounded-md p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                          Enrollment Validation &amp; Change Control
                        </p>
                        <p className="text-xs text-stone-700 mt-0.5">
                          Status: <strong>{draft.validationStatus}</strong> ·{' '}
                          {draft.enrollmentLocked
                            ? 'Locked (citizen must request changes)'
                            : 'Unlocked (citizen can self-edit setup)'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={savingCitizen}
                          onClick={() =>
                            void handleQuickPatchSave(
                              {
                                validationStatus: 'Validated',
                                enrollmentLocked: true,
                              },
                              `Validated ${draft.displayName} (${draft.yearGroup}).`
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#114224] rounded transition-colors cursor-pointer"
                        >
                          Validate Citizen
                        </button>
                        <button
                          type="button"
                          disabled={savingCitizen}
                          onClick={() =>
                            void handleQuickPatchSave(
                              {
                                enrollmentLocked: false,
                                validationStatus: 'Needs Revision',
                              },
                              `Unlocked setup for ${draft.displayName} to update details.`
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold text-stone-800 bg-white hover:bg-stone-100 border border-stone-300 rounded transition-colors cursor-pointer"
                        >
                          Unlock Setup
                        </button>
                      </div>
                    </div>

                    {draft.changeRequestStatus === 'Pending Review' && (
                      <div className="pt-3 border-t border-stone-300/70 space-y-2.5">
                        <p className="text-xs text-stone-900">
                          <strong>Pending Citizen Change Request:</strong> Wants{' '}
                          <strong className="text-[#7F1D1D]">
                            {draft.requestedYearGroup}
                          </strong>{' '}
                          — “{draft.requestedReason}”
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={savingCitizen}
                            onClick={() => {
                              const nextYr = YEAR_GROUPS.includes(
                                draft.requestedYearGroup as YearGroup
                              )
                                ? (draft.requestedYearGroup as YearGroup)
                                : draft.yearGroup;
                              void handleQuickPatchSave(
                                {
                                  yearGroup: nextYr,
                                  validationStatus: 'Validated',
                                  changeRequestStatus: 'Approved',
                                  enrollmentLocked: true,
                                },
                                `Approved change to ${nextYr} and validated ${draft.displayName}.`
                              );
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] rounded transition-colors cursor-pointer"
                          >
                            Approve {draft.requestedYearGroup} &amp; Validate
                          </button>
                          <button
                            type="button"
                            disabled={savingCitizen}
                            onClick={() =>
                              void handleQuickPatchSave(
                                {
                                  changeRequestStatus: 'Declined',
                                },
                                `Declined change request for ${draft.displayName}.`
                              )
                            }
                            className="px-3 py-1.5 text-xs font-medium text-stone-700 bg-white hover:bg-stone-100 border border-stone-300 rounded transition-colors cursor-pointer"
                          >
                            Decline Request
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Section 1: Year Group & Thomas Adams 9-1 Assessment */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        01. Year Group &amp; Thomas Adams 9–1 Grades (Rule 5)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            ...draft,
                            stipendCredits: getRecommendedStipend(
                              draft.gradeBand,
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
                        <label
                          htmlFor="admin-year-group"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          English Year Group
                        </label>
                        <select
                          id="admin-year-group"
                          value={draft.yearGroup}
                          onChange={(e) =>
                            updateDraft({
                              ...draft,
                              yearGroup: e.target.value as YearGroup,
                            })
                          }
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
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
                          htmlFor="admin-tutor-group"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Form / Tutor Group
                        </label>
                        <input
                          id="admin-tutor-group"
                          type="text"
                          maxLength={24}
                          value={draft.tutorGroup}
                          onChange={(e) =>
                            updateDraft({ ...draft, tutorGroup: e.target.value })
                          }
                          placeholder="e.g., 9T"
                          className="w-full px-3 py-2 font-mono text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-validation-status"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Validation Status
                        </label>
                        <select
                          id="admin-validation-status"
                          value={draft.validationStatus}
                          onChange={(e) =>
                            updateDraft({
                              ...draft,
                              validationStatus: e.target
                                .value as ValidationStatus,
                            })
                          }
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          {VALIDATION_STATUSES.map((vs) => (
                            <option key={vs} value={vs}>
                              {vs}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* GCSE 9-1 Grade Band + Sub-grade +/- */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                      <div className="md:col-span-7">
                        <p className="text-xs font-semibold text-stone-700 mb-1.5">
                          Working At Grade (9–1 Scale):{' '}
                          <span className="font-mono text-[#7F1D1D]">
                            {draft.gradeDisplay}
                          </span>
                        </p>
                        <div className="grid grid-cols-5 gap-1">
                          {GRADE_BANDS.map((band) => (
                            <button
                              key={band}
                              type="button"
                              onClick={() => {
                                const currentMod = parseGradeDisplay(
                                  draft.gradeDisplay
                                ).modifier;
                                const nextDisplay = formatGradeDisplay(
                                  band,
                                  band === 'U' ? '' : currentMod
                                );
                                updateDraft({
                                  ...draft,
                                  gradeBand: band,
                                  gradeDisplay: nextDisplay,
                                  stipendCredits: getRecommendedStipend(
                                    band,
                                    draft.employmentStatus
                                  ),
                                });
                              }}
                              className={`py-2 text-xs font-mono font-semibold rounded border transition-colors cursor-pointer ${
                                draft.gradeBand === band
                                  ? 'bg-[#7F1D1D] text-white border-[#7F1D1D]'
                                  : 'bg-stone-50 text-stone-800 border-stone-300 hover:border-[#7F1D1D]/50'
                              }`}
                            >
                              {band}
                            </button>
                          ))}
                        </div>
                        <p className="mt-1 text-[11px] text-stone-500">
                          {getGradeBandDescription(draft.gradeBand)}
                        </p>
                      </div>

                      <div className="md:col-span-5 space-y-3">
                        <div>
                          <p className="text-xs font-semibold text-stone-700 mb-1.5">
                            Sub-Grade Fine Tuning (+ / −)
                          </p>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { mod: '+', label: '+ High' },
                                { mod: '', label: 'Exact' },
                                { mod: '-', label: '− Low' },
                              ] as const
                            ).map(({ mod, label }) => {
                              const currentMod = parseGradeDisplay(
                                draft.gradeDisplay
                              ).modifier;
                              const disabled = draft.gradeBand === 'U';
                              return (
                                <button
                                  key={label}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() =>
                                    updateDraft({
                                      ...draft,
                                      gradeDisplay: formatGradeDisplay(
                                        draft.gradeBand,
                                        mod
                                      ),
                                    })
                                  }
                                  className={`py-2 text-xs font-mono font-semibold rounded border transition-colors cursor-pointer disabled:opacity-40 ${
                                    !disabled && currentMod === mod
                                      ? 'bg-stone-900 text-white border-stone-900'
                                      : 'bg-stone-50 text-stone-800 border-stone-300 hover:border-stone-500'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="admin-target-grade"
                            className="block text-xs font-semibold text-stone-700 mb-1"
                          >
                            Target Grade (e.g., 7, 8-, 6+)
                          </label>
                          <input
                            id="admin-target-grade"
                            type="text"
                            maxLength={8}
                            value={draft.targetGrade}
                            onChange={(e) =>
                              updateDraft({
                                ...draft,
                                targetGrade: e.target.value,
                              })
                            }
                            className="w-full px-3 py-1.5 font-mono text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label
                          htmlFor="admin-flight-path"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Flight Path Progress
                        </label>
                        <select
                          id="admin-flight-path"
                          value={draft.flightPathStatus}
                          onChange={(e) =>
                            updateDraft({
                              ...draft,
                              flightPathStatus: e.target
                                .value as FlightPathStatus,
                            })
                          }
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          {FLIGHT_PATH_STATUSES.map((fp) => (
                            <option key={fp} value={fp}>
                              {fp}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-atl-rating"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Attitude to Learning (AtL)
                        </label>
                        <select
                          id="admin-atl-rating"
                          value={draft.atlRating}
                          onChange={(e) =>
                            updateDraft({
                              ...draft,
                              atlRating: e.target.value as AtlRating,
                            })
                          }
                          className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          {ATL_RATINGS.map((atl) => (
                            <option key={atl} value={atl}>
                              {atl}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-employment-status"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Employment Track
                        </label>
                        <select
                          id="admin-employment-status"
                          value={draft.employmentStatus}
                          onChange={(e) => {
                            const status = e.target.value as EmploymentStatus;
                            updateDraft({
                              ...draft,
                              employmentStatus: status,
                              stipendCredits: getRecommendedStipend(
                                draft.gradeBand,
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
                            updateDraft({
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
                            updateDraft({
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
                              updateDraft({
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
                              updateDraft({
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
                            updateDraft({ ...draft, displayName: e.target.value })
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
                            updateDraft({ ...draft, cabinId: e.target.value })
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
                            updateDraft({ ...draft, deck: e.target.value })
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
                            updateDraft({ ...draft, role: e.target.value })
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
                            updateDraft({ ...draft, shipDuty: e.target.value })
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
                            updateDraft({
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
                            updateDraft({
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
                            updateDraft({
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
                            updateDraft({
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
                          updateDraft({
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
                          updateDraft({ ...draft, advisorNotes: e.target.value })
                        }
                        placeholder="Add academic feedback, commendations, or boarding reminders..."
                        className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    </div>
                  </div>

                  {/* Section 04: Assigned Security Keycards */}
                  <div className="space-y-4 pt-6 border-t border-stone-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <KeyRound
                          className="w-4 h-4 text-[#7F1D1D] shrink-0"
                          aria-hidden="true"
                        />
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                          04. Assigned Security Keycards
                        </h3>
                        <span className="font-mono text-xs text-stone-500 tabular-nums">
                          · {draft.keycards.length} / 10
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({ ...draft, keycards: [...KEYCARD_IDS] })
                          }
                          className="font-semibold text-stone-700 hover:text-[#7F1D1D] cursor-pointer whitespace-nowrap"
                        >
                          Grant All
                        </button>
                        <button
                          type="button"
                          onClick={() => updateDraft({ ...draft, keycards: [] })}
                          className="font-medium text-stone-500 hover:text-stone-900 cursor-pointer whitespace-nowrap"
                        >
                          Clear All
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {KEYCARD_LEVELS.map((level) => {
                        const active = draft.keycards.includes(level.id);
                        return (
                          <button
                            key={level.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              const next = active
                                ? draft.keycards.filter((id) => id !== level.id)
                                : sanitizeKeycards([...draft.keycards, level.id]);
                              updateDraft({ ...draft, keycards: next });
                            }}
                            className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FAF6F0] border-[#7F1D1D]'
                                : 'bg-white border-stone-200 hover:border-stone-400'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-[72px] px-1.5 py-1 rounded font-mono text-[10px] font-bold text-center whitespace-nowrap shrink-0 tabular-nums ${level.tw.selectorTile}`}
                              >
                                {level.code}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-stone-900 truncate">
                                  {level.zone}
                                </p>
                                <p className="text-[11px] text-stone-500 truncate">
                                  {level.id === 'LVL_ADMIN'
                                    ? 'All access · Everything'
                                    : level.scope}
                                </p>
                              </div>
                            </div>

                            <span
                              aria-hidden="true"
                              className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                                active
                                  ? 'bg-[#7F1D1D] border-[#7F1D1D] text-white'
                                  : 'bg-stone-50 border-stone-300 text-transparent'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <p className="text-xs text-stone-500 leading-relaxed">
                      Click <strong>Save Citizen Record</strong> below to apply
                      keycard changes, or toggle instantly from the{' '}
                      <button
                        type="button"
                        onClick={() => setActiveTab('keycards')}
                        className="font-semibold text-[#7F1D1D] hover:underline cursor-pointer"
                      >
                        Keycards
                      </button>{' '}
                      tab. Assigning <span className="font-mono">LVL ADMIN</span>{' '}
                      grants the in-world All Access keycard only and does not
                      unlock Private Access.
                    </p>

                    {draft.keycards.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            void handleDownloadDraftKeycards(
                              selectedCitizen,
                              draft
                            )
                          }
                          disabled={downloadingDraftKeycards || printingKeycards}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Download
                            className="w-3.5 h-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {downloadingDraftKeycards
                              ? 'Saving...'
                              : 'Download Assigned (.png)'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCitizenSaveError(null);
                            void handlePrintKeycards(
                              buildDraftKeycardInputs(selectedCitizen, draft),
                              `${metadata.shipName} · ${draft.displayName}'s Keycards`
                            ).catch(() => {
                              setCitizenSaveError(
                                'Could not prepare assigned keycards for printing.'
                              );
                            });
                          }}
                          disabled={printingKeycards || downloadingDraftKeycards}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#7F1D1D] bg-[#FAF6F0] hover:bg-[#F1E9DC] border border-[#7F1D1D]/30 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Printer
                            className="w-3.5 h-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {printingKeycards
                              ? 'Preparing...'
                              : `Print Assigned (${draft.keycards.length})`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {citizenSaveError && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5"
                    >
                      {citizenSaveError}
                    </p>
                  )}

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

      {/* TAB 2: Ship Security Keycards Studio */}
      {activeTab === 'keycards' && (
        <section className="no-print max-w-[1340px] mx-auto px-4 sm:px-6 pt-10">
          <KeycardsStudio
            citizens={citizens}
            roundLogoUrl={roundLogoUrl}
            shipName={metadata.shipName}
            onToggleCitizenKeycard={handleToggleCitizenKeycard}
            onPrintCards={handlePrintKeycards}
            printing={printingKeycards}
            updatingKey={updatingKeycardKey}
            errorMessage={keycardStudioError}
            successMessage={keycardStudioSuccess}
          />
        </section>
      )}

      {/* TAB 3: Cabin Cards & Boarding Roster */}
      {activeTab === 'cards' && (
        <section className="no-print max-w-[1340px] mx-auto px-4 sm:px-6 pt-10">
          <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
                Private Boarding Studio · Owner Only
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-stone-900 text-balance">
                Create Cabin Cards &amp; Boarding Roster
              </h1>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                Write a passenger’s Name, Cabin ID, Grade, and Credit Score
                below to save them to your cloud roster, sync with the 1-page
                Word contract, or download blank citizenship cards for hand
                printing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleDownloadBlankCard()}
                disabled={isSavingBlankCard}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#7F1D1D] bg-white hover:bg-[#FAF6F0] border border-[#7F1D1D]/40 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isSavingBlankCard
                    ? 'Rendering Blank...'
                    : 'Blank Citizenship Card (.png)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadBlankSheet()}
                disabled={isSavingBlankSheet}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isSavingBlankSheet
                    ? 'Rendering 4-Card Sheet...'
                    : '4-Card Blank Sheet (.png)'}
                </span>
              </button>
            </div>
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

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="roster-year-select"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                      >
                        Year Group
                      </label>
                      <select
                        id="roster-year-select"
                        value={rosterYearGroup}
                        onChange={(e) =>
                          setRosterYearGroup(e.target.value as YearGroup)
                        }
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                      >
                        {YEAR_GROUPS.map((yg) => (
                          <option key={yg} value={yg}>
                            {yg}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="roster-grade-select"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                      >
                        GCSE Grade (9–1)
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          id="roster-grade-select"
                          value={rosterGradeBand}
                          onChange={(e) =>
                            setRosterGradeBand(e.target.value as GradeBand)
                          }
                          className="flex-1 px-2.5 py-2 font-mono text-sm bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          {GRADE_BANDS.map((band) => (
                            <option key={band} value={band}>
                              Grade {band}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Sub-grade modifier"
                          value={rosterGradeMod}
                          disabled={rosterGradeBand === 'U'}
                          onChange={(e) =>
                            setRosterGradeMod(e.target.value as GradeModifier)
                          }
                          className="w-16 px-2 py-2 font-mono text-sm bg-[#FAF9F6] border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                        >
                          <option value="+">+</option>
                          <option value="">•</option>
                          <option value="-">−</option>
                        </select>
                      </div>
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
                          <span>{person.yearGroup}</span>
                          <span aria-hidden="true">·</span>
                          <span>{person.role}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">
                            Grade {person.gradeDisplay} · {person.creditScore}{' '}
                            CS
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

      {/* TAB 4: Full Contract Workbench */}
      {activeTab === 'contract' && (
        <div className={printJob ? 'no-print' : ''}>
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
      )}

      {/* TAB 5: Administrator Access Management (Primary Owner Only) */}
      {activeTab === 'admins' && isPrimaryAdmin && (
        <section className="no-print max-w-[1340px] mx-auto px-4 sm:px-6 pt-10">
          <AdminsManager
            currentUserEmail={user.email ?? ''}
            currentUserUid={user.uid}
            adminRoles={adminRoles}
            adminInvites={adminInvites}
            citizens={citizens}
            onAddAdminByEmail={handleAddAdminByEmail}
            onPromoteCitizen={handlePromoteCitizenToAdmin}
            onRemoveAdmin={handleRemoveAdmin}
            busyKey={adminActionBusyKey}
            errorMessage={adminActionError}
            successMessage={adminActionSuccess}
          />
        </section>
      )}

      <KeycardPrintSheet
        items={printJob?.items ?? []}
        title={printJob?.title}
      />
    </div>
  );
};
