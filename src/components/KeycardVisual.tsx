import React, { useMemo } from 'react';
import {
  buildBarcodeBars,
  buildKeycardSerial,
  getKeycardLevel,
  type KeycardId,
} from '../data/keycards';

interface KeycardVisualProps {
  levelId: KeycardId;
  holderName?: string;
  holderMeta?: string;
  holderSeed?: string;
  blank?: boolean;
  roundLogoUrl: string;
  shipName?: string;
  size?: 'md' | 'sm';
  className?: string;
}

function SmartChipSvg({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 60 44"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1"
        y="1"
        width="58"
        height="42"
        rx="7"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <line x1="19" y1="1" x2="19" y2="43" stroke="currentColor" strokeWidth="1.4" />
      <line x1="41" y1="1" x2="41" y2="43" stroke="currentColor" strokeWidth="1.4" />
      <line x1="1" y1="15" x2="19" y2="15" stroke="currentColor" strokeWidth="1.4" />
      <line x1="1" y1="29" x2="19" y2="29" stroke="currentColor" strokeWidth="1.4" />
      <line x1="41" y1="15" x2="59" y2="15" stroke="currentColor" strokeWidth="1.4" />
      <line x1="41" y1="29" x2="59" y2="29" stroke="currentColor" strokeWidth="1.4" />
      <line x1="19" y1="22" x2="41" y2="22" stroke="currentColor" strokeWidth="1.4" />
      <rect
        x="23"
        y="12"
        width="14"
        height="20"
        rx="2.5"
        fill="currentColor"
        fillOpacity="0.38"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function ContactlessSvg({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M5 11.5C7.6 13.8 7.6 18.2 5 20.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M10.5 7.5C15.2 12 15.2 20 10.5 24.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16 3.5C22.8 10.2 22.8 21.8 16 28.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const KeycardVisual: React.FC<KeycardVisualProps> = ({
  levelId,
  holderName,
  holderMeta,
  holderSeed,
  blank = false,
  roundLogoUrl,
  shipName = 'PROANSHIP',
  size = 'md',
  className = '',
}) => {
  const level = getKeycardLevel(levelId);
  const tw = level.tw;

  const serial = useMemo(
    () => buildKeycardSerial(levelId, holderSeed || holderName, blank),
    [levelId, holderSeed, holderName, blank]
  );

  const barcodeLayout = useMemo(() => {
    const bars = buildBarcodeBars(serial);
    const rects: { x: number; w: number }[] = [];
    let cursor = 0;
    for (const width of bars) {
      rects.push({ x: cursor, w: width });
      cursor += width + 1;
    }
    return { rects, totalWidth: Math.max(1, cursor - 1) };
  }, [serial]);

  const displayHolder = !blank ? (holderName ?? '').trim() : '';
  const displayMeta = !blank ? (holderMeta ?? '').trim() : '';

  if (size === 'sm') {
    return (
      <div
        className={`relative min-h-[128px] sm:min-h-0 aspect-[1050/660] w-full overflow-hidden rounded-lg border-2 ${tw.cardBg} ${tw.borderOuter} flex flex-col select-none text-left ${className}`}
      >
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 ${tw.headerBg}`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {roundLogoUrl ? (
              <img
                src={roundLogoUrl}
                alt=""
                className="w-5 h-5 rounded-full object-cover shrink-0 bg-white"
              />
            ) : (
              <span className="w-5 h-5 rounded-full bg-white/90 shrink-0" />
            )}
            <span
              className={`font-mono text-[9px] font-semibold tracking-wider truncate ${tw.headerSubtext}`}
            >
              {shipName.toUpperCase()}
            </span>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold tracking-tight whitespace-nowrap shrink-0 tabular-nums ${tw.levelChip}`}
          >
            {level.code}
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-between px-3 py-2.5 min-h-0">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p
                className={`font-display text-lg font-bold leading-tight truncate ${tw.titleText}`}
              >
                {level.zone}
              </p>
              <p className={`text-[11px] leading-snug truncate mt-0.5 ${tw.bodyText}`}>
                {level.scope}
              </p>
            </div>
            <SmartChipSvg className={`w-6 h-4 shrink-0 mt-0.5 ${tw.chipClass}`} />
          </div>

          <div className="space-y-1.5">
            <div className="grid grid-cols-10 gap-0.5">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1 rounded-[1px] ${
                    idx < level.rank ? tw.tierActive : tw.tierInactive
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-mono text-[9px] uppercase tracking-wider truncate ${tw.footerText}`}
              >
                {level.id === 'LVL_ADMIN' ? 'All Access' : `Tier ${level.rank}/10`}
              </span>
              <span
                className={`font-mono text-[9px] tabular-nums shrink-0 ${tw.footerText}`}
              >
                {level.shortCode}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative min-h-[238px] sm:min-h-0 aspect-[1050/660] w-full overflow-hidden rounded-xl border-2 shadow-sm ${tw.cardBg} ${tw.borderOuter} flex flex-col select-none text-left ${className}`}
    >
      {/* Subtle archival inner frame */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-1.5 rounded-lg border ${tw.borderInner} z-10`}
      />

      {/* Header Band */}
      <div
        className={`relative flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-3 ${tw.headerBg} border-b ${
          level.id === 'LVL_ADMIN' ? 'border-[#E5C158]' : tw.borderInner
        }`}
      >
        {/* Lanyard slot guide */}
        <span
          aria-hidden="true"
          className="absolute top-1.5 left-1/2 -translate-x-1/2 w-12 h-1.5 rounded-full border border-white/30"
        />

        <div className="flex items-center gap-3 min-w-0">
          {roundLogoUrl ? (
            <img
              src={roundLogoUrl}
              alt="Proanship seal"
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover shrink-0 bg-white ring-1 ring-white/50"
            />
          ) : (
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/90 shrink-0" />
          )}
          <div className="min-w-0">
            <p
              className={`font-mono text-[9px] sm:text-[10px] font-semibold tracking-[0.14em] uppercase truncate ${tw.headerSubtext}`}
            >
              Security Keycard
            </p>
            <p
              className={`font-display text-lg sm:text-xl font-bold leading-none tracking-wide truncate mt-0.5 ${tw.headerText}`}
            >
              {shipName.toUpperCase()}
            </p>
            <p
              className={`font-mono text-[9px] sm:text-[10px] tracking-wider uppercase truncate mt-1 ${tw.headerSubtext}`}
            >
              {level.sectorCode}
            </p>
          </div>
        </div>

        <div
          className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-md font-mono text-xs sm:text-sm font-bold tracking-tight whitespace-nowrap shrink-0 tabular-nums ${tw.levelChip}`}
        >
          {level.code}
        </div>
      </div>

      {/* Main Card Body */}
      <div className="flex-1 flex flex-col justify-between px-4 sm:px-5 py-3 sm:py-3.5 min-h-0">
        {/* Authority Zone & Smart Chip */}
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1">
            <p
              className={`font-mono text-[9px] sm:text-[10px] font-bold tracking-[0.14em] uppercase ${tw.labelText}`}
            >
              {level.id === 'LVL_ADMIN' ? 'Master Clearance' : 'Authorized Zone'}
            </p>
            <h3
              className={`font-display text-2xl sm:text-3xl font-bold leading-tight truncate mt-0.5 ${tw.titleText}`}
            >
              {level.zone}
            </h3>
            <p
              className={`text-[11px] sm:text-xs leading-snug line-clamp-2 mt-1 ${tw.bodyText}`}
            >
              {level.description}
            </p>
          </div>

          <div className="flex flex-col items-end shrink-0 pt-0.5">
            <div className="flex items-center gap-1.5">
              <SmartChipSvg
                className={`w-10 h-7 sm:w-12 sm:h-9 ${tw.chipClass}`}
              />
              <ContactlessSvg className={`w-3.5 h-5 sm:w-4 sm:h-6 ${tw.labelText}`} />
            </div>
            <p
              className={`font-mono text-[8px] sm:text-[9px] uppercase tracking-wider text-right mt-2 max-w-[120px] truncate ${tw.footerText}`}
            >
              {level.deckHint}
            </p>
          </div>
        </div>

        {/* Cardholder Strip */}
        <div
          className={`grid grid-cols-12 gap-3 sm:gap-4 pt-2 border-t ${tw.divider}`}
        >
          <div className="col-span-7 min-w-0">
            <p
              className={`font-mono text-[8px] sm:text-[9px] font-bold tracking-[0.14em] uppercase ${tw.labelText}`}
            >
              Cardholder
            </p>
            <div
              className={`h-5 sm:h-6 flex items-end border-b pb-0.5 ${
                displayHolder ? tw.divider : tw.writeLine
              }`}
            >
              {displayHolder ? (
                <span
                  className={`font-display text-sm sm:text-base font-bold leading-none truncate ${tw.titleText}`}
                >
                  {displayHolder}
                </span>
              ) : (
                <span className="sr-only">Write-in cardholder name</span>
              )}
            </div>
          </div>

          <div className="col-span-5 min-w-0">
            <p
              className={`font-mono text-[8px] sm:text-[9px] font-bold tracking-[0.14em] uppercase ${tw.labelText}`}
            >
              Cabin / Year
            </p>
            <div
              className={`h-5 sm:h-6 flex items-end border-b pb-0.5 ${
                displayMeta ? tw.divider : tw.writeLine
              }`}
            >
              {displayMeta ? (
                <span
                  className={`font-mono text-[10px] sm:text-[11px] font-semibold leading-none truncate tabular-nums ${tw.titleText}`}
                >
                  {displayMeta}
                </span>
              ) : (
                <span className="sr-only">Write-in cabin and year group</span>
              )}
            </div>
          </div>
        </div>

        {/* Footer: 10-Segment Clearance Tier + Serial Barcode */}
        <div
          className={`flex items-end justify-between gap-3 pt-2 border-t ${tw.divider}`}
        >
          <div className="min-w-0 flex-1 max-w-[56%]">
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 sm:h-2 rounded-[2px] ${
                    idx < level.rank ? tw.tierActive : tw.tierInactive
                  }`}
                />
              ))}
            </div>
            <p
              className={`font-mono text-[8px] sm:text-[9px] font-semibold uppercase tracking-wider truncate mt-1 tabular-nums ${tw.footerText}`}
            >
              {level.id === 'LVL_ADMIN'
                ? 'Tier 10 of 10 · All Access'
                : `Tier ${level.rank} of 10 · ${level.scope}`}
            </p>
          </div>

          <div className="flex flex-col items-end shrink-0">
            <svg
              viewBox={`0 0 ${barcodeLayout.totalWidth} 16`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className={`w-24 sm:w-32 h-3.5 sm:h-4 ${tw.barcodeClass}`}
            >
              {barcodeLayout.rects.map((bar, idx) => (
                <rect
                  key={idx}
                  x={bar.x}
                  y={0}
                  width={bar.w}
                  height={16}
                  fill="currentColor"
                />
              ))}
            </svg>
            <span
              className={`font-mono text-[8px] sm:text-[9px] font-semibold tracking-wider mt-0.5 tabular-nums ${tw.footerText}`}
            >
              {serial}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
