import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ContractMetadata,
  ContractRule,
  DEFAULT_METADATA,
  DEFAULT_RULES,
} from '../data/contractData';
import { type KeycardId, sanitizeKeycards } from '../data/keycards';
import { db, handleFirestoreError, OperationType } from '../firebase';

const EMAIL_PATTERN = /^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/;

export type YearGroup =
  | 'Year 7'
  | 'Year 8'
  | 'Year 9'
  | 'Year 10'
  | 'Year 11'
  | 'Year 12'
  | 'Year 13';

export type GradeBand = '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2' | '1' | 'U';
export type GradeModifier = '+' | '' | '-';
export type FlightPathStatus =
  | 'Above Target'
  | 'On Track'
  | 'Near Target'
  | 'Below Target';
export type AtlRating =
  | '1 - Outstanding'
  | '2 - Good'
  | '3 - Requires Improvement'
  | '4 - Serious Concern';
export type EmploymentStatus = 'student' | 'employed';
export type BoardingStatus =
  | 'Pending Contract'
  | 'Boarded & Active'
  | 'Honor Standing'
  | 'Conduct Review';
export type ValidationStatus =
  | 'Draft'
  | 'Pending Validation'
  | 'Validated'
  | 'Needs Revision';
export type ChangeRequestStatus =
  | 'None'
  | 'Pending Review'
  | 'Approved'
  | 'Declined';

export const YEAR_GROUPS: YearGroup[] = [
  'Year 7',
  'Year 8',
  'Year 9',
  'Year 10',
  'Year 11',
  'Year 12',
  'Year 13',
];

export const GRADE_BANDS: GradeBand[] = [
  '9',
  '8',
  '7',
  '6',
  '5',
  '4',
  '3',
  '2',
  '1',
  'U',
];

export const FLIGHT_PATH_STATUSES: FlightPathStatus[] = [
  'Above Target',
  'On Track',
  'Near Target',
  'Below Target',
];

export const ATL_RATINGS: AtlRating[] = [
  '1 - Outstanding',
  '2 - Good',
  '3 - Requires Improvement',
  '4 - Serious Concern',
];

export const BOARDING_STATUSES: BoardingStatus[] = [
  'Pending Contract',
  'Boarded & Active',
  'Honor Standing',
  'Conduct Review',
];

export const VALIDATION_STATUSES: ValidationStatus[] = [
  'Draft',
  'Pending Validation',
  'Validated',
  'Needs Revision',
];

export function getKeyStageLabel(yearGroup: YearGroup): string {
  switch (yearGroup) {
    case 'Year 7':
    case 'Year 8':
    case 'Year 9':
      return 'Key Stage 3 (KS3)';
    case 'Year 10':
    case 'Year 11':
      return 'Key Stage 4 · GCSE';
    case 'Year 12':
    case 'Year 13':
      return 'Sixth Form (KS5)';
  }
}

export function formatGradeDisplay(
  band: GradeBand,
  modifier: GradeModifier
): string {
  if (band === 'U') return 'U';
  return `${band}${modifier}`;
}

export function parseGradeDisplay(display: string): {
  band: GradeBand;
  modifier: GradeModifier;
} {
  const clean = display.trim().toUpperCase();
  if (!clean || clean.startsWith('U')) {
    return { band: 'U', modifier: '' };
  }
  const first = clean[0] as GradeBand;
  const band = GRADE_BANDS.includes(first) ? first : '5';
  const rest = clean.slice(1);
  const modifier: GradeModifier = rest === '+' ? '+' : rest === '-' ? '-' : '';
  return { band, modifier };
}

