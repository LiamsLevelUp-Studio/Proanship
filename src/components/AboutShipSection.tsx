import React, { useState } from 'react';
import { GENERAL_SOCIETY_TOPICS, SHIP_DECKS } from '../data/contractData';

export const AboutShipSection: React.FC = () => {
  const [selectedDeckCode, setSelectedDeckCode] = useState<string>(
    SHIP_DECKS[0].code
  );

  const activeDeck =
    SHIP_DECKS.find((d) => d.code === selectedDeckCode) ?? SHIP_DECKS[0];

  return (
    <section
      id="about-ship"
      className="py-16 sm:py-24 border-t border-stone-300/80 bg-[#EFECE3]/45"
    >
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 space-y-16">
        {/* Section Header */}
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
            Inside the Vessel · How the Society Works
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 text-balance">
            Life, Architecture, and Everyday Culture Aboard Proanship
          </h2>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-stone-700">
            Proanship is far more than a set of rules—it is a self-sustaining
            flying city designed to feel warm, safe, and alive for 150 years.
            From sunlit oxygen forests and private family cabins to free
            healthcare and evening community gatherings, here is how daily life
            runs aboard the ark.
          </p>
        </div>

        {/* Interactive 5-Deck Vessel Directory */}
        <div className="bg-white border border-stone-300/90 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-200 bg-[#FAF6F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                Vessel Cross-Section · Five Main Decks
              </p>
              <p className="text-sm text-stone-700">
                Select any deck to see how the ship sustains food, air, homes,
                and care across three generations.
              </p>
            </div>
            <p className="font-mono text-xs text-stone-500 tabular-nums whitespace-nowrap">
              Closed-Loop Life Support · 99.8% Recovery
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-stone-200">
            {/* Deck Selector List */}
            <div
              role="tablist"
              aria-label="Proanship five main decks"
              className="lg:col-span-5 divide-y divide-stone-200"
            >
              {SHIP_DECKS.map((deck) => {
                const isSelected = deck.code === activeDeck.code;
                return (
                  <button
                    key={deck.code}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedDeckCode(deck.code)}
                    className={`w-full text-left px-6 py-4 transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                      isSelected
                        ? 'bg-[#FAF6F0]'
                        : 'bg-white hover:bg-stone-50'
                    }`}
                  >
                    <div>
                      <p className="text-xs text-stone-500">
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            isSelected ? 'text-[#7F1D1D]' : 'text-stone-700'
                          }`}
                        >
                          {deck.code}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{deck.zone}</span>
                      </p>
                      <h3 className="mt-1 font-display text-xl font-semibold text-stone-900">
                        {deck.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-stone-600">
                        {deck.purpose}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Deck Spotlight */}
            <div
              role="tabpanel"
              aria-label={activeDeck.name}
              className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8 bg-white"
            >
              <div>
                <p className="text-xs text-stone-500">
                  <span className="font-mono font-semibold text-[#7F1D1D] tabular-nums">
                    {activeDeck.code}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{activeDeck.zone}</span>
                </p>

                <h3 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-stone-900 text-balance">
                  {activeDeck.name}
                </h3>

                <p className="mt-4 text-base leading-relaxed text-stone-700">
                  {activeDeck.details}
                </p>
              </div>

              <div className="pt-6 border-t border-stone-200">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Key Features on This Deck
                </p>
                <ul className="mt-3 divide-y divide-stone-200">
                  {activeDeck.highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="py-2.5 first:pt-0 last:pb-0 text-sm text-stone-800 flex items-baseline gap-3"
                    >
                      <span className="font-mono text-xs text-[#7F1D1D] tabular-nums shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* General Society Foundations (Non-Rule Explanations) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {GENERAL_SOCIETY_TOPICS.map((topic) => (
            <article
              key={topic.index}
              className="bg-white border border-stone-300/90 rounded-lg p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div>
                <p className="text-xs text-stone-500">
                  <span className="font-mono font-semibold text-[#7F1D1D] tabular-nums">
                    {topic.index}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-semibold uppercase tracking-wider">
                    {topic.kicker}
                  </span>
                </p>

                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-stone-900 text-balance">
                  {topic.title}
                </h3>

                <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-stone-700">
                  {topic.summary}
                </p>
              </div>

              <ul className="pt-4 border-t border-stone-200 space-y-2">
                {topic.points.map((point, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-stone-800 flex items-baseline gap-2.5"
                  >
                    <span
                      className="text-[#7F1D1D] font-mono text-xs shrink-0"
                      aria-hidden="true"
                    >
                      —
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
