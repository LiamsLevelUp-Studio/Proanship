export type KeycardId =
  | 'LVL_1'
  | 'LVL_2'
  | 'LVL_3'
  | 'LVL_4'
  | 'LVL_5'
  | 'LVL_6'
  | 'LVL_7'
  | 'LVL_8'
  | 'LVL_9'
  | 'LVL_ADMIN';

export interface KeycardLevel {
  id: KeycardId;
  rank: number;
  code: string;
  shortCode: string;
  zone: string;
  scope: string;
  description: string;
  sectorCode: string;
  deckHint: string;
  serialPrefix: string;
  isDark: boolean;
  /** Canvas export palette (hex values for 2D rendering) */
  canvas: {
    cardBg: string;
    headerBg: string;
    borderOuter: string;
    borderInner: string;
    headerText: string;
    headerSubtext: string;
    badgeBg: string;
    badgeText: string;
    labelText: string;
    titleText: string;
    bodyText: string;
    divider: string;
    writeLine: string;
    tierActive: string;
    tierInactive: string;
    chipFill: string;
    chipStroke: string;
    barcodeFill: string;
    footerText: string;
    sealRing: string;
  };
  /** Static Tailwind classes for inline React preview (no inline styles) */
  tw: {
    cardBg: string;
    headerBg: string;
    borderOuter: string;
    borderInner: string;
    headerText: string;
    headerSubtext: string;
    levelChip: string;
    labelText: string;
    titleText: string;
    bodyText: string;
    divider: string;
    writeLine: string;
    tierActive: string;
    tierInactive: string;
    footerText: string;
    selectorTile: string;
    barcodeClass: string;
    chipClass: string;
  };
}

