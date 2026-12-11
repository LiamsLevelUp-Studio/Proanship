import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Eye,
  Printer,
  RotateCcw,
} from 'lucide-react';
import {
  ContractMetadata,
  ContractRule,
  FAIR_JUSTICE_PRINCIPLES,
  ORGANIZATION_ACCOUNTABILITY,
  PLEDGE_TEXT,
  PREAMBLE_PARAGRAPHS,
} from '../data/contractData';

type CategoryFilter =
  | 'All'
  | 'Schedule & Effort'
  | 'Work & Stipend'
  | 'Rights & Conduct';

const FILTER_OPTIONS: CategoryFilter[] = [
  'All',
  'Schedule & Effort',
  'Work & Stipend',
  'Rights & Conduct',
];

interface ContractWorkbenchProps {
  metadata: ContractMetadata;
  rules: ContractRule[];
  roundLogoUrl: string | null;
  isExporting: boolean;
  exportSuccess: boolean;
  exportError: string | null;
  onChangeMetadata: (patch: Partial<ContractMetadata>) => void;
  onUpdateRule: (
    ruleNumber: number,
    field: keyof Pick<
      ContractRule,
      'title' | 'clause' | 'firstOffense' | 'repeatOffense'
    >,
    value: string
  ) => void;
  onResetAll: () => void;
  onDownloadWord: () => void;
}