export interface CitizenAccount {
  uid: string;
  email: string;
  displayName: string;
  bio: string;
  favoriteDeck: string;
  yearGroup: YearGroup;
  tutorGroup: string;
  enrollmentLocked: boolean;
  validationStatus: ValidationStatus;
  changeRequestStatus: ChangeRequestStatus;
  requestedYearGroup: string;
  requestedReason: string;
  cabinId: string;
  deck: string;
  role: string;
  shipDuty: string;
  boardingStatus: BoardingStatus;
  contractSigned: boolean;
  gradeBand: GradeBand;
  gradeDisplay: string;
  targetGrade: string;
  flightPathStatus: FlightPathStatus;
  atlRating: AtlRating;
  employmentStatus: EmploymentStatus;
  stipendCredits: number;
  creditScore: number;
  creditBalance: number;
  meritPoints: number;
  attendancePct: number;
  infractionsCount: number;
  advisorNotes: string;
  keycards: KeycardId[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RosterEntry {
  id: string;
  name: string;
  cabinId: string;
  role: string;
  yearGroup: YearGroup;
  gradeDisplay: string;
  creditScore: number;
  notes: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function getCreditTier(score: number): {
  label: string;
  description: string;
} {
  if (score >= 800) {
    return {
      label: 'Exceptional',
      description:
        'Highest trust rating with priority workshop and research privileges.',
    };
  }
  if (score >= 740) {
    return {
      label: 'Very Good',
      description:
        'Strong reliability across school, commons stewardship, and credits.',
    };
  }
  if (score >= 670) {
    return {
      label: 'Good',
      description:
        'Healthy citizen standing with full access to community resources.',
    };
  }
  if (score >= 580) {
    return {
      label: 'Fair',
      description:
        'Standard standing; advisor check-ins help grow shipboard trust.',
    };
  }
  return {
    label: 'Needs Support',
    description:
      'Paired with financial & restorative mentorship (basic needs always protected).',
  };
}

export function getRecommendedStipend(
  gradeBand: GradeBand,
  employmentStatus: EmploymentStatus
): number {
  if (employmentStatus === 'employed') return 2800;
  switch (gradeBand) {
    case '9':
    case '8':
      return 2400;
    case '7':
    case '6':
      return 1950;
    case '5':
    case '4':
      return 1550;
    case '3':
    case '2':
    case '1':
    case 'U':
      return 1250;
  }
}

export function getGradeBandDescription(band: GradeBand): string {
  switch (band) {
    case '9':
      return 'Grade 9 · Exceptional GCSE Mastery';
    case '8':
      return 'Grade 8 · Distinction Level';
    case '7':
      return 'Grade 7 · High Merit (Strong A Equiv.)';
    case '6':
      return 'Grade 6 · Upper Merit';
    case '5':
      return 'Grade 5 · Strong Pass';
    case '4':
      return 'Grade 4 · Standard Pass';
    case '3':
      return 'Grade 3 · Developing Foundation';
    case '2':
      return 'Grade 2 · Emerging Progress';
    case '1':
      return 'Grade 1 · Entry Level';
    case 'U':
      return 'Ungraded · Guided Support';
  }
}

export function clampStr(val: string, maxLen: number, fallback = ''): string {
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export function clampInt(val: number, minVal: number, maxVal: number): number {
  if (!Number.isFinite(val)) return minVal;
  return Math.min(maxVal, Math.max(minVal, Math.round(val)));
}

export function normalizeCitizenAccount(
  raw: Record<string, unknown>,
  fallbackUid = ''
): CitizenAccount {
  const yearGroup = YEAR_GROUPS.includes(raw.yearGroup as YearGroup)
    ? (raw.yearGroup as YearGroup)
    : 'Year 7';
  const gradeBand = GRADE_BANDS.includes(raw.gradeBand as GradeBand)
    ? (raw.gradeBand as GradeBand)
    : '5';
  return {
    uid: String(raw.uid ?? fallbackUid),
    email: String(raw.email ?? ''),
    displayName: String(raw.displayName ?? 'Proanship Citizen'),
    bio: String(raw.bio ?? ''),
    favoriteDeck: String(raw.favoriteDeck ?? ''),
    yearGroup,
    tutorGroup: String(raw.tutorGroup ?? 'Unassigned'),
    enrollmentLocked: Boolean(raw.enrollmentLocked),
    validationStatus: VALIDATION_STATUSES.includes(
      raw.validationStatus as ValidationStatus
    )
      ? (raw.validationStatus as ValidationStatus)
      : 'Draft',
    changeRequestStatus:
      raw.changeRequestStatus === 'Pending Review' ||
      raw.changeRequestStatus === 'Approved' ||
      raw.changeRequestStatus === 'Declined'
        ? raw.changeRequestStatus
        : 'None',
    requestedYearGroup: String(raw.requestedYearGroup ?? ''),
    requestedReason: String(raw.requestedReason ?? ''),
    cabinId: String(raw.cabinId ?? 'Unassigned'),
    deck: String(raw.deck ?? 'Unassigned'),
    role: String(raw.role ?? 'Student & Citizen'),
    shipDuty: String(raw.shipDuty ?? 'General Academy'),
    boardingStatus: BOARDING_STATUSES.includes(
      raw.boardingStatus as BoardingStatus
    )
      ? (raw.boardingStatus as BoardingStatus)
      : 'Pending Contract',
    contractSigned: Boolean(raw.contractSigned),
    gradeBand,
    gradeDisplay: String(raw.gradeDisplay ?? gradeBand),
    targetGrade: String(raw.targetGrade ?? '6'),
    flightPathStatus: FLIGHT_PATH_STATUSES.includes(
      raw.flightPathStatus as FlightPathStatus
    )
      ? (raw.flightPathStatus as FlightPathStatus)
      : 'On Track',
    atlRating: ATL_RATINGS.includes(raw.atlRating as AtlRating)
      ? (raw.atlRating as AtlRating)
      : '2 - Good',
    employmentStatus:
      raw.employmentStatus === 'employed' ? 'employed' : 'student',
    stipendCredits: Number.isFinite(Number(raw.stipendCredits))
      ? Number(raw.stipendCredits)
      : 1550,
    creditScore: Number.isFinite(Number(raw.creditScore))
      ? Number(raw.creditScore)
      : 680,
    creditBalance: Number.isFinite(Number(raw.creditBalance))
      ? Number(raw.creditBalance)
      : 1550,
    meritPoints: Number.isFinite(Number(raw.meritPoints))
      ? Number(raw.meritPoints)
      : 50,
    attendancePct: Number.isFinite(Number(raw.attendancePct))
      ? Number(raw.attendancePct)
      : 100,
    infractionsCount: Number.isFinite(Number(raw.infractionsCount))
      ? Number(raw.infractionsCount)
      : 0,
    advisorNotes: String(raw.advisorNotes ?? ''),
    keycards: sanitizeKeycards(raw.keycards),
    createdAt: (raw.createdAt as Timestamp | null) ?? null,
    updatedAt: (raw.updatedAt as Timestamp | null) ?? null,
  };
}

export interface AdminAccessStatus {
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
}

export interface AdminRoleGrant {
  uid: string;
  email: string;
  addedBy: string;
  createdAt?: Timestamp | null;
}

export interface AdminInvite {
  id: string;
  email: string;
  addedBy: string;
  createdAt?: Timestamp | null;
}

export function normalizeAdminEmail(raw: string): string | null {
  const clean = raw.trim().toLowerCase();
  if (
    clean.length < 5 ||
    clean.length > 160 ||
    clean.includes('..') ||
    !EMAIL_PATTERN.test(clean)
  ) {
    return null;
  }
  return clean;
}

/**
 * Verifies administrator status against Firestore security rules without
 * embedding any personal email address in the client bundle.
 */
export async function checkAdminAccess(
  user: User | null
): Promise<AdminAccessStatus> {
  if (!user || !user.emailVerified) {
    return { isAdmin: false, isPrimaryAdmin: false };
  }
  const emailLower = normalizeAdminEmail(user.email ?? '');
  const [isPrimary, hasAdminDoc, hasInviteDoc] = await Promise.all([
    getDoc(doc(db, 'adminStatus', 'primary'))
      .then(() => true)
      .catch(() => false),
    getDoc(doc(db, 'admins', user.uid))
      .then((snap) => snap.exists())
      .catch(() => false),
    emailLower
      ? getDoc(doc(db, 'adminInvites', emailLower))
          .then((snap) => snap.exists())
          .catch(() => false)
      : Promise.resolve(false),
  ]);
  return {
    isPrimaryAdmin: isPrimary,
    isAdmin: isPrimary || hasAdminDoc || hasInviteDoc,
  };
}

export async function ensureCitizenAccount(
  user: User
): Promise<CitizenAccount> {
  const path = `citizens/${user.uid}`;
  const docRef = doc(db, 'citizens', user.uid);
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      const raw = existingSnap.data() as Record<string, unknown>;
      const normalized = normalizeCitizenAccount(raw, user.uid);
      if (
        raw.yearGroup === undefined ||
        'gradeLetter' in raw ||
        'gradePercent' in raw
      ) {
        try {
          await updateDoc(docRef, {
            yearGroup: normalized.yearGroup,
            tutorGroup: normalized.tutorGroup,
            enrollmentLocked: normalized.enrollmentLocked,
            validationStatus: normalized.validationStatus,
            changeRequestStatus: normalized.changeRequestStatus,
            requestedYearGroup: normalized.requestedYearGroup,
            requestedReason: normalized.requestedReason,
            gradeBand: normalized.gradeBand,
            gradeDisplay: normalized.gradeDisplay,
            targetGrade: normalized.targetGrade,
            flightPathStatus: normalized.flightPathStatus,
            atlRating: normalized.atlRating,
            gradeLetter: deleteField(),
            gradePercent: deleteField(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // If migration is deferred until next edit, return normalized view cleanly
        }
      }
      return normalized;
    }

    const displayName = clampStr(
      user.displayName || user.email?.split('@')[0] || 'Proanship Citizen',
      80,
      'Proanship Citizen'
    );
    const email = clampStr(user.email || '', 160, 'citizen@proanship.local');

    const initialPayload = {
      uid: user.uid,
      email,
      displayName,
      bio: '',
      favoriteDeck: '',
      yearGroup: 'Year 7' as YearGroup,
      tutorGroup: 'Unassigned',
      enrollmentLocked: false,
      validationStatus: 'Draft' as ValidationStatus,
      changeRequestStatus: 'None' as ChangeRequestStatus,
      requestedYearGroup: '',
      requestedReason: '',
      cabinId: 'Unassigned',
      deck: 'Unassigned',
      role: 'Student & Citizen',
      shipDuty: 'General Academy',
      boardingStatus: 'Pending Contract' as BoardingStatus,
      contractSigned: false,
      gradeBand: '5' as GradeBand,
      gradeDisplay: '5',
      targetGrade: '6',
      flightPathStatus: 'On Track' as FlightPathStatus,
      atlRating: '2 - Good' as AtlRating,
      employmentStatus: 'student' as EmploymentStatus,
      stipendCredits: 1550,
      creditScore: 680,
      creditBalance: 1550,
      meritPoints: 50,
      attendancePct: 100,
      infractionsCount: 0,
      advisorNotes: '',
      keycards: [] as KeycardId[],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(docRef, initialPayload);
    const createdSnap = await getDoc(docRef);
    return createdSnap.exists()
      ? normalizeCitizenAccount(
          createdSnap.data() as Record<string, unknown>,
          user.uid
        )
      : normalizeCitizenAccount(initialPayload, user.uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitInitialCitizenSetup(
  uid: string,
  input: {
    displayName: string;
    yearGroup: YearGroup;
    tutorGroup: string;
    employmentStatus: EmploymentStatus;
    shipDuty: string;
    favoriteDeck: string;
    bio: string;
  }
): Promise<void> {
  const path = `citizens/${uid}`;
  try {
    await updateDoc(doc(db, 'citizens', uid), {
      displayName: clampStr(input.displayName, 80, 'Proanship Citizen'),
      yearGroup: YEAR_GROUPS.includes(input.yearGroup)
        ? input.yearGroup
        : 'Year 7',
      tutorGroup: clampStr(input.tutorGroup, 24, 'Unassigned'),
      employmentStatus:
        input.employmentStatus === 'employed' ? 'employed' : 'student',
      shipDuty: input.shipDuty.trim().slice(0, 80),
      favoriteDeck: input.favoriteDeck.trim().slice(0, 48),
      bio: input.bio.trim().slice(0, 240),
      enrollmentLocked: true,
      validationStatus: 'Pending Validation' as ValidationStatus,
      gradeLetter: deleteField(),
      gradePercent: deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function requestYearOrDetailChange(
  uid: string,
  input: { requestedYearGroup: YearGroup; requestedReason: string }
): Promise<void> {
  const path = `citizens/${uid}`;
  try {
    await updateDoc(doc(db, 'citizens', uid), {
      changeRequestStatus: 'Pending Review' as ChangeRequestStatus,
      requestedYearGroup: YEAR_GROUPS.includes(input.requestedYearGroup)
        ? input.requestedYearGroup
        : 'Year 7',
      requestedReason: clampStr(
        input.requestedReason,
        300,
        'Please update my Year Group.'
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCitizenSafePreferences(
  uid: string,
  patch: { bio: string; favoriteDeck: string }
): Promise<void> {
  const path = `citizens/${uid}`;
  try {
    await updateDoc(doc(db, 'citizens', uid), {
      bio: patch.bio.trim().slice(0, 240),
      favoriteDeck: patch.favoriteDeck.trim().slice(0, 48),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllCitizenAccounts(): Promise<CitizenAccount[]> {
  const path = 'citizens';
  try {
    const q = query(collection(db, 'citizens'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) =>
        normalizeCitizenAccount(d.data() as Record<string, unknown>, d.id)
      )
      .sort((a, b) => {
        const at = a.updatedAt?.toMillis?.() ?? 0;
        const bt = b.updatedAt?.toMillis?.() ?? 0;
        return bt - at;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToCitizenAccounts(
  onUpdate: (citizens: CitizenAccount[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'citizens'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) =>
          normalizeCitizenAccount(d.data() as Record<string, unknown>, d.id)
        )
        .sort((a, b) => {
          const at = a.updatedAt?.toMillis?.() ?? 0;
          const bt = b.updatedAt?.toMillis?.() ?? 0;
          return bt - at;
        });
      onUpdate(list);
    },
    (error) => {
      onError(error);
    }
  );
}

export function subscribeToCitizenAccount(
  uid: string,
  onUpdate: (account: CitizenAccount) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'citizens', uid),
    (snap) => {
      if (!snap.exists()) return;
      onUpdate(
        normalizeCitizenAccount(snap.data() as Record<string, unknown>, snap.id)
      );
    },
    (error) => {
      onError(error);
    }
  );
}

export interface AdminCitizenPatch {
  displayName: string;
  yearGroup: YearGroup;
  tutorGroup: string;
  enrollmentLocked: boolean;
  validationStatus: ValidationStatus;
  changeRequestStatus: ChangeRequestStatus;
  requestedYearGroup: string;
  requestedReason: string;
  cabinId: string;
  deck: string;
  role: string;
  shipDuty: string;
  boardingStatus: BoardingStatus;
  contractSigned: boolean;
  gradeBand: GradeBand;
  gradeDisplay: string;
  targetGrade: string;
  flightPathStatus: FlightPathStatus;
  atlRating: AtlRating;
  employmentStatus: EmploymentStatus;
  stipendCredits: number;
  creditScore: number;
  creditBalance: number;
  meritPoints: number;
  attendancePct: number;
  infractionsCount: number;
  advisorNotes: string;
  keycards: KeycardId[];
}

export async function adminUpdateCitizenAccount(
  uid: string,
  patch: AdminCitizenPatch
): Promise<void> {
  const path = `citizens/${uid}`;
  try {
    const cleanBand = GRADE_BANDS.includes(patch.gradeBand)
      ? patch.gradeBand
      : '5';
    await updateDoc(doc(db, 'citizens', uid), {
      displayName: clampStr(patch.displayName, 80, 'Proanship Citizen'),
      yearGroup: YEAR_GROUPS.includes(patch.yearGroup)
        ? patch.yearGroup
        : 'Year 7',
      tutorGroup: clampStr(patch.tutorGroup, 24, 'Unassigned'),
      enrollmentLocked: Boolean(patch.enrollmentLocked),
      validationStatus: VALIDATION_STATUSES.includes(patch.validationStatus)
        ? patch.validationStatus
        : 'Validated',
      changeRequestStatus: patch.changeRequestStatus,
      requestedYearGroup: patch.requestedYearGroup.trim().slice(0, 24),
      requestedReason: patch.requestedReason.trim().slice(0, 300),
      cabinId: clampStr(patch.cabinId, 48, 'Unassigned'),
      deck: clampStr(patch.deck, 48, 'Unassigned'),
      role: clampStr(patch.role, 60, 'Student & Citizen'),
      shipDuty: patch.shipDuty.trim().slice(0, 80),
      boardingStatus: BOARDING_STATUSES.includes(patch.boardingStatus)
        ? patch.boardingStatus
        : 'Pending Contract',
      contractSigned: Boolean(patch.contractSigned),
      gradeBand: cleanBand,
      gradeDisplay: clampStr(patch.gradeDisplay, 8, cleanBand),
      targetGrade: clampStr(patch.targetGrade, 8, '6'),
      flightPathStatus: FLIGHT_PATH_STATUSES.includes(patch.flightPathStatus)
        ? patch.flightPathStatus
        : 'On Track',
      atlRating: ATL_RATINGS.includes(patch.atlRating)
        ? patch.atlRating
        : '2 - Good',
      employmentStatus:
        patch.employmentStatus === 'employed' ? 'employed' : 'student',
      stipendCredits: clampInt(patch.stipendCredits, 0, 50000),
      creditScore: clampInt(patch.creditScore, 300, 850),
      creditBalance: clampInt(patch.creditBalance, 0, 1000000),
      meritPoints: clampInt(patch.meritPoints, 0, 10000),
      attendancePct: clampInt(patch.attendancePct, 0, 100),
      infractionsCount: clampInt(patch.infractionsCount, 0, 100),
      advisorNotes: patch.advisorNotes.trim().slice(0, 500),
      keycards: sanitizeKeycards(patch.keycards),
      gradeLetter: deleteField(),
      gradePercent: deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateCitizenKeycards(
  uid: string,
  keycards: KeycardId[]
): Promise<void> {
  const path = `citizens/${uid}`;
  try {
    await updateDoc(doc(db, 'citizens', uid), {
      keycards: sanitizeKeycards(keycards),
      gradeLetter: deleteField(),
      gradePercent: deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteCitizenAccount(uid: string): Promise<void> {
  const path = `citizens/${uid}`;
  try {
    await deleteDoc(doc(db, 'citizens', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizeRosterDoc(id: string, raw: Record<string, unknown>): RosterEntry {
  return {
    id,
    name: String(raw.name ?? 'Unnamed Citizen'),
    cabinId: String(raw.cabinId ?? 'Unassigned'),
    role: String(raw.role ?? 'Student & Citizen'),
    yearGroup: YEAR_GROUPS.includes(raw.yearGroup as YearGroup)
      ? (raw.yearGroup as YearGroup)
      : 'Year 7',
    gradeDisplay: String(raw.gradeDisplay ?? raw.gradeLetter ?? '5'),
    creditScore: Number.isFinite(Number(raw.creditScore))
      ? Number(raw.creditScore)
      : 680,
    notes: String(raw.notes ?? ''),
    createdBy: String(raw.createdBy ?? ''),
    createdAt: (raw.createdAt as Timestamp | null) ?? null,
    updatedAt: (raw.updatedAt as Timestamp | null) ?? null,
  };
}

export async function fetchRosterEntries(): Promise<RosterEntry[]> {
  const path = 'roster';
  try {
    const q = query(
      collection(db, 'roster'),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      normalizeRosterDoc(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToRosterEntries(
  onUpdate: (entries: RosterEntry[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'roster'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => normalizeRosterDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          const at = a.createdAt?.toMillis?.() ?? 0;
          const bt = b.createdAt?.toMillis?.() ?? 0;
          return bt - at;
        });
      onUpdate(list);
    },
    (error) => {
      onError(error);
    }
  );
}

export async function createRosterEntry(
  adminUid: string,
  input: {
    name: string;
    cabinId: string;
    role: string;
    yearGroup?: YearGroup;
    gradeDisplay?: string;
    creditScore?: number;
    notes?: string;
  }
): Promise<RosterEntry> {
  const path = 'roster';
  try {
    const payload = {
      name: clampStr(input.name, 80, 'Unnamed Citizen'),
      cabinId: clampStr(input.cabinId, 48, 'Unassigned'),
      role: clampStr(input.role, 60, 'Student & Citizen'),
      yearGroup:
        input.yearGroup && YEAR_GROUPS.includes(input.yearGroup)
          ? input.yearGroup
          : ('Year 7' as YearGroup),
      gradeDisplay: clampStr(input.gradeDisplay ?? '5', 8, '5'),
      creditScore: clampInt(input.creditScore ?? 680, 300, 850),
      notes: (input.notes ?? '').trim().slice(0, 300),
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'roster'), payload);
    return {
      id: ref.id,
      ...payload,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRosterEntry(id: string): Promise<void> {
  const path = `roster/${id}`;
  try {
    await deleteDoc(doc(db, 'roster', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCharterState(): Promise<{
  metadata: ContractMetadata;
  rules: ContractRule[];
}> {
  const path = 'charter/settings';
  try {
    const snap = await getDoc(doc(db, 'charter', 'settings'));
    if (!snap.exists()) {
      return { metadata: DEFAULT_METADATA, rules: DEFAULT_RULES };
    }
    const data = snap.data() as {
      metadata?: Partial<ContractMetadata>;
      rules?: ContractRule[];
    };
    return {
      metadata: { ...DEFAULT_METADATA, ...(data.metadata ?? {}) },
      rules:
        Array.isArray(data.rules) && data.rules.length > 0
          ? data.rules
          : DEFAULT_RULES,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCharterState(
  adminUid: string,
  metadata: ContractMetadata,
  rules: ContractRule[]
): Promise<void> {
  const path = 'charter/settings';
  try {
    await setDoc(doc(db, 'charter', 'settings'), {
      metadata,
      rules: rules.slice(0, 20),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToAdminRoles(
  onUpdate: (roles: AdminRoleGrant[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'admins'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: AdminRoleGrant[] = snap.docs
        .map((d) => {
          const raw = d.data() as Record<string, unknown>;
          return {
            uid: d.id,
            email: String(raw.email ?? '').toLowerCase(),
            addedBy: String(raw.addedBy ?? ''),
            createdAt: (raw.createdAt as Timestamp | null) ?? null,
          };
        })
        .sort((a, b) => a.email.localeCompare(b.email));
      onUpdate(list);
    },
    (error) => {
      onError(error);
    }
  );
}

export function subscribeToAdminInvites(
  onUpdate: (invites: AdminInvite[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'adminInvites'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: AdminInvite[] = snap.docs
        .map((d) => {
          const raw = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            email: String(raw.email ?? d.id).toLowerCase(),
            addedBy: String(raw.addedBy ?? ''),
            createdAt: (raw.createdAt as Timestamp | null) ?? null,
          };
        })
        .sort((a, b) => a.email.localeCompare(b.email));
      onUpdate(list);
    },
    (error) => {
      onError(error);
    }
  );
}

export async function grantAdminRole(
  targetUid: string,
  email: string,
  addedByUid: string
): Promise<void> {
  const cleanEmail = normalizeAdminEmail(email);
  if (!cleanEmail) {
    throw new Error('Please enter a valid email address.');
  }
  if (!targetUid) {
    throw new Error('Invalid citizen account ID.');
  }
  const path = `admins/${targetUid}`;
  try {
    await setDoc(doc(db, 'admins', targetUid), {
      email: cleanEmail,
      addedBy: addedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeAdminRole(targetUid: string): Promise<void> {
  if (!targetUid) return;
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAdminInvite(
  email: string,
  addedByUid: string
): Promise<void> {
  const cleanEmail = normalizeAdminEmail(email);
  if (!cleanEmail) {
    throw new Error('Please enter a valid email address.');
  }
  const path = `adminInvites/${cleanEmail}`;
  try {
    await setDoc(doc(db, 'adminInvites', cleanEmail), {
      email: cleanEmail,
      addedBy: addedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAdminInvite(emailId: string): Promise<void> {
  const cleanEmail = normalizeAdminEmail(emailId);
  if (!cleanEmail) return;
  const path = `adminInvites/${cleanEmail}`;
  try {
    await deleteDoc(doc(db, 'adminInvites', cleanEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
