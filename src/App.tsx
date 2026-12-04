import { apiFetch } from './lib/api';
import { lazy, Suspense, useEffect, useState } from 'react';
import addisSkyline from './assets/images/ethiopia_addis_skyline_1795777007563.jpg';
import simienLandscape from './assets/images/ethiopia_simien_landscape_1795777008881.jpg';
import lalibelaHeritage from './assets/images/ethiopia_heritage_lalibela_1795777008419.jpg';
import highlandCoffee from './assets/images/ethiopia_highland_coffee_1795777008651.jpg';
import { LogOut, Menu, ShieldCheck, User, X } from 'lucide-react';

// Keep route-heavy experiences out of the initial bundle. Each route is fetched
// only when selected; Vite emits independently cached chunks for these views.
const AdminConsole = lazy(() => import('./components/AdminConsole').then((m) => ({ default: m.AdminConsole })));
const BusinessMarketplaceView = lazy(() => import('./components/BusinessMarketplaceView').then((m) => ({ default: m.BusinessMarketplaceView })));
const MarketplaceIntelligenceHub = lazy(() => import('./components/MarketplaceIntelligenceHub').then((m) => ({ default: m.MarketplaceIntelligenceHub })));
const DomainExperienceView = lazy(() => import('./components/DomainExperienceView').then((m) => ({ default: m.DomainExperienceView })));
const EthiopiaMap = lazy(() => import('./components/EthiopiaMap').then((m) => ({ default: m.EthiopiaMap })));
const KnowledgeExplorer = lazy(() => import('./components/KnowledgeExplorer').then((m) => ({ default: m.KnowledgeExplorer })));
const KnowledgeGraphView = lazy(() => import('./components/KnowledgeGraphView').then((m) => ({ default: m.KnowledgeGraphView })));
const EconomicSnapshot = lazy(() => import('./components/ProjectsAndEconomy').then((m) => ({ default: m.EconomicSnapshot })));
const NationalProjectsTracker = lazy(() => import('./components/ProjectsAndEconomy').then((m) => ({ default: m.NationalProjectsTracker })));
const KakuConnectionExperience = lazy(() => import('./components/KakuConnectionExperience').then((m) => ({ default: m.KakuConnectionExperience })));
const ResearchAssistant = lazy(() => import('./components/ResearchAssistant').then((m) => ({ default: m.ResearchAssistant })));
const AboutAndCommercialView = lazy(() => import('./components/SourcesAndAbout').then((m) => ({ default: m.AboutAndCommercialView })));
const SourceRegistryView = lazy(() => import('./components/SourcesAndAbout').then((m) => ({ default: m.SourceRegistryView })));
const NationalIntelligenceView = lazy(() => import('./components/NationalIntelligenceView').then((m) => ({ default: m.NationalIntelligenceView })));
const TourismExplorer = lazy(() => import('./components/TourismExplorer').then((m) => ({ default: m.TourismExplorer })));
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  CommercialTierItem,
  EconomicIndicatorItem,
  KnowledgeRecordItem,
  MapMarkerItem,
  NationalProjectItem,
  SourceHealthSummary,
  SourceRegistryItem,
} from './types/kaku';

type ActiveView = 'intelligence' | 'national' | 'graph' | 'domains' | 'marketplace' | 'intelligence-hub' | 'projects' | 'tourism' | 'sources' | 'about' | 'admin';

const VIEW_PATHS: Record<ActiveView, string> = {
  intelligence: '/intelligence',
  national: '/national-memory',
  graph: '/knowledge-graph',
  domains: '/domains',
  marketplace: '/marketplace',
  'intelligence-hub': '/intelligence-hub',
  projects: '/projects',
  tourism: '/tourism',
  sources: '/sources',
  about: '/about',
  admin: '/admin',
};

