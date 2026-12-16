import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ArrowRight, Compass, Lock } from 'lucide-react';
import { DEFAULT_METADATA } from './data/contractData';
import { auth } from './firebase';
import { checkAdminAccess } from './utils/citizenRecords';
import { createRoundLogoPng } from './utils/roundLogo';
import { ShipLifeSection } from './components/ShipLifeSection';
import { AboutShipSection } from './components/AboutShipSection';
import { RulesExplainerSection } from './components/RulesExplainerSection';
import { PrivateContractPage } from './components/PrivateContractPage';
import { CitizenAccountPage } from './components/CitizenAccountPage';
import arkExteriorImg from './assets/images/proanship_ark_exterior_1797028866582.jpg';

type AppView = 'public' | 'account' | 'private';

function getViewFromHash(): AppView {
  if (typeof window === 'undefined') return 'public';
  if (window.location.hash === '#/contract') return 'private';
  if (window.location.hash === '#/account') return 'account';
  return 'public';
}

export default function App() {
  const [view, setView] = useState<AppView>(getViewFromHash);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPrimaryAdmin, setIsPrimaryAdmin] = useState(false);
  const [, setAuthTick] = useState(0);

  const [roundLogoUrl, setRoundLogoUrl] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setIsPrimaryAdmin(false);
        setAuthReady(true);
        return;
      }
      checkAdminAccess(firebaseUser)
        .then((access) => {
          setIsAdmin(access.isAdmin);
          setIsPrimaryAdmin(access.isPrimaryAdmin);
          setAuthReady(true);
        })
        .catch(() => {
          setIsAdmin(false);
          setIsPrimaryAdmin(false);
          setAuthReady(true);
        });
    });
    return unsubscribe;
  }, []);

  const refreshAuthState = async () => {
    const current = auth.currentUser;
    if (!current) {
      setUser(null);
      setIsAdmin(false);
      setIsPrimaryAdmin(false);
      return;
    }
    await current.reload();
    await current.getIdToken(true);
    const refreshed = auth.currentUser;
    setUser(refreshed);
    if (refreshed) {
      const access = await checkAdminAccess(refreshed).catch(() => ({
        isAdmin: false,
        isPrimaryAdmin: false,
      }));
      setIsAdmin(access.isAdmin);
      setIsPrimaryAdmin(access.isPrimaryAdmin);
    }
    setAuthTick((t) => t + 1);
  };

  useEffect(() => {
    let active = true;
    createRoundLogoPng(512)
      .then((res) => {
        if (active) setRoundLogoUrl(res.dataUrl);
      })
      .catch(() => {
        if (active) setRoundLogoUrl(null);
      });

    createRoundLogoPng(128)
      .then((res) => {
        if (!active || typeof document === 'undefined') return;
        let iconLink =
          document.querySelector<HTMLLinkElement>("link[rel='icon']");
        if (!iconLink) {
          iconLink = document.createElement('link');
          iconLink.rel = 'icon';
          document.head.appendChild(iconLink);
        }
        iconLink.type = 'image/png';
        iconLink.href = res.dataUrl;
      })
      .catch(() => {
        // Static ./assets/aistudio/Proanship_logo_c2158fc1.png favicon remains active
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setView(getViewFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToPrivate = () => {
    window.location.hash = '#/contract';
    setView('private');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToAccount = () => {
    window.location.hash = '#/account';
    setView('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToPublic = (sectionId?: string) => {
    window.location.hash = sectionId ? `#${sectionId}` : '#mission';
    setView('public');
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#1C1917] flex flex-col print:bg-white print:min-h-0">
      {/* Top Navigation Bar: Strict 3-Zone Contract */}
      <header className="no-print sticky top-0 z-30 bg-[#F5F2EB]/95 backdrop-blur-sm border-b border-stone-300/80">
        <div className="max-w-[1340px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#mission"
            onClick={(e) => {
              if (view !== 'public') {
                e.preventDefault();
                navigateToPublic('mission');
              }
            }}
            className="font-display text-2xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0"
          >
            Proanship
          </a>

          {view === 'public' ? (
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
            >
              <a
                href="#mission"
                className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Mission
              </a>
              <a
                href="#about-ship"
                className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                The Ship
              </a>
              <a
                href="#life-aboard"
                className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Life Aboard
              </a>
              <a
                href="#rules"
                className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                All 10 Rules
              </a>
              <button
                type="button"
                onClick={navigateToAccount}
                className="hover:text-[#7F1D1D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-semibold"
              >
                {user ? 'My Account' : 'Sign In'}
              </button>
            </nav>
          ) : (
            <nav
              aria-label="Workspace navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
            >
              <button
                type="button"
                onClick={() => navigateToPublic('mission')}
                className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Mission
              </button>
              <button
                type="button"
                onClick={() => navigateToPublic('about-ship')}
                className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                The Ship
              </button>
              <button
                type="button"
                onClick={() => navigateToPublic('life-aboard')}
                className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Life Aboard
              </button>
              <button
                type="button"
                onClick={() => navigateToPublic('rules')}
                className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                All 10 Rules
              </button>
              <button
                type="button"
                onClick={navigateToAccount}
                className={`hover:text-[#7F1D1D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-semibold ${
                  view === 'account' ? 'text-[#7F1D1D] underline' : ''
                }`}
              >
                {user ? 'My Account' : 'Sign In'}
              </button>
            </nav>
          )}

          <div className="shrink-0">
            {view === 'private' ? (
              <button
                type="button"
                onClick={() => navigateToPublic('mission')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-stone-900 bg-white border border-stone-300 hover:bg-stone-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Back to Site</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={navigateToPrivate}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D]"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Private Access</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {view === 'private' ? (
          <PrivateContractPage
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            isPrimaryAdmin={isPrimaryAdmin}
            roundLogoUrl={roundLogoUrl}
            onRefreshAuth={refreshAuthState}
            onOpenCitizenPortal={navigateToAccount}
            onBackPublic={() => navigateToPublic('mission')}
          />
        ) : view === 'account' ? (
          <CitizenAccountPage
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            roundLogoUrl={roundLogoUrl}
            onRefreshAuth={refreshAuthState}
            onOpenPrivateAccess={navigateToPrivate}
            onBackPublic={() => navigateToPublic('mission')}
          />
        ) : (
          <>
            {/* Hero Section */}
            <section id="mission" className="py-12 sm:py-16 lg:py-20">
              <div className="max-w-[1340px] mx-auto px-4 sm:px-6 space-y-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  {/* Left Hero Narrative */}
                  <div className="lg:col-span-6 flex flex-col justify-center">
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-full overflow-hidden shrink-0 bg-white border border-[#7F1D1D]/40 flex items-center justify-center">
                        {roundLogoUrl ? (
                          <img
                            src={roundLogoUrl}
                            alt="Proanship Fix The World official circular seal"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain rounded-full"
                          />
                        ) : (
                          <img
                            src={`${import.meta.env.BASE_URL}assets/aistudio/Proanship_logo_c2158fc1.png`}
                            alt="Proanship Fix The World emblem"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain rounded-full"
                          />
                        )}
                      </div>

                      <div className="text-xs font-medium tracking-wider uppercase text-stone-600">
                        <p className="text-[#7F1D1D] font-semibold">
                          {DEFAULT_METADATA.shipName} · {DEFAULT_METADATA.motto}
                        </p>
                        <p className="mt-0.5">
                          {DEFAULT_METADATA.voyageYears}-Year Interstellar Ark ·{' '}
                          {DEFAULT_METADATA.effectiveDate}
                        </p>
                      </div>
                    </div>

                    <h1 className="mt-7 font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-stone-900 leading-[1.08] text-balance">
                      A 150-Year Voyage to Fix the World.
                    </h1>

                    <p className="mt-5 text-base sm:text-lg leading-relaxed text-stone-700 max-w-xl">
                      After Earth’s crisis left humanity on the brink of
                      extinction, Proanship was launched into deep space with
                      one purpose: to raise a kinder, fairer society for 150
                      years built on shared effort, equal dignity, and fair
                      justice.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-5">
                      <a
                        href="#rules"
                        className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] rounded-md transition-colors whitespace-nowrap"
                      >
                        <span>Read All 10 Rules</span>
                        <ArrowRight
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                      </a>

                      <a
                        href="#about-ship"
                        className="text-sm font-semibold text-stone-800 hover:text-[#7F1D1D] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
                      >
                        Explore the Ship
                      </a>

                      <button
                        type="button"
                        onClick={navigateToAccount}
                        className="text-sm font-semibold text-[#7F1D1D] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {user ? 'Open My Account' : 'Citizen Sign In'}
                      </button>
                    </div>
                  </div>

                  {/* Right Hero Visual */}
                  <div className="lg:col-span-6">
                    <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-lg overflow-hidden border border-stone-300 bg-stone-900 relative">
                      {!heroImgFailed ? (
                        <img
                          src={arkExteriorImg}
                          alt="The Proanship interstellar ark spacecraft cruising above a recovering blue Earth"
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full min-h-[340px] bg-gradient-to-br from-stone-900 via-stone-800 to-[#450A0A] flex flex-col items-center justify-center p-8 text-center text-stone-200">
                          <Compass
                            className="w-12 h-12 text-stone-300 mb-3"
                            aria-hidden="true"
                          />
                          <p className="font-display text-2xl font-semibold">
                            PROANSHIP — 150-Year Interstellar Ark
                          </p>
                        </div>
                      )}

                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6">
                        <p className="text-xs font-medium uppercase tracking-wider text-stone-300">
                          Vessel Designation · Proanship Ark
                        </p>
                        <p className="mt-1 font-display text-xl text-white">
                          Built for 150 years of self-sustaining education,
                          fairness, and renewal.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Full-Width 4-Column Charter Metrics Strip */}
                <div className="bg-white border border-stone-300/90 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-stone-200">
                  <div className="p-6">
                    <p className="font-mono text-2xl font-semibold text-[#7F1D1D] tabular-nums">
                      150 Years
                    </p>
                    <p className="mt-1 text-sm font-medium text-stone-900">
                      Interstellar Mission Span
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Generational voyage to rebuild society
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                      10:00 – 17:00
                    </p>
                    <p className="mt-1 text-sm font-medium text-stone-900">
                      Protected Daily Schedule
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      10 AM arrival deadline · 5 PM home
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                      10 Rules
                    </p>
                    <p className="mt-1 text-sm font-medium text-stone-900">
                      Fair &amp; Restorative Justice
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Applies to citizens &amp; organizations
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                      Grades → Stipend
                    </p>
                    <p className="mt-1 text-sm font-medium text-stone-900">
                      Guaranteed Support
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Living credits scaled by school grades
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* General Ship Architecture, Economy & Culture */}
            <AboutShipSection />

            {/* Life Aboard Proanship Showcase */}
            <ShipLifeSection />

            {/* Complete 10 Rules Explained */}
            <RulesExplainerSection />
          </>
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="no-print border-t border-stone-300/80 bg-[#EFECE3]/70 py-10">
        <div className="max-w-[1340px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-xl font-bold text-stone-900">
              {DEFAULT_METADATA.shipName} · {DEFAULT_METADATA.motto}
            </p>
            <p className="mt-1 text-xs text-stone-600">
              {DEFAULT_METADATA.voyageYears}-Year Interstellar Social Charter ·
              English Project
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-xs font-medium text-stone-600"
          >
            <a
              href="#mission"
              onClick={(e) => {
                if (view !== 'public') {
                  e.preventDefault();
                  navigateToPublic('mission');
                }
              }}
              className="hover:text-stone-950"
            >
              Mission
            </a>
            <a
              href="#about-ship"
              onClick={(e) => {
                if (view !== 'public') {
                  e.preventDefault();
                  navigateToPublic('about-ship');
                }
              }}
              className="hover:text-stone-950"
            >
              The Ship
            </a>
            <a
              href="#life-aboard"
              onClick={(e) => {
                if (view !== 'public') {
                  e.preventDefault();
                  navigateToPublic('life-aboard');
                }
              }}
              className="hover:text-stone-950"
            >
              Life Aboard
            </a>
            <a
              href="#rules"
              onClick={(e) => {
                if (view !== 'public') {
                  e.preventDefault();
                  navigateToPublic('rules');
                }
              }}
              className="hover:text-stone-950"
            >
              All 10 Rules
            </a>
            <button
              type="button"
              onClick={navigateToAccount}
              className="hover:text-[#7F1D1D] font-semibold cursor-pointer"
            >
              {user ? 'My Account' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={navigateToPrivate}
              className="hover:text-[#7F1D1D] font-semibold cursor-pointer"
            >
              Private Access
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