export const KEYCARD_LEVELS: KeycardLevel[] = [
  {
    id: 'LVL_1',
    rank: 1,
    code: 'LVL 1',
    shortCode: 'L1',
    zone: 'Kitchen',
    scope: 'Galley & Provisions',
    description: 'Kitchen, food preparation stations, and pantry stores.',
    sectorCode: 'SEC-01 · GALLEY',
    deckHint: 'Deck 03 · Dining & Galley',
    serialPrefix: 'PRN-K01',
    isDark: false,
    canvas: {
      cardBg: '#FFFDF9',
      headerBg: '#92400E',
      borderOuter: '#92400E',
      borderInner: 'rgba(146, 64, 14, 0.28)',
      headerText: '#FFFFFF',
      headerSubtext: '#FDE68A',
      badgeBg: '#FFFBEB',
      badgeText: '#78350F',
      labelText: '#92400E',
      titleText: '#1C1917',
      bodyText: '#44403C',
      divider: '#E7E5E4',
      writeLine: '#A8A29E',
      tierActive: '#B45309',
      tierInactive: '#E7E5E4',
      chipFill: '#D6B86A',
      chipStroke: '#8A6D29',
      barcodeFill: '#1C1917',
      footerText: '#57534E',
      sealRing: '#FDE68A',
    },
    tw: {
      cardBg: 'bg-[#FFFDF9]',
      headerBg: 'bg-[#92400E]',
      borderOuter: 'border-[#92400E]',
      borderInner: 'border-[#92400E]/25',
      headerText: 'text-white',
      headerSubtext: 'text-amber-100',
      levelChip: 'bg-[#FFFBEB] text-[#78350F]',
      labelText: 'text-[#92400E]',
      titleText: 'text-stone-900',
      bodyText: 'text-stone-700',
      divider: 'border-stone-200',
      writeLine: 'border-stone-400',
      tierActive: 'bg-[#B45309]',
      tierInactive: 'bg-stone-200',
      footerText: 'text-stone-600',
      selectorTile: 'bg-[#92400E] text-white',
      barcodeClass: 'text-stone-900',
      chipClass: 'text-[#B5923C]',
    },
  },
  {
    id: 'LVL_2',
    rank: 2,
    code: 'LVL 2',
    shortCode: 'L2',
    zone: 'Basement',
    scope: 'Sub-Hull & Storage',
    description: 'Basement storage vaults, utility corridors, and lower hold.',
    sectorCode: 'SEC-02 · SUB-HULL',
    deckHint: 'Lower Hold · Service Level',
    serialPrefix: 'PRN-K02',
    isDark: false,
    canvas: {
      cardBg: '#FFFDF9',
      headerBg: '#334155',
      borderOuter: '#334155',
      borderInner: 'rgba(51, 65, 85, 0.28)',
      headerText: '#FFFFFF',
      headerSubtext: '#CBD5E1',
      badgeBg: '#F8FAFC',
      badgeText: '#1E293B',
      labelText: '#334155',
      titleText: '#1C1917',
      bodyText: '#44403C',
      divider: '#E2E8F0',
      writeLine: '#94A3B8',
      tierActive: '#475569',
      tierInactive: '#E2E8F0',
      chipFill: '#CBD5E1',
      chipStroke: '#64748B',
      barcodeFill: '#0F172A',
      footerText: '#475569',
      sealRing: '#CBD5E1',
    },
    tw: {
      cardBg: 'bg-[#FFFDF9]',
      headerBg: 'bg-slate-700',
      borderOuter: 'border-slate-700',
      borderInner: 'border-slate-700/25',
      headerText: 'text-white',
      headerSubtext: 'text-slate-200',
      levelChip: 'bg-slate-50 text-slate-900',
      labelText: 'text-slate-700',
      titleText: 'text-stone-900',
      bodyText: 'text-stone-700',
      divider: 'border-slate-200',
      writeLine: 'border-slate-400',
      tierActive: 'bg-slate-600',
      tierInactive: 'bg-slate-200',
      footerText: 'text-slate-600',
      selectorTile: 'bg-slate-700 text-white',
      barcodeClass: 'text-slate-900',
      chipClass: 'text-slate-400',
    },
  },
  {
    id: 'LVL_3',
    rank: 3,
    code: 'LVL 3',
    shortCode: 'L3',
    zone: 'Greenhouse',
    scope: 'Biodome & Crops',
    description: 'Greenhouse bays, hydroponic beds, seed vault, and oxygen flora.',
    sectorCode: 'SEC-03 · BIODOME',
    deckHint: 'Deck 02 · Oxygen Forests',
    serialPrefix: 'PRN-K03',
    isDark: false,
    canvas: {
      cardBg: '#FFFDF9',
      headerBg: '#14532D',
      borderOuter: '#14532D',
      borderInner: 'rgba(20, 83, 45, 0.28)',
      headerText: '#FFFFFF',
      headerSubtext: '#BBF7D0',
      badgeBg: '#F0FDF4',
      badgeText: '#14532D',
      labelText: '#15803D',
      titleText: '#1C1917',
      bodyText: '#44403C',
      divider: '#E7E5E4',
      writeLine: '#A8A29E',
      tierActive: '#15803D',
      tierInactive: '#E7E5E4',
      chipFill: '#D6B86A',
      chipStroke: '#7A6124',
      barcodeFill: '#1C1917',
      footerText: '#57534E',
      sealRing: '#BBF7D0',
    },
    tw: {
      cardBg: 'bg-[#FFFDF9]',
      headerBg: 'bg-[#14532D]',
      borderOuter: 'border-[#14532D]',
      borderInner: 'border-[#14532D]/25',
      headerText: 'text-white',
      headerSubtext: 'text-green-200',
      levelChip: 'bg-[#F0FDF4] text-[#14532D]',
      labelText: 'text-[#15803D]',
      titleText: 'text-stone-900',
      bodyText: 'text-stone-700',
      divider: 'border-stone-200',
      writeLine: 'border-stone-400',
      tierActive: 'bg-[#15803D]',
      tierInactive: 'bg-stone-200',
      footerText: 'text-stone-600',
      selectorTile: 'bg-[#14532D] text-white',
      barcodeClass: 'text-stone-900',
      chipClass: 'text-[#B5923C]',
    },
  },
  {
    id: 'LVL_4',
    rank: 4,
    code: 'LVL 4',
    shortCode: 'L4',
    zone: 'Wings',
    scope: 'Port & Starboard',
    description: 'Outer port and starboard wing passages, fins, and solar arrays.',
    sectorCode: 'SEC-04 · AERO WINGS',
    deckHint: 'Outer Hull · Port & Starboard',
    serialPrefix: 'PRN-K04',
    isDark: false,
    canvas: {
      cardBg: '#FFFDF9',
      headerBg: '#075985',
      borderOuter: '#075985',
      borderInner: 'rgba(7, 89, 133, 0.28)',
      headerText: '#FFFFFF',
      headerSubtext: '#BAE6FD',
      badgeBg: '#F0F9FF',
      badgeText: '#0C4A6E',
      labelText: '#0369A1',
      titleText: '#1C1917',
      bodyText: '#44403C',
      divider: '#E7E5E4',
      writeLine: '#A8A29E',
      tierActive: '#0284C7',
      tierInactive: '#E7E5E4',
      chipFill: '#CBD5E1',
      chipStroke: '#475569',
      barcodeFill: '#1C1917',
      footerText: '#57534E',
      sealRing: '#BAE6FD',
    },
    tw: {
      cardBg: 'bg-[#FFFDF9]',
      headerBg: 'bg-[#075985]',
      borderOuter: 'border-[#075985]',
      borderInner: 'border-[#075985]/25',
      headerText: 'text-white',
      headerSubtext: 'text-sky-200',
      levelChip: 'bg-sky-50 text-[#0C4A6E]',
      labelText: 'text-[#0369A1]',
      titleText: 'text-stone-900',
      bodyText: 'text-stone-700',
      divider: 'border-stone-200',
      writeLine: 'border-stone-400',
      tierActive: 'bg-[#0284C7]',
      tierInactive: 'bg-stone-200',
      footerText: 'text-stone-600',
      selectorTile: 'bg-[#075985] text-white',
      barcodeClass: 'text-stone-900',
      chipClass: 'text-slate-400',
    },
  },
  {
    id: 'LVL_5',
    rank: 5,
    code: 'LVL 5',
    shortCode: 'L5',
    zone: 'Engine / Boiler',
    scope: 'Propulsion & Heat',
    description: 'Engine room, boiler chambers, thermal lines, and drive turbines.',
    sectorCode: 'SEC-05 · PROPULSION',
    deckHint: 'Deck 05 · Engine & Boiler',
    serialPrefix: 'PRN-K05',
    isDark: false,
    canvas: {
      cardBg: '#FFFDF9',
      headerBg: '#7C2D12',
      borderOuter: '#7C2D12',
      borderInner: 'rgba(124, 45, 18, 0.28)',
      headerText: '#FFFFFF',
      headerSubtext: '#FED7AA',
      badgeBg: '#FFF7ED',
      badgeText: '#7C2D12',
      labelText: '#9A3412',
      titleText: '#1C1917',
      bodyText: '#44403C',
      divider: '#E7E5E4',
      writeLine: '#A8A29E',
      tierActive: '#C2410C',
      tierInactive: '#E7E5E4',
      chipFill: '#D6A87C',
      chipStroke: '#7C4A22',
      barcodeFill: '#1C1917',
      footerText: '#57534E',
      sealRing: '#FED7AA',
    },
    tw: {
      cardBg: 'bg-[#FFFDF9]',
      headerBg: 'bg-[#7C2D12]',
      borderOuter: 'border-[#7C2D12]',
      borderInner: 'border-[#7C2D12]/25',
      headerText: 'text-white',
      headerSubtext: 'text-orange-200',
      levelChip: 'bg-orange-50 text-[#7C2D12]',
      labelText: 'text-[#9A3412]',
      titleText: 'text-stone-900',
      bodyText: 'text-stone-700',
      divider: 'border-stone-200',
      writeLine: 'border-stone-400',
      tierActive: 'bg-[#C2410C]',
      tierInactive: 'bg-stone-200',
      footerText: 'text-stone-600',
      selectorTile: 'bg-[#7C2D12] text-white',
      barcodeClass: 'text-stone-900',
      chipClass: 'text-[#B57D4C]',
    },
  },
  {
    id: 'LVL_6',
    rank: 6,
    code: 'LVL 6',
    shortCode: 'L6',
    zone: 'Upper Deck',
    scope: 'Upper Concourse',
    description: 'Restricted upper deck walkways, lookout stations, and command spine.',
    sectorCode: 'SEC-06 · UPPER DECK',
    deckHint: 'Upper Ring · Observation',
    serialPrefix: 'PRN-K06',
    isDark: false,
    canvas: {
      cardBg: '#FFFDF9',
      headerBg: '#1E3A8A',
      borderOuter: '#1E3A8A',
      borderInner: 'rgba(30, 58, 138, 0.28)',
      headerText: '#FFFFFF',
      headerSubtext: '#BFDBFE',
      badgeBg: '#EFF6FF',
      badgeText: '#1E3A8A',
      labelText: '#1D4ED8',
      titleText: '#1C1917',
      bodyText: '#44403C',
      divider: '#E7E5E4',
      writeLine: '#A8A29E',
      tierActive: '#1D4ED8',
      tierInactive: '#E7E5E4',
      chipFill: '#D6B86A',
      chipStroke: '#7A6124',
      barcodeFill: '#1C1917',
      footerText: '#57534E',
      sealRing: '#BFDBFE',
    },
    tw: {
      cardBg: 'bg-[#FFFDF9]',
      headerBg: 'bg-[#1E3A8A]',
      borderOuter: 'border-[#1E3A8A]',
      borderInner: 'border-[#1E3A8A]/25',
      headerText: 'text-white',
      headerSubtext: 'text-blue-200',
      levelChip: 'bg-blue-50 text-[#1E3A8A]',
      labelText: 'text-[#1D4ED8]',
      titleText: 'text-stone-900',
      bodyText: 'text-stone-700',
      divider: 'border-stone-200',
      writeLine: 'border-stone-400',
      tierActive: 'bg-[#1D4ED8]',
      tierInactive: 'bg-stone-200',
      footerText: 'text-stone-600',
      selectorTile: 'bg-[#1E3A8A] text-white',
      barcodeClass: 'text-stone-900',
      chipClass: 'text-[#B5923C]',
    },
  },
  {
    id: 'LVL_7',
    rank: 7,
    code: 'LVL 7',
    shortCode: 'L7',
    zone: 'Generator',
    scope: 'Power & Fusion Core',
    description: 'Main generator hall, power relays, backup cells, and fusion core.',
    sectorCode: 'SEC-07 · GENERATOR',
    deckHint: 'Deck 05 · Reactor & Power',
    serialPrefix: 'PRN-K07',
    isDark: false,
    canvas: {
      cardBg: '#FFFDF9',
      headerBg: '#115E59',
      borderOuter: '#115E59',
      borderInner: 'rgba(17, 94, 89, 0.28)',
      headerText: '#FFFFFF',
      headerSubtext: '#99F6E4',
      badgeBg: '#F0FDFA',
      badgeText: '#115E59',
      labelText: '#0F766E',
      titleText: '#1C1917',
      bodyText: '#44403C',
      divider: '#E7E5E4',
      writeLine: '#A8A29E',
      tierActive: '#0F766E',
      tierInactive: '#E7E5E4',
      chipFill: '#D6B86A',
      chipStroke: '#7A6124',
      barcodeFill: '#1C1917',
      footerText: '#57534E',
      sealRing: '#99F6E4',
    },
    tw: {
      cardBg: 'bg-[#FFFDF9]',
      headerBg: 'bg-[#115E59]',
      borderOuter: 'border-[#115E59]',
      borderInner: 'border-[#115E59]/25',
      headerText: 'text-white',
      headerSubtext: 'text-teal-200',
      levelChip: 'bg-teal-50 text-[#115E59]',
      labelText: 'text-[#0F766E]',
      titleText: 'text-stone-900',
      bodyText: 'text-stone-700',
      divider: 'border-stone-200',
      writeLine: 'border-stone-400',
      tierActive: 'bg-[#0F766E]',
      tierInactive: 'bg-stone-200',
      footerText: 'text-stone-600',
      selectorTile: 'bg-[#115E59] text-white',
      barcodeClass: 'text-stone-900',
      chipClass: 'text-[#B5923C]',
    },
  },
  {
    id: 'LVL_8',
    rank: 8,
    code: 'LVL 8',
    shortCode: 'L8',
    zone: 'Cockpit',
    scope: 'Flight & Navigation',
    description: 'Forward cockpit, navigation helm, steering, and deep-space comms.',
    sectorCode: 'SEC-08 · COCKPIT',
    deckHint: 'Deck 01 · Navigation Bridge',
    serialPrefix: 'PRN-K08',
    isDark: false,
    canvas: {
      cardBg: '#FFFDF9',
      headerBg: '#501633',
      borderOuter: '#501633',
      borderInner: 'rgba(80, 22, 51, 0.30)',
      headerText: '#FFFFFF',
      headerSubtext: '#FBCFE8',
      badgeBg: '#FDF2F8',
      badgeText: '#501633',
      labelText: '#6B2145',
      titleText: '#1C1917',
      bodyText: '#44403C',
      divider: '#E7E5E4',
      writeLine: '#A8A29E',
      tierActive: '#6B2145',
      tierInactive: '#E7E5E4',
      chipFill: '#D6B86A',
      chipStroke: '#7A6124',
      barcodeFill: '#1C1917',
      footerText: '#57534E',
      sealRing: '#FBCFE8',
    },
    tw: {
      cardBg: 'bg-[#FFFDF9]',
      headerBg: 'bg-[#501633]',
      borderOuter: 'border-[#501633]',
      borderInner: 'border-[#501633]/25',
      headerText: 'text-white',
      headerSubtext: 'text-pink-200',
      levelChip: 'bg-pink-50 text-[#501633]',
      labelText: 'text-[#6B2145]',
      titleText: 'text-stone-900',
      bodyText: 'text-stone-700',
      divider: 'border-stone-200',
      writeLine: 'border-stone-400',
      tierActive: 'bg-[#6B2145]',
      tierInactive: 'bg-stone-200',
      footerText: 'text-stone-600',
      selectorTile: 'bg-[#501633] text-white',
      barcodeClass: 'text-stone-900',
      chipClass: 'text-[#B5923C]',
    },
  },
  {
    id: 'LVL_9',
    rank: 9,
    code: 'LVL 9',
    shortCode: 'L9',
    zone: 'Admin Workers',
    scope: 'Operations Staff',
    description: 'Administrative workers’ offices, records suites, and council bays.',
    sectorCode: 'SEC-09 · ADMIN STAFF',
    deckHint: 'Command & Operations Wing',
    serialPrefix: 'PRN-K09',
    isDark: true,
    canvas: {
      cardBg: '#1C1917',
      headerBg: '#292524',
      borderOuter: '#B91C1C',
      borderInner: 'rgba(214, 211, 209, 0.22)',
      headerText: '#FAF6F0',
      headerSubtext: '#D6D3D1',
      badgeBg: '#991B1B',
      badgeText: '#FFFFFF',
      labelText: '#FCA5A5',
      titleText: '#FAF6F0',
      bodyText: '#D6D3D1',
      divider: '#44403C',
      writeLine: '#78716C',
      tierActive: '#DC2626',
      tierInactive: '#44403C',
      chipFill: '#D6B86A',
      chipStroke: '#7A6124',
      barcodeFill: '#FAF6F0',
      footerText: '#A8A29E',
      sealRing: '#FCA5A5',
    },
    tw: {
      cardBg: 'bg-stone-900',
      headerBg: 'bg-stone-800',
      borderOuter: 'border-[#B91C1C]',
      borderInner: 'border-stone-300/20',
      headerText: 'text-[#FAF6F0]',
      headerSubtext: 'text-stone-300',
      levelChip: 'bg-[#991B1B] text-white',
      labelText: 'text-red-300',
      titleText: 'text-[#FAF6F0]',
      bodyText: 'text-stone-300',
      divider: 'border-stone-700',
      writeLine: 'border-stone-500',
      tierActive: 'bg-red-600',
      tierInactive: 'bg-stone-700',
      footerText: 'text-stone-400',
      selectorTile: 'bg-stone-900 text-white border border-[#B91C1C]',
      barcodeClass: 'text-[#FAF6F0]',
      chipClass: 'text-[#D6B86A]',
    },
  },
  {
    id: 'LVL_ADMIN',
    rank: 10,
    code: 'LVL ADMIN',
    shortCode: 'ADM',
    zone: 'Administrators',
    scope: 'All Access',
    description: 'All access · Access to everything aboard Proanship.',
    sectorCode: 'MASTER · ALL SECTORS',
    deckHint: 'Unrestricted Vessel-Wide Pass',
    serialPrefix: 'PRN-ADM',
    isDark: true,
    canvas: {
      cardBg: '#4A0D0D',
      headerBg: '#6B1313',
      borderOuter: '#E5C158',
      borderInner: 'rgba(229, 193, 88, 0.35)',
      headerText: '#FFFFFF',
      headerSubtext: '#F3DF9A',
      badgeBg: '#E5C158',
      badgeText: '#2A0707',
      labelText: '#F3DF9A',
      titleText: '#FFFFFF',
      bodyText: '#FDE8E8',
      divider: 'rgba(229, 193, 88, 0.32)',
      writeLine: 'rgba(243, 223, 154, 0.65)',
      tierActive: '#E5C158',
      tierInactive: 'rgba(255, 255, 255, 0.2)',
      chipFill: '#E5C158',
      chipStroke: '#7A5B14',
      barcodeFill: '#FAF6F0',
      footerText: '#F3DF9A',
      sealRing: '#E5C158',
    },
    tw: {
      cardBg: 'bg-[#4A0D0D]',
      headerBg: 'bg-[#6B1313]',
      borderOuter: 'border-[#E5C158]',
      borderInner: 'border-[#E5C158]/35',
      headerText: 'text-white',
      headerSubtext: 'text-[#F3DF9A]',
      levelChip: 'bg-[#E5C158] text-[#2A0707]',
      labelText: 'text-[#F3DF9A]',
      titleText: 'text-white',
      bodyText: 'text-red-50',
      divider: 'border-[#E5C158]/30',
      writeLine: 'border-[#F3DF9A]/60',
      tierActive: 'bg-[#E5C158]',
      tierInactive: 'bg-white/20',
      footerText: 'text-[#F3DF9A]',
      selectorTile: 'bg-[#5E1111] text-[#F3DF9A] border border-[#E5C158]',
      barcodeClass: 'text-[#FAF6F0]',
      chipClass: 'text-[#E5C158]',
    },
  },
];