export const ContractWorkbench: React.FC<ContractWorkbenchProps> = ({
  metadata,
  rules,
  roundLogoUrl,
  isExporting,
  exportSuccess,
  exportError,
  onChangeMetadata,
  onUpdateRule,
  onResetAll,
  onDownloadWord,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');

  const visibleRules = useMemo(() => {
    if (categoryFilter === 'All') return rules;
    return rules.filter((r) => r.category === categoryFilter);
  }, [rules, categoryFilter]);

  const formatRuleIndex = (n: number) => String(n).padStart(2, '0');

  return (
    <section
      id="contract"
      className="py-16 sm:py-24 border-t border-stone-300/80"
    >
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 no-print">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
            Official Charter Document · Single-Page Word Export
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 text-balance">
            The Proanship Citizen Social Contract
          </h2>
          <p className="mt-3 text-base leading-relaxed text-stone-700">
            Customize project author details or fine-tune any rule below, then
            download the formatted 1-page Microsoft Word (.docx) contract with the
            round Proanship seal.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row items-start gap-8">
          {/* Left Utility Sidebar */}
          <aside className="no-print w-full lg:w-[320px] shrink-0 lg:sticky lg:top-24 space-y-6">
            <div className="bg-white border border-stone-300/80 rounded-lg p-6 space-y-5">
              <div>
                <h3 className="font-display text-2xl font-semibold text-stone-900">
                  Word Contract Setup
                </h3>
                <p className="mt-1 text-sm text-stone-600 leading-relaxed">
                  Synced with your Citizen Cabin Card and formatted to fit
                  cleanly on 1 single page in Word.
                </p>
              </div>

              {/* Mode Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-md border border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    !isEditing
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Read Charter</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    isEditing
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Customize Rules</span>
                </button>
              </div>

              <div className="border-t border-stone-200 pt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="author-name"
                    className="block text-xs font-semibold text-stone-700 mb-1"
                  >
                    Your Name (Project Author)
                  </label>
                  <input
                    id="author-name"
                    type="text"
                    value={metadata.authorName}
                    onChange={(e) =>
                      onChangeMetadata({ authorName: e.target.value })
                    }
                    placeholder="Optional (e.g., Antonio Biffarini)"
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="class-title"
                    className="block text-xs font-semibold text-stone-700 mb-1"
                  >
                    Class / Project Header
                  </label>
                  <input
                    id="class-title"
                    type="text"
                    value={metadata.classTitle}
                    onChange={(e) =>
                      onChangeMetadata({ classTitle: e.target.value })
                    }
                    placeholder="English Literature & Composition"
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="effective-date"
                    className="block text-xs font-semibold text-stone-700 mb-1"
                  >
                    Mission Timestamp
                  </label>
                  <input
                    id="effective-date"
                    type="text"
                    value={metadata.effectiveDate}
                    onChange={(e) =>
                      onChangeMetadata({ effectiveDate: e.target.value })
                    }
                    placeholder="Launch Year 001"
                    className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#7F1D1D]"
                  />
                </div>
              </div>

              {exportError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                >
                  {exportError}
                </p>
              )}

              <div className="border-t border-stone-200 pt-4 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onDownloadWord}
                  disabled={isExporting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {exportSuccess ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Word Saved (.docx)</span>
                    </>
                  ) : (
                    <>
                      <Download
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {isExporting
                          ? 'Building Word Document...'
                          : 'Download Word (.docx)'}
                      </span>
                    </>
                  )}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Print / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetAll}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Reset Text</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>

          {/* Archival Contract Sheet */}
          <article
            aria-label="Proanship 150-Year Citizen Social Contract"
            className="flex-1 min-w-0 w-full bg-white border border-stone-300/90 shadow-sm px-6 sm:px-14 py-10 sm:py-14 print-sheet"
          >
            {/* Header Seal & Masthead */}
            <header className="text-center pb-8 border-b-2 border-[#7F1D1D]/80">
              <div className="mx-auto w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden flex items-center justify-center bg-white">
                {roundLogoUrl ? (
                  <img
                    src={roundLogoUrl}
                    alt="Proanship Fix The World official circular seal"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-full"
                  />
                ) : (
                  <div className="w-full h-full rounded-full border-2 border-[#7F1D1D] flex items-center justify-center p-2 bg-white">
                    <img
                      src={`${import.meta.env.BASE_URL}assets/aistudio/Proanship_logo_c2158fc1.png`}
                      alt="Proanship Fix The World circular emblem"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-full"
                    />
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wider text-stone-500 uppercase">
                <span>{metadata.voyageYears}-Year Voyage Charter</span>
                <span aria-hidden="true">·</span>
                <span>{metadata.effectiveDate || 'Launch Year 001'}</span>
                {metadata.classTitle.trim() && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{metadata.classTitle.trim()}</span>
                  </>
                )}
                {metadata.authorName.trim() && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Prepared by {metadata.authorName.trim()}</span>
                  </>
                )}
              </div>

              <h3 className="mt-3 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 text-balance">
                {metadata.shipName} Citizen Social Contract
              </h3>

              <p className="mt-2 font-display text-lg sm:text-xl italic text-[#7F1D1D]">
                Official {metadata.voyageYears}-Year Interstellar Covenant — “
                {metadata.motto}”
              </p>
            </header>

            {/* Article I: Preamble */}
            <section className="mt-10 max-w-2xl mx-auto">
              <div className="border-b border-stone-200 pb-2 mb-5">
                <h4 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  Article I. Mission Purpose &amp; Covenant Preamble
                </h4>
              </div>

              <div className="space-y-4 text-[15.5px] leading-[1.75] text-stone-800">
                {PREAMBLE_PARAGRAPHS.map((paragraph, index) => (
                  <p
                    key={index}
                    className={
                      index === 0
                        ? 'first-letter:text-5xl first-letter:font-display first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#7F1D1D]'
                        : ''
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>

            {/* Article II: The Ten Rules */}
            <section id="ten-rules" className="mt-14 max-w-2xl mx-auto">
              <div className="border-b border-stone-200 pb-3 mb-5">
                <h4 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  Article II. The Ten Rules &amp; Fair Consequences
                </h4>
                <p className="mt-1 text-sm text-stone-600">
                  Binding on all citizens aboard {metadata.shipName} for the
                  duration of the {metadata.voyageYears}-year journey.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter rules by category"
                className="no-print flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-md border border-stone-200 mb-6"
              >
                {FILTER_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={categoryFilter === option}
                    onClick={() => setCategoryFilter(option)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      categoryFilter === option
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {option === 'All' ? 'All 10 Rules' : option}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-stone-200">
                {visibleRules.map((rule) => (
                  <div key={rule.number} className="py-6 first:pt-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-sm font-medium text-[#7F1D1D] tabular-nums">
                          {formatRuleIndex(rule.number)}.
                        </span>
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label={`Rule ${rule.number} title`}
                            value={rule.title}
                            onChange={(e) =>
                              onUpdateRule(rule.number, 'title', e.target.value)
                            }
                            className="font-display text-xl font-semibold text-stone-900 bg-stone-50 border border-stone-300 rounded px-2 py-0.5 focus:outline-none focus:border-[#7F1D1D]"
                          />
                        ) : (
                          <h5 className="font-display text-xl sm:text-2xl font-semibold text-stone-900">
                            {rule.title}
                          </h5>
                        )}
                      </div>

                      <div className="text-xs text-stone-500 flex items-center gap-2">
                        <span>{rule.category}</span>
                        {rule.organizationApplies && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#7F1D1D]">
                              Applies to Organizations
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <textarea
                        rows={2}
                        aria-label={`Rule ${rule.number} clause`}
                        value={rule.clause}
                        onChange={(e) =>
                          onUpdateRule(rule.number, 'clause', e.target.value)
                        }
                        className="mt-3 w-full text-sm leading-relaxed text-stone-800 bg-stone-50 border border-stone-300 rounded-md p-2.5 focus:outline-none focus:border-[#7F1D1D]"
                      />
                    ) : (
                      <p className="mt-2.5 text-[15px] leading-[1.7] text-stone-800">
                        {rule.clause}
                      </p>
                    )}

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-stone-100">
                      <div>
                        <p className="text-xs font-semibold tracking-wide uppercase text-[#7F1D1D]">
                          Fair First Response
                        </p>
                        {isEditing ? (
                          <textarea
                            rows={2}
                            aria-label={`Rule ${rule.number} first offense`}
                            value={rule.firstOffense}
                            onChange={(e) =>
                              onUpdateRule(
                                rule.number,
                                'firstOffense',
                                e.target.value
                              )
                            }
                            className="mt-1 w-full text-xs leading-relaxed text-stone-700 bg-stone-50 border border-stone-300 rounded p-2 focus:outline-none focus:border-[#7F1D1D]"
                          />
                        ) : (
                          <p className="mt-1 text-sm leading-relaxed text-stone-600">
                            {rule.firstOffense}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-semibold tracking-wide uppercase text-stone-700">
                          Repeated Violation
                        </p>
                        {isEditing ? (
                          <textarea
                            rows={2}
                            aria-label={`Rule ${rule.number} repeat offense`}
                            value={rule.repeatOffense}
                            onChange={(e) =>
                              onUpdateRule(
                                rule.number,
                                'repeatOffense',
                                e.target.value
                              )
                            }
                            className="mt-1 w-full text-xs leading-relaxed text-stone-700 bg-stone-50 border border-stone-300 rounded p-2 focus:outline-none focus:border-[#7F1D1D]"
                          />
                        ) : (
                          <p className="mt-1 text-sm leading-relaxed text-stone-600">
                            {rule.repeatOffense}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Article III: School & Work Organization Accountability */}
            <section className="mt-12 max-w-2xl mx-auto">
              <div className="bg-[#FAF6F0] border border-[#7F1D1D]/30 rounded-md p-6 sm:p-8">
                <h4 className="font-display text-2xl font-semibold text-[#7F1D1D]">
                  Article III. {ORGANIZATION_ACCOUNTABILITY.title}
                </h4>
                <p className="mt-2.5 text-[15px] leading-[1.7] text-stone-800">
                  {ORGANIZATION_ACCOUNTABILITY.summary}
                </p>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#7F1D1D]/15">
                  <div>
                    <h5 className="text-sm font-semibold text-stone-900">
                      01. {ORGANIZATION_ACCOUNTABILITY.firstTierTitle}
                    </h5>
                    <p className="mt-1.5 text-sm leading-relaxed text-stone-700">
                      {ORGANIZATION_ACCOUNTABILITY.firstTierBody}
                    </p>
                  </div>

                  <div>
                    <h5 className="text-sm font-semibold text-[#7F1D1D]">
                      02. {ORGANIZATION_ACCOUNTABILITY.secondTierTitle}
                    </h5>
                    <p className="mt-1.5 text-sm leading-relaxed text-stone-700">
                      {ORGANIZATION_ACCOUNTABILITY.secondTierBody}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Article IV: Fair & Restorative Justice Schedule */}
            <section id="fair-justice" className="mt-14 max-w-2xl mx-auto">
              <h4 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 border-b border-stone-200 pb-2">
                Article IV. Fair &amp; Restorative Justice Framework
              </h4>

              <ul className="mt-5 space-y-3 text-[15px] leading-[1.7] text-stone-800">
                {FAIR_JUSTICE_PRINCIPLES.map((principle, idx) => {
                  const [head, ...rest] = principle.split(': ');
                  return (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="font-mono text-xs font-medium text-[#7F1D1D] mt-1.5 tabular-nums shrink-0">
                        0{idx + 1}
                      </span>
                      <span>
                        <strong className="font-semibold text-stone-900">
                          {head}:
                        </strong>{' '}
                        {rest.join(': ')}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Article V: Signatures */}
            <section id="signatures" className="mt-14 max-w-2xl mx-auto">
              <h4 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 border-b border-stone-200 pb-2">
                Article V. Citizen Affirmation &amp; Signatures
              </h4>

              <p className="mt-4 text-[15px] leading-[1.75] text-stone-800 italic font-display text-lg">
                “{PLEDGE_TEXT}”
              </p>

              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 border border-stone-300 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-stone-300">
                <div className="divide-y divide-stone-300">
                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Citizen Full Legal Name (Printed)
                    </p>
                    <p className="mt-5 text-sm font-medium text-stone-900 border-b border-stone-400 pb-1 min-h-6">
                      {!metadata.keepSignatureBlankInWord &&
                      metadata.citizenName.trim()
                        ? metadata.citizenName.trim()
                        : '\u00A0'}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Citizen Signature
                    </p>
                    <p className="mt-5 font-display text-lg italic text-stone-900 border-b border-stone-400 pb-1 min-h-7">
                      {!metadata.keepSignatureBlankInWord &&
                      metadata.citizenName.trim()
                        ? metadata.citizenName.trim()
                        : '\u00A0'}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Ship Authority / Ombuds Witness
                    </p>
                    <p className="mt-5 text-sm text-stone-800 border-b border-stone-400 pb-1 min-h-6">
                      {metadata.authorName.trim()
                        ? `${metadata.authorName.trim()} (Charter Witness)`
                        : '\u00A0'}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-stone-300">
                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Role &amp; Cabin / Deck Assignment
                    </p>
                    <p className="mt-5 text-sm font-medium text-stone-900 border-b border-stone-400 pb-1 min-h-6">
                      {!metadata.keepSignatureBlankInWord &&
                      (metadata.citizenName.trim() || metadata.cabinId.trim())
                        ? [
                            metadata.citizenRole.trim() || 'Student & Citizen',
                            metadata.cabinId.trim(),
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : '\u00A0'}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Date Signed (Ship Standard Time)
                    </p>
                    <p className="mt-5 text-sm text-stone-900 border-b border-stone-400 pb-1 min-h-7">
                      {'\u00A0'}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Charter Verification Seal
                    </p>
                    <p className="mt-5 font-mono text-xs text-[#7F1D1D] tracking-wide pb-1 min-h-6">
                      {metadata.shipName} · {metadata.voyageYears}-YEAR VOYAGE
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </article>
        </div>
      </div>
    </section>
  );
};
