import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Download,
  KeyRound,
  LayoutGrid,
  Printer,
  Search,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  getKeycardLevel,
  KEYCARD_IDS,
  KEYCARD_LEVELS,
  type KeycardId,
} from '../data/keycards';
import type { CitizenAccount } from '../utils/citizenRecords';
import {
  generateKeycardPng,
  generateKeycardSheetPng,
  type KeycardRenderInput,
  sanitizeFilenameSegment,
  triggerBlobDownload,
} from '../utils/exportKeycardPng';
import { KeycardVisual } from './KeycardVisual';

type HolderMode = 'blank' | 'custom' | 'account';

interface KeycardsStudioProps {
  citizens: CitizenAccount[];
  roundLogoUrl: string | null;
  shipName?: string;
  onToggleCitizenKeycard: (
    citizen: CitizenAccount,
    levelId: KeycardId
  ) => Promise<void>;
  onPrintCards: (inputs: KeycardRenderInput[], title: string) => Promise<void>;
  printing?: boolean;
  updatingKey?: string | null;
  errorMessage?: string | null;
  successMessage?: string | null;
}

export const KeycardsStudio: React.FC<KeycardsStudioProps> = ({
  citizens,
  roundLogoUrl,
  shipName = 'PROANSHIP',
  onToggleCitizenKeycard,
  onPrintCards,
  printing = false,
  updatingKey = null,
  errorMessage = null,
  successMessage = null,
}) => {
  const [selectedId, setSelectedId] = useState<KeycardId>('LVL_1');
  const [holderMode, setHolderMode] = useState<HolderMode>('blank');
  const [customName, setCustomName] = useState('');
  const [customMeta, setCustomMeta] = useState('');
  const [selectedCitizenUid, setSelectedCitizenUid] = useState<string>('');
  const [citizenSearch, setCitizenSearch] = useState('');
  const [sheetSelection, setSheetSelection] = useState<KeycardId[]>([]);
  const [exportingAction, setExportingAction] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  const selectedLevel = getKeycardLevel(selectedId);
  const logoSrc = roundLogoUrl ?? '';

  const issuedCounts = useMemo(() => {
    const counts = {} as Record<KeycardId, number>;
    for (const id of KEYCARD_IDS) {
      counts[id] = 0;
    }
    for (const citizen of citizens) {
      for (const id of citizen.keycards) {
        if (id in counts) counts[id] += 1;
      }
    }
    return counts;
  }, [citizens]);

  const totalIssued = useMemo(
    () => Object.values(issuedCounts).reduce((sum, n) => sum + n, 0),
    [issuedCounts]
  );

  const previewCitizen = useMemo(() => {
    if (holderMode !== 'account' || citizens.length === 0) return null;
    return (
      citizens.find((c) => c.uid === selectedCitizenUid) ?? citizens[0] ?? null
    );
  }, [holderMode, citizens, selectedCitizenUid]);

  const filteredCitizens = useMemo(() => {
    const q = citizenSearch.trim().toLowerCase();
    if (!q) return citizens;
    return citizens.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.yearGroup.toLowerCase().includes(q) ||
        c.cabinId.toLowerCase().includes(q)
    );
  }, [citizens, citizenSearch]);

  const sortedCitizens = useMemo(() => {
    return [...filteredCitizens].sort((a, b) => {
      const aHas = a.keycards.includes(selectedId) ? 1 : 0;
      const bHas = b.keycards.includes(selectedId) ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [filteredCitizens, selectedId]);

  const buildCitizenInput = (
    levelId: KeycardId,
    citizen: CitizenAccount
  ): KeycardRenderInput => ({
    levelId,
    holderName: citizen.displayName,
    holderMeta: `${citizen.cabinId} · ${citizen.yearGroup}`,
    holderSeed: `${citizen.uid}-${citizen.displayName}`,
    blank: false,
    shipName,
  });

  const buildPreviewInput = (levelId: KeycardId): KeycardRenderInput => {
    if (holderMode === 'account' && previewCitizen) {
      return buildCitizenInput(levelId, previewCitizen);
    }
    if (holderMode === 'custom') {
      const cleanName = customName.trim();
      const cleanMeta = customMeta.trim();
      return {
        levelId,
        holderName: cleanName,
        holderMeta: cleanMeta,
        holderSeed: cleanName || cleanMeta,
        blank: !cleanName && !cleanMeta,
        shipName,
      };
    }
    return {
      levelId,
      blank: true,
      shipName,
    };
  };

  const getHolderSlug = (): string => {
    if (holderMode === 'account' && previewCitizen) {
      return sanitizeFilenameSegment(previewCitizen.displayName);
    }
    if (holderMode === 'custom' && customName.trim()) {
      return sanitizeFilenameSegment(customName);
    }
    return 'blank';
  };

  const getHolderLabel = (): string => {
    if (holderMode === 'account' && previewCitizen) {
      return previewCitizen.displayName;
    }
    if (holderMode === 'custom' && customName.trim()) {
      return customName.trim();
    }
    return 'Blank Write-In';
  };

  const showNotice = (msg: string) => {
    setLocalNotice(msg);
    window.setTimeout(() => {
      setLocalNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const runExport = async (key: string, fn: () => Promise<void>) => {
    setLocalError(null);
    setLocalNotice(null);
    setExportingAction(key);
    try {
      await fn();
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Could not prepare keycard image. Please try again.'
      );
    } finally {
      setExportingAction(null);
    }
  };

  const handleDownloadSingle = () =>
    runExport('single', async () => {
      const input = buildPreviewInput(selectedId);
      const blob = await generateKeycardPng(input);
      const levelSlug = sanitizeFilenameSegment(
        `${selectedLevel.code}-${selectedLevel.zone}`
      );
      triggerBlobDownload(
        blob,
        `proanship-keycard-${levelSlug}-${getHolderSlug()}.png`
      );
      showNotice(`Downloaded ${selectedLevel.code} (${selectedLevel.zone}) PNG.`);
    });

  const handleDownloadFourSheet = () =>
    runExport('sheet-4', async () => {
      const input = buildPreviewInput(selectedId);
      const blob = await generateKeycardSheetPng(
        [input, input, input, input],
        `${shipName} · ${selectedLevel.code} ${selectedLevel.zone} (${getHolderLabel()})`
      );
      const levelSlug = sanitizeFilenameSegment(
        `${selectedLevel.code}-${selectedLevel.zone}`
      );
      triggerBlobDownload(
        blob,
        `proanship-keycards-4up-a4-${levelSlug}-${getHolderSlug()}.png`
      );
      showNotice(`Downloaded 4-card ${selectedLevel.code} A4 sheet.`);
    });

  const handleDownloadAllTen = () =>
    runExport('all-10', async () => {
      const inputs = KEYCARD_IDS.map((id) => buildPreviewInput(id));
      const blob = await generateKeycardSheetPng(
        inputs,
        `${shipName} · All 10 Keycards (${getHolderLabel()})`
      );
      triggerBlobDownload(
        blob,
        `proanship-keycards-all-10-a4-${getHolderSlug()}.png`
      );
      showNotice('Downloaded 1-page A4 sheet with all 10 keycards.');
    });

  const handleDownloadCustomSheet = () =>
    runExport('custom-sheet', async () => {
      const ordered = KEYCARD_IDS.filter((id) => sheetSelection.includes(id));
      const inputs = ordered.map((id) => buildPreviewInput(id));
      const blob = await generateKeycardSheetPng(
        inputs,
        `${shipName} · Selected Keycards (${getHolderLabel()})`
      );
      triggerBlobDownload(
        blob,
        `proanship-keycards-selected-${ordered.length}-a4-${getHolderSlug()}.png`
      );
      showNotice(`Downloaded ${ordered.length}-card A4 keycard sheet.`);
    });

  const handleDownloadForCitizen = (citizen: CitizenAccount) =>
    runExport(`citizen-${citizen.uid}`, async () => {
      const blob = await generateKeycardPng(
        buildCitizenInput(selectedId, citizen)
      );
      const levelSlug = sanitizeFilenameSegment(selectedLevel.code);
      const nameSlug = sanitizeFilenameSegment(citizen.displayName);
      triggerBlobDownload(
        blob,
        `proanship-keycard-${levelSlug}-${nameSlug}.png`
      );
    });

  const handlePrintSingle = () =>
    runExport('print-1', async () => {
      await onPrintCards(
        [buildPreviewInput(selectedId)],
        `${shipName} · ${selectedLevel.code} ${selectedLevel.zone} (${getHolderLabel()})`
      );
    });

  const handlePrintFour = () =>
    runExport('print-4', async () => {
      const input = buildPreviewInput(selectedId);
      await onPrintCards(
        [input, input, input, input],
        `${shipName} · ${selectedLevel.code} ${selectedLevel.zone} × 4 (${getHolderLabel()})`
      );
    });

  const handlePrintAllTen = () =>
    runExport('print-10', async () => {
      const inputs = KEYCARD_IDS.map((id) => buildPreviewInput(id));
      await onPrintCards(
        inputs,
        `${shipName} · All 10 Security Keycards (${getHolderLabel()})`
      );
    });

  const handlePrintCustomSheet = () =>
    runExport('print-selected', async () => {
      const ordered = KEYCARD_IDS.filter((id) => sheetSelection.includes(id));
      const inputs = ordered.map((id) => buildPreviewInput(id));
      await onPrintCards(
        inputs,
        `${shipName} · Selected Keycards (${getHolderLabel()})`
      );
    });

  const toggleSheetId = (id: KeycardId) => {
    setSheetSelection((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const activePreviewInput = buildPreviewInput(selectedId);
  const busy = Boolean(exportingAction) || printing;
  const activeError = errorMessage || localError;
  const activeSuccess = successMessage || localNotice;
  const holdersCount = issuedCounts[selectedId] ?? 0;

  return (
    <div className="space-y-8">
      {/* Studio Header */}
      <div className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
            Security Credentials · 10 Clearance Levels
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
            Ship Security Keycards
          </h2>
          <p className="text-sm text-stone-600 max-w-2xl">
            Hand out keycards straight to citizen accounts, download single PNGs
            or ready-to-print A4 sheets with safe margins (all 10 fit on one A4
            page), or print directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleDownloadAllTen()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {exportingAction === 'all-10'
                ? 'Rendering...'
                : 'Download A4 Sheet (All 10)'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void handlePrintAllTen()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {exportingAction === 'print-10' || printing
                ? 'Preparing...'
                : 'Print All 10 (1 A4 Page)'}
            </span>
          </button>
        </div>
      </div>

      {activeError && (
        <p
          role="alert"
          className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3"
        >
          {activeError}
        </p>
      )}

      {activeSuccess && (
        <p
          role="status"
          className="text-xs font-medium text-[#14532D] bg-[#F0FDF4] border border-[#14532D]/25 rounded-md px-4 py-3 inline-flex items-center gap-2 w-full"
        >
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{activeSuccess}</span>
        </p>
      )}

      {/* Main 2-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: 10-Level Selector List */}
        <div className="lg:col-span-5 bg-white border border-stone-300/90 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-700">
              Clearance Levels
            </h3>
            <span className="font-mono text-xs text-stone-500 tabular-nums">
              10 levels · {totalIssued} issued
            </span>
          </div>

          <div className="divide-y divide-stone-200">
            {KEYCARD_LEVELS.map((level) => {
              const isSelected = level.id === selectedId;
              const count = issuedCounts[level.id] ?? 0;
              return (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => setSelectedId(level.id)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#FAF6F0]'
                      : 'bg-white hover:bg-stone-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-[82px] px-2 py-1.5 rounded font-mono text-[11px] font-bold tracking-tight text-center whitespace-nowrap shrink-0 tabular-nums ${level.tw.selectorTile}`}
                    >
                      {level.code}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900 truncate">
                        {level.zone}
                      </p>
                      <p className="text-xs text-stone-500 truncate">
                        {level.id === 'LVL_ADMIN'
                          ? 'All access · Access to everything'
                          : level.scope}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono text-xs tabular-nums whitespace-nowrap ${
                        count > 0
                          ? 'font-semibold text-[#7F1D1D]'
                          : 'text-stone-400'
                      }`}
                    >
                      {count} issued
                    </span>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isSelected ? 'text-[#7F1D1D]' : 'text-stone-300'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Preview, Export & Account Hand-Out */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card Preview & Export */}
          <div className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-stone-200 pb-4">
              <div className="min-w-0">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                  {selectedLevel.code} · {selectedLevel.sectorCode}
                </p>
                <h3 className="mt-0.5 font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  {selectedLevel.zone}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-stone-600">
                  {selectedLevel.description}
                </p>
              </div>
              <span className="font-mono text-xs text-stone-500 whitespace-nowrap shrink-0 tabular-nums pt-1">
                Tier {selectedLevel.rank} of 10
              </span>
            </div>

            {/* Cardholder Mode Switch */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Cardholder on Download / Print
                </span>
                <div
                  role="group"
                  aria-label="Cardholder print mode"
                  className="inline-flex p-1 bg-stone-100 rounded-md border border-stone-200"
                >
                  {(
                    [
                      { id: 'blank', label: 'Blank (Write-in)' },
                      { id: 'custom', label: 'Custom Name' },
                      { id: 'account', label: 'From Account' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setHolderMode(mode.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                        holderMode === mode.id
                          ? 'bg-white text-stone-900 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {holderMode === 'custom' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="kc-custom-name"
                      className="block text-xs font-medium text-stone-600 mb-1"
                    >
                      Cardholder Name
                    </label>
                    <input
                      id="kc-custom-name"
                      type="text"
                      maxLength={80}
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Leave blank for write-in line"
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="kc-custom-meta"
                      className="block text-xs font-medium text-stone-600 mb-1"
                    >
                      Cabin / Year Group
                    </label>
                    <input
                      id="kc-custom-meta"
                      type="text"
                      maxLength={48}
                      value={customMeta}
                      onChange={(e) => setCustomMeta(e.target.value)}
                      placeholder="e.g., Cabin B-04 · Year 9"
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                    />
                  </div>
                </div>
              )}

              {holderMode === 'account' && (
                <div>
                  <label
                    htmlFor="kc-account-select"
                    className="block text-xs font-medium text-stone-600 mb-1"
                  >
                    Preview &amp; Export Using Citizen Account
                  </label>
                  {citizens.length > 0 ? (
                    <select
                      id="kc-account-select"
                      value={previewCitizen?.uid ?? ''}
                      onChange={(e) => setSelectedCitizenUid(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#7F1D1D]"
                    >
                      {citizens.map((c) => (
                        <option key={c.uid} value={c.uid}>
                          {c.displayName} — {c.yearGroup} · {c.cabinId} ({c.email})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-stone-500 bg-stone-50 border border-stone-200 rounded-md px-3 py-2.5">
                      No verified citizen accounts yet. Switch to Blank or Custom
                      Name to export cards.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Quiet Archival Mat */}
            <div className="bg-[#F5F2EB] border border-stone-200 rounded-lg p-5 sm:p-8 flex items-center justify-center">
              <div className="w-full max-w-[460px]">
                <KeycardVisual
                  levelId={activePreviewInput.levelId}
                  holderName={activePreviewInput.holderName}
                  holderMeta={activePreviewInput.holderMeta}
                  holderSeed={activePreviewInput.holderSeed}
                  blank={activePreviewInput.blank}
                  roundLogoUrl={logoSrc}
                  shipName={shipName}
                  size="md"
                />
              </div>
            </div>

            {/* Download & Print Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleDownloadSingle()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {exportingAction === 'single' ? 'Saving...' : 'Download PNG'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadFourSheet()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#7F1D1D] bg-[#FAF6F0] hover:bg-[#F1E9DC] border border-[#7F1D1D]/30 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {exportingAction === 'sheet-4'
                    ? 'Saving...'
                    : 'Download 4-Card A4 Sheet'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handlePrintSingle()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {exportingAction === 'print-1' ? 'Preparing...' : 'Print Card'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handlePrintFour()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-stone-900 bg-white hover:bg-stone-100 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {exportingAction === 'print-4'
                    ? 'Preparing...'
                    : 'Print 4 Copies'}
                </span>
              </button>
            </div>
          </div>

          {/* Hand Out to Citizen Accounts */}
          <div className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3.5">
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound
                  className="w-4 h-4 text-[#7F1D1D] shrink-0"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-stone-900 truncate">
                  Hand Out {selectedLevel.code} · {selectedLevel.zone}
                </h3>
              </div>
              <span className="font-mono text-xs text-stone-500 tabular-nums whitespace-nowrap">
                {holdersCount} of {citizens.length} accounts
              </span>
            </div>

            {selectedId === 'LVL_ADMIN' && (
              <p className="text-xs text-stone-700 bg-[#FAF6F0] border border-stone-200 rounded-md px-3.5 py-2.5 leading-relaxed">
                Handing out <strong className="font-mono">LVL ADMIN</strong>{' '}
                gives the citizen the in-world All Access keycard on their
                account to view, download, and print. It does{' '}
                <strong>not</strong> unlock this Private Access console, which
                stays restricted to authorized Ship Administrators.
              </p>
            )}

            {citizens.length > 5 && (
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={citizenSearch}
                  onChange={(e) => setCitizenSearch(e.target.value)}
                  placeholder="Filter citizen accounts by name, email, or year..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                />
              </div>
            )}

            {citizens.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">
                No verified citizen accounts yet. Once someone signs up and
                verifies their email under My Account, you can hand out keycards
                to them here.
              </p>
            ) : sortedCitizens.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">
                No citizen accounts match &ldquo;{citizenSearch}&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-stone-200 max-h-[340px] overflow-y-auto -mx-2 px-2">
                {sortedCitizens.map((citizen) => {
                  const hasCard = citizen.keycards.includes(selectedId);
                  const isUpdating =
                    updatingKey === `${citizen.uid}:${selectedId}`;
                  const isDownloadingThis =
                    exportingAction === `citizen-${citizen.uid}`;
                  return (
                    <div
                      key={citizen.uid}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-900 truncate">
                          {citizen.displayName}
                        </p>
                        <p className="text-xs text-stone-500 truncate tabular-nums">
                          {citizen.email} · {citizen.yearGroup} ·{' '}
                          {citizen.cabinId}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleDownloadForCitizen(citizen)}
                          disabled={busy}
                          title={`Download ${selectedLevel.code} PNG for ${citizen.displayName}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 border border-stone-200 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Download
                            className="w-3 h-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{isDownloadingThis ? '...' : 'PNG'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void onToggleCitizenKeycard(citizen, selectedId)
                          }
                          disabled={isUpdating}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                            hasCard
                              ? 'text-[#14532D] bg-[#F0FDF4] hover:bg-red-50 hover:text-red-700 border border-[#14532D]/30 hover:border-red-300'
                              : 'text-white bg-[#7F1D1D] hover:bg-[#691616]'
                          }`}
                        >
                          {hasCard ? (
                            <>
                              <UserCheck
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {isUpdating ? 'Updating...' : 'Issued · Revoke'}
                              </span>
                            </>
                          ) : (
                            <>
                              <UserPlus
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {isUpdating ? 'Issuing...' : 'Hand Out'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* All 10 Keycards Gallery & Custom Sheet Builder */}
      <div className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
              Complete Clearance Set
            </p>
            <h3 className="mt-0.5 font-display text-2xl font-semibold text-stone-900">
              All 10 Keycards Overview
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-stone-600">
              Click any card to inspect it above, or tick cards to download or
              print a custom sheet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {sheetSelection.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setSheetSelection([])}
                  className="px-3 py-2 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer whitespace-nowrap"
                >
                  Clear ({sheetSelection.length})
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadCustomSheet()}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-300 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {exportingAction === 'custom-sheet'
                      ? 'Saving...'
                      : `Download A4 Sheet (${sheetSelection.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePrintCustomSheet()}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {exportingAction === 'print-selected'
                      ? 'Preparing...'
                      : `Print Selected (${sheetSelection.length})`}
                  </span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setSheetSelection([...KEYCARD_IDS])}
                className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 border border-stone-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Select All 10
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {KEYCARD_LEVELS.map((level) => {
            const isSelected = level.id === selectedId;
            const isChecked = sheetSelection.includes(level.id);
            const count = issuedCounts[level.id] ?? 0;
            return (
              <div key={level.id} className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(level.id)}
                  className={`block w-full rounded-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D] ${
                    isSelected
                      ? 'ring-2 ring-[#7F1D1D] ring-offset-2 ring-offset-white'
                      : 'hover:opacity-95'
                  }`}
                  aria-label={`Inspect ${level.code} ${level.zone} keycard`}
                >
                  <KeycardVisual
                    levelId={level.id}
                    roundLogoUrl={logoSrc}
                    shipName={shipName}
                    size="sm"
                  />
                </button>

                <div className="flex items-center justify-between gap-2 px-0.5">
                  <label className="inline-flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSheetId(level.id)}
                      className="rounded border-stone-400 accent-[#7F1D1D] cursor-pointer"
                    />
                    <span className="font-mono text-[11px] font-medium">
                      {level.code}
                    </span>
                  </label>
                  <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                    {count} issued
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
