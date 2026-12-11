import React, { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  DEFAULT_RULES,
  FAIR_JUSTICE_PRINCIPLES,
  ORGANIZATION_ACCOUNTABILITY,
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

export const RulesExplainerSection: React.FC = () => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');

  const visibleRules = useMemo(() => {
    if (categoryFilter === 'All') return DEFAULT_RULES;
    return DEFAULT_RULES.filter((rule) => rule.category === categoryFilter);
  }, [categoryFilter]);

  const formatRuleNumber = (num: number) => String(num).padStart(2, '0');

  return (
    <section
      id="rules"
      className="py-16 sm:py-24 border-t border-stone-300/80 bg-[#EFECE3]/60"
    >
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 space-y-12">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
              The Ten Rules · Complete Guide
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 text-balance">
              Every Rule Explained &amp; What Happens If Broken
            </h2>
            <p className="mt-3 text-base leading-relaxed text-stone-700">
              Every passenger aboard Proanship agrees to follow these ten rules
              for the 150-year journey. Each rule pairs clear expectations with
              fair, constructive consequences designed to teach and restore—never
              to destroy lives.
            </p>
          </div>

          {/* Interactive Category Filter */}
          <div
            role="tablist"
            aria-label="Filter rules by category"
            className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-md border border-stone-300/90 shrink-0 self-start lg:self-end"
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
                    ? 'bg-[#7F1D1D] text-white'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                {option === 'All' ? 'All 10 Rules' : option}
              </button>
            ))}
          </div>
        </div>

        {/* Boarding Contract Warning */}
        <div
          role="note"
          aria-label="Boarding contract requirement"
          className="bg-[#FAF6F0] border border-[#7F1D1D]/45 rounded-lg p-5 sm:p-6 flex items-start gap-4"
        >
          <AlertTriangle
            className="w-5 h-5 text-[#7F1D1D] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#7F1D1D]">
              Boarding Notice · Mandatory Contract Signature
            </h3>
            <p className="mt-1.5 text-sm sm:text-[15px] leading-relaxed text-stone-800">
              Please note: every passenger will have to sign the official{' '}
              <strong>Proanship Citizen Social Contract</strong> when it is time
              to board the ship—confirming that you agree to follow all ten
              rules and accept the fair consequences if any rule is broken.
            </p>
          </div>
        </div>

        {/* Numbered 10-Rule Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {visibleRules.map((rule) => (
            <article
              key={rule.number}
              className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-3">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-sm font-semibold text-[#7F1D1D] tabular-nums">
                      {formatRuleNumber(rule.number)}.
                    </span>
                    <h3 className="font-display text-2xl font-semibold text-stone-900">
                      {rule.title}
                    </h3>
                  </div>

                  <p className="text-xs text-stone-500">
                    <span>{rule.category}</span>
                    {rule.organizationApplies && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-semibold text-[#7F1D1D]">
                          Binds Organizations
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <p className="mt-4 text-[15.5px] font-medium leading-relaxed text-stone-900">
                  {rule.clause}
                </p>

                {rule.whyItMatters && (
                  <div className="mt-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Why This Rule Exists
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-stone-700">
                      {rule.whyItMatters}
                    </p>
                  </div>
                )}
              </div>

              {/* Consequence Breakdown */}
              <div className="pt-4 border-t border-stone-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                      Fair First Response
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-stone-700">
                      {rule.firstOffense}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                      If Repeated
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-stone-700">
                      {rule.repeatOffense}
                    </p>
                  </div>
                </div>

                {rule.organizationPenaltyNote && (
                  <div className="bg-[#FAF6F0] border border-[#7F1D1D]/25 rounded-md p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                      School &amp; Work Organization Penalty
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-800">
                      {rule.organizationPenaltyNote}
                    </p>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* Fair Justice & Organization Summary Footer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 bg-[#FAF6F0] border border-[#7F1D1D]/30 rounded-lg p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
                Institutional Safeguard
              </p>
              <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                {ORGANIZATION_ACCOUNTABILITY.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-stone-700">
                {ORGANIZATION_ACCOUNTABILITY.summary}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-[#7F1D1D]/15 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-stone-900">
                  01. {ORGANIZATION_ACCOUNTABILITY.firstTierTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  {ORGANIZATION_ACCOUNTABILITY.firstTierBody}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#7F1D1D]">
                  02. {ORGANIZATION_ACCOUNTABILITY.secondTierTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  {ORGANIZATION_ACCOUNTABILITY.secondTierBody}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
              How Punishments Stay Fair &amp; Good
            </p>
            <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-stone-900">
              Three Guarantees of Fair Justice
            </h3>
            <ul className="mt-4 divide-y divide-stone-200">
              {FAIR_JUSTICE_PRINCIPLES.map((principle, idx) => {
                const [title, ...rest] = principle.split(': ');
                return (
                  <li key={idx} className="py-3 first:pt-1 last:pb-0">
                    <p className="text-sm font-semibold text-stone-900">
                      <span className="font-mono text-xs text-[#7F1D1D] mr-2 tabular-nums">
                        0{idx + 1}.
                      </span>
                      {title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-stone-600">
                      {rest.join(': ')}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