export const KEYCARD_IDS: KeycardId[] = KEYCARD_LEVELS.map((k) => k.id);

export const KEYCARD_MAP: Record<KeycardId, KeycardLevel> = KEYCARD_LEVELS.reduce(
  (acc, level) => {
    acc[level.id] = level;
    return acc;
  },
  {} as Record<KeycardId, KeycardLevel>
);

export function getKeycardLevel(id: KeycardId): KeycardLevel {
  return KEYCARD_MAP[id];
}

/** Deduplicates, filters to valid KeycardIds, and sorts LVL 1 -> LVL ADMIN. */
export function sanitizeKeycards(raw: unknown): KeycardId[] {
  if (!Array.isArray(raw)) return [];
  const validSet = new Set<KeycardId>();
  for (const item of raw) {
    if (typeof item === 'string' && item in KEYCARD_MAP) {
      validSet.add(item as KeycardId);
    }
  }
  return KEYCARD_IDS.filter((id) => validSet.has(id));
}

export function getHighestKeycard(ids: KeycardId[]): KeycardLevel | null {
  const sorted = sanitizeKeycards(ids);
  if (sorted.length === 0) return null;
  return KEYCARD_MAP[sorted[sorted.length - 1]];
}

/** Generates a deterministic short serial code from keycard level and optional holder. */
export function buildKeycardSerial(
  id: KeycardId,
  holderSeed?: string,
  blank?: boolean
): string {
  const level = KEYCARD_MAP[id];
  if (blank || !holderSeed?.trim()) {
    return `${level.serialPrefix}-0000`;
  }
  const clean = holderSeed.trim().toUpperCase();
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = (Math.abs(hash) % 9000) + 1000;
  return `${level.serialPrefix}-${num}`;
}

/** Generates deterministic barcode bar widths for both SVG and Canvas rendering. */
export function buildBarcodeBars(seed: string): number[] {
  let hash = 5381;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 33) ^ seed.charCodeAt(i);
  }
  const bars: number[] = [];
  for (let i = 0; i < 34; i++) {
    const bit = (hash >>> (i % 28)) ^ ((i * 7 + seed.length) & 3);
    const width = (bit & 3) === 0 ? 3 : (bit & 1) === 1 ? 2 : 1;
    bars.push(width);
    hash = Math.imul(hash ^ (i + 17), 1664525) + 1013904223;
  }
  return bars;
}
