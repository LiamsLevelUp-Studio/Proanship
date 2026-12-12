import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  ContractMetadata,
  ContractRule,
  DEFAULT_METADATA,
  DEFAULT_RULES,
} from '../data/contractData';
import { db, handleFirestoreError, OperationType } from '../firebase';

export const PRIMARY_ADMIN_EMAIL = 'proanfunyt@gmail.com';

export type GradeLetter = 'A' | 'B' | 'C' | 'D' | 'F';
export type EmploymentStatus = 'student' | 'employed';
export type BoardingStatus =
  | 'Pending Contract'
  | 'Boarded & Active'
  | 'Honor Standing'
  | 'Conduct Review';

export const GRADE_LETTERS: GradeLetter[] = ['A', 'B', 'C', 'D', 'F'];
export const BOARDING_STATUSES: BoardingStatus[] = [
  'Pending Contract',
  'Boarded & Active',
  'Honor Standing',
  'Conduct Review',
];

export interface CitizenAccount {
  uid: string;
  email: string;
  displayName: string;
  bio: string;
  favoriteDeck: string;
  cabinId: string;
  deck: string;
  role: string;
  shipDuty: string;
  boardingStatus: BoardingStatus;
  contractSigned: boolean;
  gradeLetter: GradeLetter;
  gradePercent: number;
  employmentStatus: EmploymentStatus;
  stipendCredits: number;
  creditScore: number;
  creditBalance: number;
  meritPoints: number;
  attendancePct: number;
  infractionsCount: number;
  advisorNotes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RosterEntry {
  id: string;
  name: string;
  cabinId: string;
  role: string;
  gradeLetter: GradeLetter;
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
      description: 'Highest trust rating with priority workshop and research privileges.',
    };
  }
  if (score >= 740) {
    return {
      label: 'Very Good',
      description: 'Strong reliability across school, commons stewardship, and credits.',
    };
  }
  if (score >= 670) {
    return {
      label: 'Good',
      description: 'Healthy citizen standing with full access to community resources.',
    };
  }
  if (score >= 580) {
    return {
      label: 'Fair',
      description: 'Standard standing; advisor check-ins help grow shipboard trust.',
    };
  }
  return {
    label: 'Needs Support',
    description: 'Paired with financial & restorative mentorship (basic needs always protected).',
  };
}

export function getRecommendedStipend(
  gradeLetter: GradeLetter,
  employmentStatus: EmploymentStatus
): number {
  if (employmentStatus === 'employed') return 2800;
  switch (gradeLetter) {
    case 'A':
      return 2400;
    case 'B':
      return 1950;
    case 'C':
      return 1550;
    case 'D':
      return 1250;
    case 'F':
      return 1000;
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

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === PRIMARY_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureCitizenAccount(
  user: User
): Promise<CitizenAccount> {
  const path = `citizens/${user.uid}`;
  const docRef = doc(db, 'citizens', user.uid);
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      return existingSnap.data() as CitizenAccount;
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
      cabinId: 'Unassigned',
      deck: 'Unassigned',
      role: 'Student & Citizen',
      shipDuty: 'General Academy',
      boardingStatus: 'Pending Contract' as BoardingStatus,
      contractSigned: false,
      gradeLetter: 'B' as GradeLetter,
      gradePercent: 85,
      employmentStatus: 'student' as EmploymentStatus,
      stipendCredits: 1950,
      creditScore: 680,
      creditBalance: 1950,
      meritPoints: 50,
      attendancePct: 100,
      infractionsCount: 0,
      advisorNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(docRef, initialPayload);
    const createdSnap = await getDoc(docRef);
    return (
      (createdSnap.data() as CitizenAccount | undefined) ?? {
        ...initialPayload,
        createdAt: null,
        updatedAt: null,
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOwnCitizenProfile(
  uid: string,
  patch: { displayName: string; bio: string; favoriteDeck: string }
): Promise<void> {
  const path = `citizens/${uid}`;
  try {
    await updateDoc(doc(db, 'citizens', uid), {
      displayName: clampStr(patch.displayName, 80, 'Proanship Citizen'),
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
    const q = query(
      collection(db, 'citizens'),
      orderBy('updatedAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CitizenAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface AdminCitizenPatch {
  displayName: string;
  cabinId: string;
  deck: string;
  role: string;
  shipDuty: string;
  boardingStatus: BoardingStatus;
  contractSigned: boolean;
  gradeLetter: GradeLetter;
  gradePercent: number;
  employmentStatus: EmploymentStatus;
  stipendCredits: number;
  creditScore: number;
  creditBalance: number;
  meritPoints: number;
  attendancePct: number;
  infractionsCount: number;
  advisorNotes: string;
}

export async function adminUpdateCitizenAccount(
  uid: string,
  patch: AdminCitizenPatch
): Promise<void> {
  const path = `citizens/${uid}`;
  try {
    await updateDoc(doc(db, 'citizens', uid), {
      displayName: clampStr(patch.displayName, 80, 'Proanship Citizen'),
      cabinId: clampStr(patch.cabinId, 48, 'Unassigned'),
      deck: clampStr(patch.deck, 48, 'Unassigned'),
      role: clampStr(patch.role, 60, 'Student & Citizen'),
      shipDuty: patch.shipDuty.trim().slice(0, 80),
      boardingStatus: BOARDING_STATUSES.includes(patch.boardingStatus)
        ? patch.boardingStatus
        : 'Pending Contract',
      contractSigned: Boolean(patch.contractSigned),
      gradeLetter: GRADE_LETTERS.includes(patch.gradeLetter)
        ? patch.gradeLetter
        : 'B',
      gradePercent: clampInt(patch.gradePercent, 0, 100),
      employmentStatus:
        patch.employmentStatus === 'employed' ? 'employed' : 'student',
      stipendCredits: clampInt(patch.stipendCredits, 0, 50000),
      creditScore: clampInt(patch.creditScore, 300, 850),
      creditBalance: clampInt(patch.creditBalance, 0, 1000000),
      meritPoints: clampInt(patch.meritPoints, 0, 10000),
      attendancePct: clampInt(patch.attendancePct, 0, 100),
      infractionsCount: clampInt(patch.infractionsCount, 0, 100),
      advisorNotes: patch.advisorNotes.trim().slice(0, 500),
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

export async function fetchRosterEntries(): Promise<RosterEntry[]> {
  const path = 'roster';
  try {
    const q = query(
      collection(db, 'roster'),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Omit<RosterEntry, 'id'>;
      return {
        id: d.id,
        ...data,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createRosterEntry(
  adminUid: string,
  input: {
    name: string;
    cabinId: string;
    role: string;
    gradeLetter?: GradeLetter;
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
      gradeLetter:
        input.gradeLetter && GRADE_LETTERS.includes(input.gradeLetter)
          ? input.gradeLetter
          : ('B' as GradeLetter),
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

export async function updateRosterEntry(
  id: string,
  input: {
    name: string;
    cabinId: string;
    role: string;
    gradeLetter: GradeLetter;
    creditScore: number;
    notes: string;
  }
): Promise<void> {
  const path = `roster/${id}`;
  try {
    await updateDoc(doc(db, 'roster', id), {
      name: clampStr(input.name, 80, 'Unnamed Citizen'),
      cabinId: clampStr(input.cabinId, 48, 'Unassigned'),
      role: clampStr(input.role, 60, 'Student & Citizen'),
      gradeLetter: GRADE_LETTERS.includes(input.gradeLetter)
        ? input.gradeLetter
        : 'B',
      creditScore: clampInt(input.creditScore, 300, 850),
      notes: input.notes.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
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
