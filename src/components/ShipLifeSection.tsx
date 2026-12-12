import React, { useState } from 'react';
import { Compass } from 'lucide-react';
import { CRISIS_BACKGROUND, VOYAGE_TIMELINE } from '../data/contractData';
import biodomeSchoolImg from '../assets/images/proanship_biodome_school_1797028868498.jpg';
import commonsHabitatImg from '../assets/images/proanship_commons_habitat_1797028867358.jpg';

interface GradeTier {
  grade: string;
  range: string;
  monthlyCredits: number;
  standing: string;
  note: string;
}

const GRADE_TIERS: GradeTier[] = [
  {
    grade: '8 – 9',
    range: 'Exceptional GCSE Band (9+, 9, 8+)',
    monthlyCredits: 2400,
    standing: 'Honours Flight Path Stipend',
    note: 'Highest living allowance plus priority access to specialty workshops, research labs, and observatory slots.',
  },
  {
    grade: '6 – 7',
    range: 'High Merit GCSE Band (7+, 7, 6)',
    monthlyCredits: 1950,
    standing: 'Upper Merit Stipend',
    note: 'Comfortable living allowance supporting full personal recreation, hobbies, and creative academy projects.',
  },
  {
    grade: '4 – 5',
    range: 'Strong & Standard Pass (5+, 5, 4)',
    monthlyCredits: 1550,
    standing: 'Standard Citizen Stipend',
    note: 'Full baseline allowance covering personal supplies, social commons, and evening recreation across the ship.',
  },
  {
    grade: '1 – 3',
    range: 'Developing Band (3+, 2, 1)',
    monthlyCredits: 1250,
    standing: 'Guided Support Stipend',
    note: 'Covers everyday personal needs while pairing the student with supportive tutoring to climb their flight path.',
  },
];