function resolveAppRoute(pathname: string): { view: ActiveView; domain: string } {
  const path = pathname.endsWith('/') && pathname !== '/' ? pathname.slice(0, -1) : pathname;
  if (path.startsWith('/domains/')) {
    const rawDomain = path.slice('/domains/'.length);
    try {
      return { view: 'domains', domain: decodeURIComponent(rawDomain) || 'all' };
    } catch {
      return { view: 'domains', domain: 'all' };
    }
  }
  const route = (Object.entries(VIEW_PATHS) as [ActiveView, string][])
    .find(([, routePath]) => routePath === path);
  return { view: route?.[0] || 'intelligence', domain: 'all' };
}

function ImageWithFallback({
  src,
  alt,
  caption,
  className = '',
}: {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br from-[#084868] to-[#2592B1] flex items-center justify-center p-6 text-white text-sm font-medium ${className}`}
      >
        <span>{alt}</span>
      </div>
    );
  }

  return (
    <figure className="relative h-full w-full overflow-hidden">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
      {caption && (
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 py-3 text-xs text-white/90">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function KakuPlatform() {
  const { firebaseUser, profile, signInWithGoogle, logout, authError } = useAuth();
  const [view, setView] = useState<ActiveView>(() => resolveAppRoute(window.location.pathname).view);
  const [selectedDomain, setSelectedDomain] = useState<string>(() => resolveAppRoute(window.location.pathname).domain);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [aiPromptTrigger, setAiPromptTrigger] = useState<{ text: string; key: number } | null>(
    null
  );

  const [records, setRecords] = useState<KnowledgeRecordItem[]>([]);
  const [indicators, setIndicators] = useState<EconomicIndicatorItem[]>([]);
  const [projects, setProjects] = useState<NationalProjectItem[]>([]);
  const [markers, setMarkers] = useState<MapMarkerItem[]>([]);
  const [sources, setSources] = useState<SourceRegistryItem[]>([]);
  const [healthSummary, setHealthSummary] = useState<SourceHealthSummary | undefined>(undefined);
  const [tiers, setTiers] = useState<CommercialTierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const navigateToView = (nextView: ActiveView, domain = selectedDomain, replace = false) => {
    setMobileNavOpen(false);
    setView(nextView);
    if (nextView === 'domains') setSelectedDomain(domain);
    const path = nextView === 'domains'
      ? `${VIEW_PATHS.domains}/${encodeURIComponent(domain || 'all')}`
      : VIEW_PATHS[nextView];
    if (window.location.pathname !== path) {
      const method = replace ? 'replaceState' : 'pushState';
      window.history[method]({}, '', path);
    }
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const syncRouteFromLocation = () => {
      const route = resolveAppRoute(window.location.pathname);
      setView(route.view);
      setSelectedDomain(route.domain);
    };
    window.addEventListener('popstate', syncRouteFromLocation);
    return () => window.removeEventListener('popstate', syncRouteFromLocation);
  }, []);


  const loadPlatformData = async () => {
    // Render's API may respond at different speeds. Let the primary overview
    // unlock the page immediately while supporting datasets hydrate independently.
    const overviewTask = apiFetch('/api/overview')
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Unable to load intelligence overview from PostgreSQL.');
        }
        const overview = await response.json();
        setRecords(overview.records || []);
        setIndicators(overview.indicators || []);
        setProjects(overview.projects || []);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Unable to connect to KAKU backend.');
      })
      .finally(() => setLoading(false));

    const mapTask = apiFetch('/api/map')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data) setMarkers(data.markers || []); })
      .catch(() => undefined);

    const sourcesTask = apiFetch('/api/sources')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (data) {
          setSources(data.sources || []);
          setHealthSummary(data.healthSummary);
        }
      })
      .catch(() => undefined);

    const tiersTask = apiFetch('/api/tiers')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data) setTiers(data.tiers || []); })
      .catch(() => undefined);

    await Promise.allSettled([overviewTask, mapTask, sourcesTask, tiersTask]);
  };

  useEffect(() => {
    loadPlatformData();
  }, []);

  const openDomain = (domain: string) => {
    navigateToView('domains', domain);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const askAssistant = (promptText: string) => {
    navigateToView('intelligence');
    setAiPromptTrigger({ text: promptText, key: Date.now() });
    setTimeout(() => {
      document.getElementById('ai-research-workspace')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const isEditorialUser = profile?.role === 'admin' || profile?.role === 'editor';

  return (
    <div className="kaku-app-shell min-h-screen flex flex-col bg-[#F8FAFB] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="kaku-global-header sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateToView('intelligence')}
            className="flex flex-col items-start text-left text-lg font-bold tracking-tight text-[#084868] font-editorial whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>KAKU Ethiopia</span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#8A6B2E]">
              Welcome to the Land of Origins
            </span>
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="kaku-primary-nav hidden xl:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            {(
              [
                { id: 'intelligence', label: 'Intelligence' },
                { id: 'national', label: 'National Memory' },
                { id: 'graph', label: 'Knowledge Graph' },
                { id: 'marketplace', label: 'Marketplace' },
                { id: 'intelligence-hub', label: 'Intelligence Hub' },
                { id: 'sources', label: 'Sources' },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                aria-current={view === nav.id ? 'page' : undefined}
                onClick={() => navigateToView(nav.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === nav.id
                    ? 'border-[#084868] text-[#084868] font-semibold'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          <details className="kaku-nav-dropdown hidden xl:block">
            <summary
              aria-label="Open discovery menu"
              aria-current={['domains', 'projects', 'tourism', 'about'].includes(view) ? 'page' : undefined}
            >
              Discover <span aria-hidden="true">⌄</span>
            </summary>
            <div className="kaku-nav-dropdown-menu" role="group" aria-label="Discovery pages">
              <button type="button" onClick={(event) => { navigateToView('domains'); event.currentTarget.closest('details')?.removeAttribute('open'); }}>Domains</button>
              <button type="button" onClick={(event) => { navigateToView('projects'); event.currentTarget.closest('details')?.removeAttribute('open'); }}>Projects &amp; Map</button>
              <button type="button" onClick={(event) => { navigateToView('tourism'); event.currentTarget.closest('details')?.removeAttribute('open'); }}>Tourism</button>
              <button type="button" onClick={(event) => { navigateToView('about'); event.currentTarget.closest('details')?.removeAttribute('open'); }}>About KAKU</button>
            </div>
          </details>

          <button
            type="button"
            className="kaku-mobile-menu-toggle xl:hidden inline-flex items-center justify-center rounded-lg border border-[#E4E9E4] text-[#174C3C] hover:bg-[#F2F7F3]"
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            aria-controls="kaku-mobile-navigation"
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Zone 3: Account and primary actions */}
          <div className="flex items-center gap-2 shrink-0">
            {firebaseUser ? (
              <div className="flex items-center gap-2">
                {isEditorialUser ? (
                  <button
                    type="button"
                    onClick={() => navigateToView(view === 'admin' ? 'intelligence' : 'admin')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#084868] rounded-lg hover:bg-[#06364F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{view === 'admin' ? 'Exit Console' : 'Admin Console'}</span>
                  </button>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#084868] bg-slate-100 rounded-lg whitespace-nowrap">
                    <User className="w-3.5 h-3.5" />
                    <span className="max-w-[140px] truncate">{profile?.email || firebaseUser.email}</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#084868] rounded-lg hover:bg-[#06364F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>

        {mobileNavOpen && (
          <nav
            id="kaku-mobile-navigation"
            aria-label="Mobile navigation"
            className="kaku-mobile-nav xl:hidden"
            hidden={!mobileNavOpen}
            aria-hidden={!mobileNavOpen}
          >
            {(
              [
                { id: 'intelligence', label: 'Explore Ethiopia' },
                { id: 'national', label: 'National Memory' },
                { id: 'graph', label: 'Knowledge Graph' },
                { id: 'domains', label: 'Domains' },
                { id: 'marketplace', label: 'Marketplace' },
                { id: 'intelligence-hub', label: 'Intelligence Hub' },
                { id: 'projects', label: 'Projects & Map' },
                { id: 'tourism', label: 'Tourism' },
                { id: 'sources', label: 'Sources' },
                { id: 'about', label: 'About' },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                aria-current={view === nav.id ? 'page' : undefined}
                onClick={() => navigateToView(nav.id)}
              >
                {nav.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {authError && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-4">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-lg px-4 py-2.5">
            Sign-in notice: {authError}
          </div>
        </div>
      )}

      {loadError && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-4">
          <div
            role="alert"
            className={`text-sm rounded-lg px-4 py-3 ${
              loadError.includes('isolated from the production API')
                ? 'bg-amber-50 border border-amber-200 text-amber-900'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}
          >
            {loadError}
          </div>
        </div>
      )}

      <main className="kaku-main-content flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-14">
        <Suspense fallback={<div className="min-h-[42vh] animate-pulse rounded-2xl border border-slate-200 bg-white" role="status" aria-label="Loading KAKU section" />}>
        <>
        {records.filter((record) => record.recordType === 'official_announcement').slice(0, 3).length > 0 && (
          <section aria-label="KAKU announcements" className="space-y-3">
            {records.filter((record) => record.recordType === 'official_announcement').slice(0, 3).map((announcement) => (
              <article key={announcement.id} className="rounded-xl border border-[#BB9445]/40 bg-[#FBF8F0] px-4 py-3 sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A6B2E]">KAKU announcement · source-reported</span>
                  <span className="text-[10px] text-slate-500">{announcement.publishedAt}</span>
                </div>
                <h2 className="text-sm sm:text-base font-semibold text-[#084868]">{announcement.title}</h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-700">{announcement.summary}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
                  <span>{announcement.sourceName}</span>
                  <a href={announcement.sourceUrl} target="_blank" rel="noreferrer" className="underline text-[#084868]">View source evidence</a>
                </div>
              </article>
            ))}
          </section>
        )}
        {view === 'intelligence' && (
          <div className="kaku-view kaku-view-intelligence space-y-14">
            {/* Cinematic KAKU opening — authentic local image fallback until licensed video is supplied */}
            <section className="kaku-cinematic-hero relative isolate overflow-hidden" aria-labelledby="kaku-cinematic-title">
              <img
                src={addisSkyline}
                alt="Addis Ababa skyline, representing Ethiopia's contemporary urban landscape"
                fetchPriority="high"
                decoding="async"
                className="kaku-cinematic-backdrop"
              />
              {import.meta.env.VITE_KAKU_HERO_VIDEO_URL && (
                <video
                  className="kaku-cinematic-video"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  poster={addisSkyline}
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <source src={import.meta.env.VITE_KAKU_HERO_VIDEO_URL} type="video/mp4" />
                </video>
              )}
              <div className="kaku-cinematic-grain" aria-hidden="true" />
              <div className="kaku-cinematic-shade" aria-hidden="true" />
              <div className="kaku-cinematic-content relative z-10 mx-auto flex min-h-[min(790px,calc(100svh-5rem))] max-w-7xl flex-col justify-end px-6 pb-14 pt-24 sm:px-10 sm:pb-20 lg:px-14">
                <div className="kaku-cinematic-kicker">
                  <span className="kaku-cinematic-live-dot" />
                  WELCOME TO THE LAND OF ORIGINS
                </div>
                <h1 id="kaku-cinematic-title" className="kaku-cinematic-title mt-6 max-w-5xl text-5xl font-extrabold leading-[.98] tracking-[-.055em] text-white sm:text-7xl lg:text-[6.5rem]">
                  See Ethiopia.
                  <br />
                  <span>With greater clarity.</span>
                </h1>
                <p className="kaku-cinematic-description mt-7 max-w-2xl text-base leading-7 text-white/85 sm:text-lg sm:leading-8">
                  Explore a country of living cultures, remarkable landscapes, deep history and emerging possibilities — connected through evidence you can trace to its source.
                </p>
                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => openDomain('discovery')}
                    className="kaku-cinematic-primary inline-flex min-h-12 items-center justify-center gap-3 rounded-lg px-7 py-3 text-sm font-bold"
                  >
                    Explore Ethiopia <span aria-hidden="true">↗</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => askAssistant("Give me a sourced overview of Ethiopia's history, regions, current developments and opportunities.")}
                    className="kaku-cinematic-secondary inline-flex min-h-12 items-center justify-center rounded-lg border px-7 py-3 text-sm font-semibold"
                  >
                    Research with KAKU
                  </button>
                </div>
                <div className="kaku-cinematic-meta mt-14 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/25 pt-5 text-[10px] font-bold tracking-[.18em] text-white/75">
                  <span>PLACES & CULTURE</span><span>HISTORY & MEMORY</span><span>ECONOMY & TRADE</span><span>KNOWLEDGE & OPPORTUNITY</span>
                </div>
              </div>
              <div className="kaku-cinematic-caption absolute bottom-7 right-7 z-10 hidden max-w-[210px] border-l border-[#C19A52] pl-4 text-xs leading-5 text-white/75 lg:block">
                A connected view of Ethiopia — grounded in sources, shaped by context.
              </div>
            </section>

            <KakuConnectionExperience onNavigate={(route) => navigateToView(route)} />

            {/* Explore the platform */}
            <section aria-label="Explore KAKU" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Research & evidence', detail: 'Ask better questions', action: () => askAssistant('Help me research Ethiopia using credible sources.') },
                { label: 'National memory', detail: 'Understand what changed', action: () => navigateToView('national') },
                { label: 'Places & projects', detail: 'Explore across Ethiopia', action: () => navigateToView('projects') },
                { label: 'Business opportunities', detail: 'Find markets and signals', action: () => navigateToView('marketplace') },
              ].map((item) => (
                <button key={item.label} type="button" onClick={item.action} className="kaku-tile group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-[0_8px_30px_-24px_rgba(8,72,104,0.5)] transition duration-300 hover:-translate-y-1 hover:border-[#2592B1]/50 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#084868]">
                  <span className="block text-sm font-bold text-[#084868] transition-colors group-hover:text-[#2592B1]">{item.label}</span>
                  <span className="mt-1 block text-xs text-slate-500">{item.detail}</span>
                </button>
              ))}
            </section>

            {/* Who KAKU serves and how to use it */}
            <section className="space-y-5" aria-labelledby="kaku-audience-title">
              <div className="max-w-3xl space-y-2">
                <p className="text-xs font-semibold tracking-widest uppercase text-[#2592B1]">A practical national knowledge resource</p>
                <h2 id="kaku-audience-title" className="text-2xl sm:text-3xl font-semibold text-slate-900">One platform. Different ways to understand Ethiopia.</h2>
                <p className="text-sm leading-6 text-slate-600">KAKU is designed for people who need more than headlines: context, traceable evidence and a clear path to the original information.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { title: 'Citizens & diaspora', detail: 'Understand national and regional developments, public services and changes over time.' },
                  { title: 'Researchers & media', detail: 'Explore dated records, compare sources and follow evidence back to its publisher.' },
                  { title: 'Businesses & investors', detail: 'Research sectors, trade, regulations, infrastructure and market signals.' },
                  { title: 'Visitors & institutions', detail: 'Discover Ethiopia’s regions, cities, heritage, development and national context.' },
                ].map((item) => (
                  <article key={item.title} className="rounded-xl border border-slate-200 bg-white p-4">
                    <h3 className="text-sm font-semibold text-[#084868]">{item.title}</h3>
                    <p className="mt-2 text-xs leading-5 text-slate-600">{item.detail}</p>
                  </article>
                ))}
              </div>
              <div className="rounded-xl border border-[#2592B1]/20 bg-[#2592B1]/5 p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-slate-900">How to use KAKU</h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs leading-5 text-slate-600">
                  <p><strong className="text-[#084868]">1. Explore a topic.</strong> Start with a domain, region, city, project or question.</p>
                  <p><strong className="text-[#084868]">2. Examine the evidence.</strong> Check dates, reporting periods, classifications and source publishers.</p>
                  <p><strong className="text-[#084868]">3. Verify and compare.</strong> Open original sources and distinguish documented facts from analysis or estimates.</p>
                </div>
              </div>
            </section>

            {/* Quick domain navigation */}
            <section aria-label="Browse intelligence domains" className="flex flex-wrap gap-2">
              {[
                { id: 'discovery', label: 'Culture & History' },
                { id: 'tourism', label: 'Tourism' },
                { id: 'economy', label: 'Economy' },
                { id: 'business', label: 'Business & Trade' },
                { id: 'investment', label: 'Investment' },
                { id: 'education', label: 'Education & Careers' },
                { id: 'health', label: 'Health & Society' },
                { id: 'news', label: 'News & Developments' },
                { id: 'infrastructure', label: 'Infrastructure' },
                { id: 'government', label: 'Government & Policy' },
                { id: 'agriculture', label: 'Agriculture' },
              ].map((domain) => (
                <button key={domain.id} type="button" onClick={() => openDomain(domain.id)} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-[#084868] hover:text-[#084868] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#084868]">
                  {domain.label}
                </button>
              ))}
            </section>

            <section aria-labelledby="kaku-discover-title" className="space-y-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#26745A]">Discover Ethiopia</p>
                  <h2 id="kaku-discover-title" className="mt-1 text-2xl font-extrabold tracking-tight text-[#142B45] sm:text-3xl">Heritage, landscapes and livelihoods.</h2>
                </div>
                <button type="button" onClick={() => navigateToView('tourism')} className="text-sm font-bold text-[#174C3C] underline underline-offset-4">
                  Explore places and culture
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <button type="button" onClick={() => navigateToView('tourism')} className="kaku-discovery-card text-left">
                  <img src={lalibelaHeritage} alt="Rock-hewn heritage architecture in Lalibela, Ethiopia" loading="lazy" decoding="async" />
                  <div className="kaku-discovery-copy">
                    <h3>Living heritage</h3>
                    <p>Explore Ethiopia’s historic places, cultural traditions and heritage evidence.</p>
                  </div>
                </button>
                <button type="button" onClick={() => navigateToView('projects')} className="kaku-discovery-card text-left">
                  <img src={simienLandscape} alt="Mountain scenery in Ethiopia’s Simien highlands" loading="lazy" decoding="async" />
                  <div className="kaku-discovery-copy">
                    <h3>Landscapes and regions</h3>
                    <p>Discover the country’s varied geography, regions and places.</p>
                  </div>
                </button>
                <button type="button" onClick={() => openDomain('agriculture')} className="kaku-discovery-card text-left">
                  <img src={highlandCoffee} alt="Coffee growing in Ethiopia’s highland agricultural landscape" loading="lazy" decoding="async" />
                  <div className="kaku-discovery-copy">
                    <h3>Trade and livelihoods</h3>
                    <p>Follow evidence about agriculture, coffee, markets and economic activity.</p>
                  </div>
                </button>
              </div>
            </section>

            {/* Central KAKU AI Research Workspace */}
            <ResearchAssistant externalPrompt={aiPromptTrigger} />

            {/* Ethiopia Economic Snapshot */}
            {loading ? (
              <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ) : (
              <EconomicSnapshot indicators={indicators} />
            )}

            {/* Latest Verified Developments & Briefings */}
            <KnowledgeExplorer initialRecords={records} initialDomain="all" />
          </div>
        )}

        {view === 'national' && <div className="kaku-view kaku-view-national"><NationalIntelligenceView onAskAssistant={askAssistant} /></div>}

        {view === 'graph' && <div className="kaku-view kaku-view-graph"><KnowledgeGraphView onAskAssistant={askAssistant} /></div>}

        {view === 'domains' && (
          <div className="kaku-view kaku-view-domains"><DomainExperienceView initialDomain={selectedDomain} onAskAssistant={askAssistant} /></div>
        )}

        {view === 'marketplace' && <div className="kaku-view kaku-view-marketplace"><BusinessMarketplaceView /></div>}

        {view === 'intelligence-hub' && <div className="kaku-view kaku-view-hub"><MarketplaceIntelligenceHub /></div>}

        {view === 'tourism' && <div className="kaku-view kaku-view-tourism"><TourismExplorer onAskAssistant={askAssistant} /></div>}

        {view === 'projects' && (
          <div className="kaku-view kaku-view-projects space-y-14">
            <EthiopiaMap markers={markers} projects={projects} />
            <NationalProjectsTracker projects={projects} />
          </div>
        )}

        {view === 'sources' && <div className="kaku-view kaku-view-sources"><SourceRegistryView sources={sources} healthSummary={healthSummary} /></div>}

        {view === 'about' && <div className="kaku-view kaku-view-about"><AboutAndCommercialView tiers={tiers} /></div>}

        {view === 'admin' && !isEditorialUser && (
          <section className="kaku-view kaku-view-admin mx-auto w-full max-w-3xl rounded-2xl border border-[#E4E9E4] bg-white p-6 shadow-sm sm:p-9" role="alert" aria-labelledby="admin-access-title">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#26745A]">Protected workspace</p>
            <h1 id="admin-access-title" className="mt-2 text-2xl font-extrabold text-[#142B45] sm:text-3xl">Admin access required</h1>
            {firebaseUser ? (
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#56635C]">
                This account does not have an administrator or editor role. Administrative tools and editorial actions remain restricted to authorized accounts.
              </p>
            ) : (
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#56635C]">
                Sign in with an authorized KAKU account to access source management, editorial review, user administration and audit tools.
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {!firebaseUser && (
                <button type="button" onClick={signInWithGoogle} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#174C3C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#103B2F]">
                  Sign in to continue
                </button>
              )}
              <button type="button" onClick={() => navigateToView('intelligence')} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#9DB8A5] px-5 py-2.5 text-sm font-semibold text-[#174C3C] hover:bg-[#F2F7F3]">
                Return to KAKU
              </button>
            </div>
          </section>
        )}
        {view === 'admin' && isEditorialUser && (
          <div className="kaku-view kaku-view-admin"><AdminConsole onDataChanged={loadPlatformData} /></div>
        )}
        </>
        </Suspense>
      </main>

      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6 text-xs text-slate-500">
          <div className="space-y-1 max-w-xl">
            <p className="text-sm font-semibold text-[#084868] font-editorial">
              KAKU Ethiopia — Independent Ethiopian Intelligence Platform
            </p>
            <p>
              Operated independently under KAKU. Not affiliated with any government agency or
              official state payment portal. Every factual claim links to its original publisher.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium text-slate-600">
            <button type="button" onClick={() => navigateToView('intelligence')} className="hover:text-[#084868] cursor-pointer">
              AI Research
            </button>
            <button type="button" onClick={() => navigateToView('national')} className="hover:text-[#084868] cursor-pointer">
              National Memory
            </button>
            <button type="button" onClick={() => navigateToView('graph')} className="hover:text-[#084868] cursor-pointer">
              Knowledge Graph
            </button>
            <button type="button" onClick={() => navigateToView('domains')} className="hover:text-[#084868] cursor-pointer">
              Domains
            </button>
            <button type="button" onClick={() => navigateToView('marketplace')} className="hover:text-[#084868] cursor-pointer">
              Marketplace
            </button>
            <button type="button" onClick={() => navigateToView('intelligence-hub')} className="hover:text-[#084868] cursor-pointer">
              Intelligence Hub
            </button>
            <button type="button" onClick={() => navigateToView('projects')} className="hover:text-[#084868] cursor-pointer">
              Projects & Map
            </button>
            <button type="button" onClick={() => navigateToView('tourism')} className="hover:text-[#084868] cursor-pointer">Tourism</button>
            <button type="button" onClick={() => navigateToView('sources')} className="hover:text-[#084868] cursor-pointer">
              Sources
            </button>
            <button type="button" onClick={() => navigateToView('about')} className="hover:text-[#084868] cursor-pointer">
              About & Tiers
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <KakuPlatform />
    </AuthProvider>
  );
}