export const ShipLifeSection: React.FC = () => {
  const [selectedGrade, setSelectedGrade] = useState<string>('8 – 9');
  const [isEmployed, setIsEmployed] = useState<boolean>(false);
  const [schoolImgFailed, setSchoolImgFailed] = useState(false);
  const [commonsImgFailed, setCommonsImgFailed] = useState(false);

  const activeTier =
    GRADE_TIERS.find((t) => t.grade === selectedGrade) ?? GRADE_TIERS[0];

  return (
    <section
      id="life-aboard"
      className="py-16 sm:py-24 border-t border-stone-300/80"
    >
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 space-y-20">
        {/* Crisis Backstory & 150-Year Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
              {CRISIS_BACKGROUND.kicker}
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 text-balance">
              {CRISIS_BACKGROUND.heading}
            </h2>
            <div className="space-y-4 pt-1 text-base leading-relaxed text-stone-700">
              {CRISIS_BACKGROUND.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-stone-300/90 rounded-lg divide-y divide-stone-200">
            {VOYAGE_TIMELINE.map((phase) => (
              <div key={phase.era} className="p-6">
                <p className="font-mono text-xs font-semibold text-[#7F1D1D] tabular-nums">
                  {phase.era}
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                  {phase.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-700">
                  {phase.summary}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 01. Protected Schedule & Free-Dress Academy */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] bg-stone-200 border border-stone-300 rounded-lg overflow-hidden relative">
              {!schoolImgFailed ? (
                <img
                  src={biodomeSchoolImg}
                  alt="Students in casual clothing studying inside the sunlit Proanship botanical academy"
                  referrerPolicy="no-referrer"
                  onError={() => setSchoolImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[320px] bg-gradient-to-br from-stone-200 to-stone-300 flex flex-col items-center justify-center p-8 text-center">
                  <Compass
                    className="w-10 h-10 text-[#7F1D1D] mb-3"
                    aria-hidden="true"
                  />
                  <p className="font-display text-xl font-semibold text-stone-800">
                    Proanship Orbital Academy Deck
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="font-mono text-xs font-medium text-[#7F1D1D] tabular-nums">
              01. Schedule, Education &amp; Expression
            </p>
            <h3 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-stone-900 text-balance">
              10:00 AM Start, 5:00 PM Home, and Freedom to Wear What You Want
            </h3>
            <p className="mt-3 text-[15.5px] leading-[1.75] text-stone-700">
              No citizen is forced into dawn shifts or endless overtime. Classes
              and work begin at the <strong>10:00 AM</strong> deadline and stop
              promptly at <strong>5:00 PM (17:00)</strong> so everyone returns home
              for rest and family life.
            </p>

            <dl className="mt-6 divide-y divide-stone-200 border-t border-b border-stone-200">
              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Rules 1 &amp; 2
                </dt>
                <dd className="sm:col-span-2 text-sm text-stone-800 tabular-nums">
                  10:00 AM arrival deadline and strict 17:00 (5:00 PM) dismissal
                  for every school and workplace.
                </dd>
              </div>
              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Rules 3 &amp; 4
                </dt>
                <dd className="sm:col-span-2 text-sm text-stone-800">
                  Working is a free choice, while attending school and giving your
                  genuine hardest effort are shared duties.
                </dd>
              </div>
              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Rule 9
                </dt>
                <dd className="sm:col-span-2 text-sm text-stone-800">
                  Students may show up to school in whatever clothing they choose—no
                  restrictive uniforms or dress policing.
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* 02. Interactive Grade-Based Stipend Explorer (Rule 5) */}
        <div className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-xs font-medium text-[#7F1D1D] tabular-nums">
                02. Economic Fairness · Rule 5
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 text-balance">
                English 9–1 Grade Stipend Calculator
              </h3>
              <p className="text-sm leading-relaxed text-stone-700">
                Because working is optional while schooling (Years 7–13) is
                mandatory, anyone without a job receives a monthly credit
                allowance until they choose employment—scaled fairly by their
                English 9–1 flight-path grades.
              </p>

              <div className="pt-2 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Select Citizen Status
                </p>
                <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-md border border-stone-200">
                  <button
                    type="button"
                    onClick={() => setIsEmployed(false)}
                    className={`px-3 py-2 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      !isEmployed
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Student (No Job Yet)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEmployed(true)}
                    className={`px-3 py-2 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      isEmployed
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Employed Worker
                  </button>
                </div>

                {!isEmployed && (
                  <div className="pt-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                      Select GCSE 9–1 Grade Band
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {GRADE_TIERS.map((tier) => (
                        <button
                          key={tier.grade}
                          type="button"
                          onClick={() => setSelectedGrade(tier.grade)}
                          className={`py-2.5 text-sm font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                            selectedGrade === tier.grade
                              ? 'bg-[#7F1D1D] text-white border-[#7F1D1D]'
                              : 'bg-[#FAF9F6] text-stone-800 border-stone-300 hover:border-[#7F1D1D]/50'
                          }`}
                        >
                          {tier.grade}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#FAF6F0] border border-stone-200 rounded-md p-6 sm:p-8">
              {isEmployed ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-300/70 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        Compensation Mode
                      </p>
                      <p className="mt-1 font-display text-2xl font-semibold text-stone-900">
                        Direct Shipboard Salary
                      </p>
                    </div>
                    <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#7F1D1D] tabular-nums">
                      2,800+ Credits / mo
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed text-stone-700">
                    Employed citizens earn full occupational wages for their
                    chosen shipboard role (10:00 AM to 5:00 PM) while continuing
                    their mandatory classes. Because they hold a job, their
                    student stipend transitions to earned wages.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-300/70 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        Grades {activeTier.grade} ({activeTier.range}) ·{' '}
                        {activeTier.standing}
                      </p>
                      <p className="mt-1 font-display text-2xl font-semibold text-stone-900">
                        Monthly Living Stipend
                      </p>
                    </div>
                    <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#7F1D1D] tabular-nums">
                      {activeTier.monthlyCredits.toLocaleString()} Credits / mo
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed text-stone-700">
                    {activeTier.note} Housing, nutritious meals, and healthcare
                    remain 100% guaranteed for all citizens regardless of grade
                    tier.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 03. Equality, Fair Justice & Organization Accountability */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center order-2 lg:order-1">
            <p className="font-mono text-xs font-medium text-[#7F1D1D] tabular-nums">
              03. Mutual Respect &amp; Institutional Accountability
            </p>
            <h3 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-stone-900 text-balance">
              No Discrimination, No Bullying, and Even Organizations Answer to the
              Rules
            </h3>
            <p className="mt-3 text-[15.5px] leading-[1.75] text-stone-700">
              Rules 6, 7, 8, and 10 protect every survivor from discrimination,
              prejudice, theft, and bullying. Punishments are always fair and
              restorative—focused on repairing harm rather than cruelty.
            </p>

            <div className="mt-6 bg-[#FAF6F0] border border-[#7F1D1D]/30 rounded-md p-5 space-y-2.5">
              <p className="text-sm font-semibold text-[#7F1D1D]">
                Organization Safeguard (Rules 1, 2 &amp; 9)
              </p>
              <p className="text-sm leading-relaxed text-stone-700">
                If any school or work organization breaks the 10:00 AM arrival
                rule, holds people past 5:00 PM (17:00), or violates free school
                attire, it receives an <strong>Official Warning</strong> first and{' '}
                <strong>Operational Suspension</strong> on repeat offenses—while
                citizens keep full pay and school credit.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2">
            <div className="h-full min-h-[300px] bg-stone-200 border border-stone-300 rounded-lg overflow-hidden relative">
              {!commonsImgFailed ? (
                <img
                  src={commonsHabitatImg}
                  alt="Families and citizens walking home at 5 PM along warm timber and stone residential balconies aboard Proanship"
                  referrerPolicy="no-referrer"
                  onError={() => setCommonsImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[320px] bg-gradient-to-br from-stone-200 to-stone-300 flex flex-col items-center justify-center p-8 text-center">
                  <Compass
                    className="w-10 h-10 text-[#7F1D1D] mb-3"
                    aria-hidden="true"
                  />
                  <p className="font-display text-xl font-semibold text-stone-800">
                    Proanship 5:00 PM Commons Promenade
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
