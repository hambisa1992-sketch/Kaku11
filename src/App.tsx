import { apiFetch } from './lib/api';
import { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, User } from 'lucide-react';
import { AdminConsole } from './components/AdminConsole';
import { BusinessMarketplaceView } from './components/BusinessMarketplaceView';
import { MarketplaceIntelligenceHub } from './components/MarketplaceIntelligenceHub';
import { DomainExperienceView } from './components/DomainExperienceView';
import { EthiopiaMap } from './components/EthiopiaMap';
import { KnowledgeExplorer } from './components/KnowledgeExplorer';
import { KnowledgeGraphView } from './components/KnowledgeGraphView';
import { EconomicSnapshot, EconomicOutlook, EthiopiaPrimaryEconomicDataPanel, NationalProjectsTracker } from './components/ProjectsAndEconomy';
import { ResearchAssistant } from './components/ResearchAssistant';
import { AboutAndCommercialView, SourceRegistryView } from './components/SourcesAndAbout';
import { NationalIntelligenceView } from './components/NationalIntelligenceView';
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

type ActiveView = 'intelligence' | 'national' | 'graph' | 'domains' | 'marketplace' | 'intelligence-hub' | 'projects' | 'sources' | 'about' | 'admin';

type UiLanguage = 'en' | 'am' | 'om';

const UI_COPY: Record<UiLanguage, {
  languageLabel: string; discover: string; explore: string; opportunities: string;
  mapProjects: string; evidence: string; signIn: string; admin: string; exit: string;
  heroLabel: string; heroFirst: string; heroSecond: string; heroDescription: string;
  searchLabel: string; searchPlaceholder: string; research: string; exploreKaku: string;
  exploreIntelligence: string; connectedView: string; connectedHeading: string;
  connectedDescription: string;
}> = {
  en: {
    languageLabel: 'Language', discover: 'Discover', explore: 'Explore', opportunities: 'Opportunities',
    mapProjects: 'Map & Projects', evidence: 'Evidence', signIn: 'Sign In', admin: 'Admin Console', exit: 'Exit Console',
    heroLabel: 'Independent intelligence for Ethiopia', heroFirst: 'See Ethiopia',
    heroSecond: 'with greater clarity.',
    heroDescription: 'Explore Ethiopia’s economy, markets, regions, projects and people through one independent intelligence platform — with evidence you can trace and opportunities you can investigate.',
    searchLabel: 'Search Ethiopia intelligence',
    searchPlaceholder: 'Search a market, region, project or question…',
    research: 'Research with KAKU', exploreKaku: 'Explore with KAKU',
    exploreIntelligence: 'Explore intelligence', connectedView: 'A connected view',
    connectedHeading: 'One country. Many perspectives.',
    connectedDescription: 'Discover context, compare evidence and explore what is changing.',
  },
  am: {
    languageLabel: 'ቋንቋ', discover: 'ያስሱ', explore: 'ይመርምሩ', opportunities: 'ዕድሎች',
    mapProjects: 'ካርታ እና ፕሮጀክቶች', evidence: 'ማስረጃ', signIn: 'ግባ',
    admin: 'የአስተዳዳሪ መቆጣጠሪያ', exit: 'ከመቆጣጠሪያው ውጣ',
    heroLabel: 'ለኢትዮጵያ ገለልተኛ የመረጃ ትንተና',
    heroFirst: 'ኢትዮጵያን ይመልከቱ', heroSecond: 'በበለጠ ግልጽነት።',
    heroDescription: 'የኢትዮጵያን ኢኮኖሚ፣ ገበያዎች፣ ክልሎች፣ ፕሮጀክቶች እና ማህበረሰቦች በአንድ ገለልተኛ የመረጃ መድረክ ያስሱ፤ ምንጮችን ይከታተሉ እና ዕድሎችን ይመርምሩ።',
    searchLabel: 'የኢትዮጵያ መረጃ ይፈልጉ',
    searchPlaceholder: 'ገበያ፣ ክልል፣ ፕሮጀክት ወይም ጥያቄ ይፈልጉ…',
    research: 'ከ KAKU ጋር ይመርምሩ', exploreKaku: 'ከ KAKU ጋር ያስሱ',
    exploreIntelligence: 'የመረጃ ትንተናን ያስሱ', connectedView: 'የተገናኘ እይታ',
    connectedHeading: 'አንድ አገር። ብዙ አመለካከቶች።',
    connectedDescription: 'አውድን ይረዱ፣ ማስረጃዎችን ያነጻጽሩ እና ለውጦችን ይከታተሉ።',
  },
  om: {
    languageLabel: 'Afaan', discover: 'Sakatta’i', explore: 'Qoradhu', opportunities: 'Carraawwan',
    mapProjects: 'Kaartaa fi Pirojektoota', evidence: 'Ragaa', signIn: 'Seeni',
    admin: 'To’annoo Bulchiinsaa', exit: 'To’annoo keessaa ba’i',
    heroLabel: 'Odeeffannoo walaba Itoophiyaaf',
    heroFirst: 'Itoophiyaa ilaali', heroSecond: 'Ifa caaluun.',
    heroDescription: 'Dinagdee, gabaa, naannolee, pirojektootaa fi uummata Itoophiyaa karaa waltajjii odeeffannoo walaba tokkoon qoradhu — ragaa hordofuu dandeessuu fi carraawwan qorachuu dandeessuun.',
    searchLabel: 'Odeeffannoo Itoophiyaa barbaadi',
    searchPlaceholder: 'Gabaa, naannoo, pirojektii ykn gaaffii barbaadi…',
    research: 'KAKU waliin qoradhu', exploreKaku: 'KAKU waliin sakatta’i',
    exploreIntelligence: 'Odeeffannoo qoradhu', connectedView: 'Ilaalcha walitti hidhame',
    connectedHeading: 'Biyya tokko. Ilaalcha hedduu.',
    connectedDescription: 'Haala hubadhu, ragaa walbira qabi, jijjiirama jiru qoradhu.',
  },
};

const VIEW_PATHS: Record<ActiveView, string> = {
  intelligence: '/intelligence',
  national: '/national-memory',
  graph: '/knowledge-graph',
  domains: '/domains',
  marketplace: '/marketplace',
  'intelligence-hub': '/intelligence-hub',
  projects: '/projects',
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
  const [aiPromptTrigger, setAiPromptTrigger] = useState<{ text: string; key: number } | null>(
    null
  );
  const [homepageQuery, setHomepageQuery] = useState('');
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>('en');
  const copy = UI_COPY[uiLanguage];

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
    document.documentElement.lang = uiLanguage;
  }, [uiLanguage]);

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
    try {
      setLoadError(null);
      const [overviewRes, mapRes, sourcesRes, tiersRes] = await Promise.all([
        apiFetch('/api/overview'),
        apiFetch('/api/map'),
        apiFetch('/api/sources'),
        apiFetch('/api/tiers'),
      ]);

      if (!overviewRes.ok) {
        throw new Error('Unable to load intelligence overview from PostgreSQL.');
      }

      const overview = await overviewRes.json();
      setRecords(overview.records || []);
      setIndicators(overview.indicators || []);
      setProjects(overview.projects || []);

      if (mapRes.ok) {
        const mapData = await mapRes.json();
        setMarkers(mapData.markers || []);
      }
      if (sourcesRes.ok) {
        const srcData = await sourcesRes.json();
        setSources(srcData.sources || []);
        setHealthSummary(srcData.healthSummary);
      }
      if (tiersRes.ok) {
        const tierData = await tiersRes.json();
        setTiers(tierData.tiers || []);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to connect to KAKU backend.';
      setLoadError(message === 'Failed to fetch'
        ? 'KAKU data services could not be reached. The API may be waking up, unavailable, or blocking this preview domain. Please retry shortly.'
        : message);
    } finally {
      setLoading(false);
    }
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
    <div className="min-h-screen flex flex-col bg-[#F8FAFB] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateToView('intelligence')}
            className="text-lg font-bold tracking-tight text-[#084868] font-editorial whitespace-nowrap shrink-0 cursor-pointer"
          >
            KAKU Ethiopia
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden xl:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            {(
              [
                { id: 'intelligence', label: copy.discover },
                { id: 'domains', label: copy.explore },
                { id: 'marketplace', label: copy.opportunities },
                { id: 'projects', label: copy.mapProjects },
                { id: 'sources', label: copy.evidence },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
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

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <label className="sr-only" htmlFor="kaku-interface-language">{copy.languageLabel}</label>
            <select id="kaku-interface-language" aria-label={copy.languageLabel} value={uiLanguage} onChange={(event) => setUiLanguage(event.target.value as UiLanguage)} className="max-w-[112px] rounded-lg border border-slate-200 bg-white px-2 py-2 text-[11px] font-medium text-slate-700">
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
              <option value="om">Afaan Oromoo</option>
            </select>
            {firebaseUser ? (
              <div className="flex items-center gap-2">
                {isEditorialUser ? (
                  <button
                    type="button"
                    onClick={() => navigateToView(view === 'admin' ? 'intelligence' : 'admin')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#084868] rounded-lg hover:bg-[#06364F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{view === 'admin' ? copy.exit : copy.admin}</span>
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
                {copy.signIn}
              </button>
            )}
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="xl:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto overscroll-x-contain text-xs font-medium text-slate-600">
          {(
            [
              { id: 'intelligence', label: copy.discover },
              { id: 'domains', label: copy.explore },
              { id: 'marketplace', label: copy.opportunities },
              { id: 'projects', label: copy.mapProjects },
              { id: 'national', label: 'National Memory' },
              { id: 'graph', label: 'Knowledge Graph' },
              { id: 'intelligence-hub', label: 'Research Hub' },
              { id: 'sources', label: copy.evidence },
              { id: 'about', label: 'About' },
            ] as const
          ).map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => navigateToView(nav.id)}
              className={`whitespace-nowrap shrink-0 ${
                view === nav.id ? 'text-[#084868] font-semibold' : ''
              }`}
            >
              {nav.label}
            </button>
          ))}
        </div>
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
          <div role="alert" className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
            <span>{loadError}</span>
            <button type="button" onClick={loadPlatformData} className="w-fit rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-[#084868] hover:bg-amber-100">Retry connection</button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-14">
        {view === 'intelligence' && (
          <>
            {/* KAKU signature landing hero */}
            <section className="kaku-hero relative isolate overflow-hidden rounded-[1.75rem] bg-[#062D43] text-white shadow-[0_28px_80px_-38px_rgba(8,72,104,0.65)]">
              <div className="kaku-hero-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
              <div className="relative grid min-h-[560px] grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
                <div className="relative z-10 flex flex-col justify-center px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
                  <div className="kaku-reveal inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/[0.07] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E2C47F]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D8B66A]" />
                    {copy.heroLabel}
                  </div>
                  <h1 className="kaku-reveal kaku-delay-1 mt-7 max-w-[720px] font-editorial text-[2.8rem] font-semibold leading-[1.02] tracking-[-0.045em] text-white sm:text-6xl xl:text-[4.5rem]">
                    {copy.heroFirst}<br />
                    <span className="text-[#D9B96F]">{copy.heroSecond}</span>
                  </h1>
                  <p className="kaku-reveal kaku-delay-2 mt-6 max-w-xl text-base leading-7 text-slate-200 sm:text-lg sm:leading-8">
                    {copy.heroDescription}
                  </p>
                  <form onSubmit={(event) => { event.preventDefault(); if (homepageQuery.trim()) askAssistant(homepageQuery.trim()); }} className="kaku-reveal kaku-delay-3 mt-7 flex flex-col gap-2 rounded-2xl border border-white/20 bg-white/[0.08] p-2 backdrop-blur sm:flex-row">
                    <label htmlFor="kaku-home-search" className="sr-only">{copy.searchLabel}</label>
                    <input id="kaku-home-search" value={homepageQuery} onChange={(event) => setHomepageQuery(event.target.value)} placeholder={copy.searchPlaceholder} className="min-h-12 min-w-0 flex-1 rounded-xl border-0 bg-white px-4 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:ring-2 focus:ring-[#D9B96F]" />
                    <button type="submit" className="min-h-12 rounded-xl bg-[#D0AA5E] px-5 text-sm font-bold text-[#102F3D] transition hover:bg-[#E3C47F]">{copy.research} →</button>
                  </form>
                  <div className="kaku-reveal kaku-delay-3 mt-5 flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={() => askAssistant("Give me a sourced overview of Ethiopia's most important current developments and opportunities.")} className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[#D0AA5E] px-5 py-3 text-sm font-bold text-[#102F3D] shadow-lg shadow-black/20 transition duration-300 hover:-translate-y-0.5 hover:bg-[#E3C47F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                      Explore with KAKU <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                    </button>
                    <button type="button" onClick={() => openDomain('economy')} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition duration-300 hover:border-white/60 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                      Explore intelligence
                    </button>
                  </div>
                  <div className="kaku-reveal kaku-delay-3 mt-9 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-[11px] font-medium tracking-wide text-slate-300">
                    <span>ECONOMY & TRADE</span><span>PLACES & CULTURE</span><span>DEVELOPMENT</span><span>OPPORTUNITY</span>
                  </div>
                </div>
                <div className="relative min-h-[300px] overflow-hidden lg:min-h-full">
                  <div className="kaku-hero-scenes absolute inset-0" aria-label="Ethiopian places and landscapes">
                    <img src="https://commons.wikimedia.org/wiki/Special:FilePath/Addis_Ababa_skyline.jpg?width=1600" alt="Addis Ababa skyline" className="kaku-hero-scene kaku-scene-1 absolute inset-0 h-full w-full object-cover object-center" fetchPriority="high" />
                    <img src="https://commons.wikimedia.org/wiki/Special:FilePath/GERD_Dam.jpg?width=1600" alt="Grand Ethiopian Renaissance Dam, official PMO photograph" className="kaku-hero-scene kaku-scene-2 absolute inset-0 h-full w-full object-cover object-center" loading="lazy" />
                    <img src="https://commons.wikimedia.org/wiki/Special:FilePath/Rock-Hewn_Churches%2C_Lalibela-107573.jpg?width=1200" alt="Lalibela rock-hewn heritage landscape" className="kaku-hero-scene kaku-scene-3 absolute inset-0 h-full w-full object-cover object-center" loading="lazy" />
                    <img src="https://commons.wikimedia.org/wiki/Special:FilePath/Simien_Mountains_National_Park_in_Ethiopia.jpg?width=1600" alt="Simien Mountains landscape" className="kaku-hero-scene kaku-scene-4 absolute inset-0 h-full w-full object-cover object-center" loading="lazy" />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#062D43] via-[#062D43]/20 to-transparent lg:bg-gradient-to-r lg:from-[#062D43] lg:via-[#062D43]/20 lg:to-transparent" />
                  <div className="absolute inset-x-5 bottom-5 sm:inset-x-8 sm:bottom-8">
                    <div className="max-w-[260px] rounded-2xl border border-white/20 bg-[#062D43]/75 p-4 shadow-2xl backdrop-blur-md">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#E2C47F]">{copy.connectedView}</p>
                      <p className="mt-1 font-editorial text-xl leading-tight text-white">{copy.connectedHeading}</p>
                      <p className="mt-2 text-xs leading-5 text-slate-200">{copy.connectedDescription}</p>
                      <p className="mt-2 text-[9px] uppercase tracking-wider text-slate-300">Photos: <a href="https://commons.wikimedia.org/wiki/File:Addis_Ababa_skyline.jpg" target="_blank" rel="noopener noreferrer" className="underline">Addis skyline — Simfan34, CC BY-SA 3.0</a> · <a href="https://commons.wikimedia.org/wiki/File:GERD_Dam.jpg" target="_blank" rel="noopener noreferrer" className="underline">GERD — PMO Ethiopia, public domain in Ethiopia</a> · <a href="https://commons.wikimedia.org/wiki/File:Rock-Hewn_Churches,_Lalibela-107573.jpg" target="_blank" rel="noopener noreferrer" className="underline">Lalibela — Francesco Bandarin / UNESCO, CC BY-SA 3.0 IGO</a> · <a href="https://commons.wikimedia.org/wiki/File:Simien_Mountains_National_Park_in_Ethiopia.jpg" target="_blank" rel="noopener noreferrer" className="underline">Simien — Barrowbob, CC BY-SA 4.0</a></p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <LatestNewsVisuals />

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

            {/* Opportunity discovery: research themes, not unsupported investment claims */}
            <section className="space-y-5" aria-labelledby="kaku-opportunities-title">
              <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-3xl space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2592B1]">Opportunity intelligence</p>
                  <h2 id="kaku-opportunities-title" className="font-editorial text-2xl font-semibold text-slate-900 sm:text-3xl">Find the signal behind the opportunity.</h2>
                  <p className="text-sm leading-6 text-slate-600">Explore sectors where Ethiopia’s resources, demand, infrastructure and capabilities intersect. These are research starting points — not guaranteed returns or verified investment recommendations.</p>
                </div>
                <button type="button" onClick={() => navigateToView('marketplace')} className="w-fit text-xs font-semibold text-[#084868] hover:text-[#2592B1]">Explore market intelligence →</button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { title: 'Agro-processing & food', detail: 'Coffee, oilseeds, pulses, horticulture and value-added food chains.', prompt: 'Research evidence-backed agro-processing and food value-chain opportunities in Ethiopia, including supply, demand, logistics, regulation and risks.' },
                  { title: 'Trade & logistics', detail: 'Export corridors, import substitution, warehousing and trade services.', prompt: 'Analyze Ethiopia trade and logistics opportunities using current source-linked evidence, including corridor constraints and risks.' },
                  { title: 'Tourism & hospitality', detail: 'Heritage, nature, cultural routes and visitor services.', prompt: 'Research Ethiopia tourism and hospitality opportunities by destination, demand evidence, access, seasonality and risks.' },
                  { title: 'Manufacturing & industry', detail: 'Industrial parks, inputs, production capacity and supplier networks.', prompt: 'Identify evidence-backed manufacturing opportunities in Ethiopia, considering industrial parks, inputs, demand, policy and infrastructure.' },
                  { title: 'Health & education', detail: 'Service access, workforce skills, training and quality supply.', prompt: 'Assess Ethiopia health and education service gaps and possible responsible private-sector opportunities using credible sources.' },
                  { title: 'Digital & clean energy', detail: 'Software, connectivity, distributed energy and productivity tools.', prompt: 'Research Ethiopia digital economy and clean energy opportunities, market constraints, regulation and adoption signals.' },
                ].map((item) => (
                  <article key={item.title} className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#2592B1]/50 hover:shadow-lg">
                    <h3 className="text-base font-semibold text-[#084868]">{item.title}</h3>
                    <p className="mt-2 min-h-10 text-xs leading-5 text-slate-600">{item.detail}</p>
                    <button type="button" onClick={() => askAssistant(item.prompt)} className="mt-4 text-xs font-semibold text-[#084868] group-hover:text-[#2592B1]">Investigate this sector →</button>
                  </article>
                ))}
              </div>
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

            {/* Central KAKU AI Research Workspace */}
            <ResearchAssistant externalPrompt={aiPromptTrigger} initialLanguage={uiLanguage} />

            {/* Ethiopia Economic Snapshot */}
            {loading ? (
              <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ) : (
              <EconomicSnapshot indicators={indicators} />
            )}
            <EconomicOutlook />
            <EthiopiaPrimaryEconomicDataPanel />

            {/* Authentic Editorial Spotlights */}
            <section className="space-y-6">
              <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1] mb-1">
                    Curated Country Discovery
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">
                    Commodities, Heritage & Landscapes
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openDomain('all')}
                  className="text-xs font-semibold text-[#084868] hover:text-[#2592B1] cursor-pointer"
                >
                  Browse All Briefings →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="aspect-[4/3] bg-slate-100">
                    <ImageWithFallback
                      src="https://commons.wikimedia.org/wiki/Special:FilePath/Coffee_beans_in_Ethiopia.jpg?width=1200"
                      alt="Coffee beans in Addis Ababa, Ethiopia"
                    />
                    <p className="px-2 py-1 text-[10px] text-slate-500">Photo: Ninaras · <a href="https://commons.wikimedia.org/wiki/File:Coffee_beans_in_Ethiopia.jpg" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA 4.0</a></p>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <p className="text-xs text-slate-500">Business & Trade · Sidama & Oromia</p>
                      <h3 className="text-lg font-semibold text-slate-900 font-editorial mt-1">
                        Arabica Coffee & Export Commodities
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                        Examine Ethiopia’s primary foreign-exchange commodities, coffee origin
                        corridors, and export regulatory pathways.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => askAssistant("What are Ethiopia's major exports and coffee regions?")}
                      className="text-xs font-semibold text-[#084868] hover:text-[#2592B1] text-left cursor-pointer"
                    >
                      Research Export Profile →
                    </button>
                  </div>
                </article>

                <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="aspect-[4/3] bg-slate-100">
                    <ImageWithFallback
                      src="https://commons.wikimedia.org/wiki/Special:FilePath/Rock-Hewn_Churches%2C_Lalibela-107573.jpg?width=1200"
                      alt="Monolithic carved volcanic stone heritage architecture in northern Ethiopia"
                    />
                    <p className="px-2 py-1 text-[10px] text-slate-500">Photo: Francesco Bandarin / UNESCO · <a href="https://commons.wikimedia.org/wiki/File:Rock-Hewn_Churches,_Lalibela-107573.jpg" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA 3.0 IGO</a></p>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <p className="text-xs text-slate-500">Heritage & Discovery · UNESCO Register</p>
                      <h3 className="text-lg font-semibold text-slate-900 font-editorial mt-1">
                        Ancient Architecture & Living Culture
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                        Explore Ethiopia’s UNESCO World Heritage sites from Lalibela and Axum to
                        Harar Jugol and the Gedeo Cultural Landscape.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openDomain('discovery')}
                      className="text-xs font-semibold text-[#084868] hover:text-[#2592B1] text-left cursor-pointer"
                    >
                      Explore Discovery Archive →
                    </button>
                  </div>
                </article>

                <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="aspect-[4/3] bg-slate-100">
                    <ImageWithFallback
                      src="https://commons.wikimedia.org/wiki/Special:FilePath/Simien_Mountains_National_Park_in_Ethiopia.jpg?width=1200"
                      alt="Simien Mountains highland escarpment at dawn in northern Ethiopia"
                    />
                    <p className="px-2 py-1 text-[10px] text-slate-500">Photo: Barrowbob · <a href="https://commons.wikimedia.org/wiki/File:Simien_Mountains_National_Park_in_Ethiopia.jpg" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA 4.0</a></p>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <p className="text-xs text-slate-500">Tourism & Ecology · Northern & Bale Highlands</p>
                      <h3 className="text-lg font-semibold text-slate-900 font-editorial mt-1">
                        National Parks & Highland Circuits
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                        Discover Simien and Bale Mountains ecosystems, regional flight routes, and
                        practical travel intelligence.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToView('projects')}
                      className="text-xs font-semibold text-[#084868] hover:text-[#2592B1] text-left cursor-pointer"
                    >
                      Open Live Ethiopia Map →
                    </button>
                  </div>
                </article>
              </div>
            </section>

            {/* Latest Verified Developments & Briefings */}
            <KnowledgeExplorer initialRecords={records} initialDomain="all" />
          </>
        )}

        {view === 'national' && <NationalIntelligenceView onAskAssistant={askAssistant} />}

        {view === 'graph' && <KnowledgeGraphView onAskAssistant={askAssistant} />}

        {view === 'domains' && (
          <DomainExperienceView initialDomain={selectedDomain} onAskAssistant={askAssistant} />
        )}

        {view === 'marketplace' && <BusinessMarketplaceView />}

        {view === 'intelligence-hub' && <MarketplaceIntelligenceHub />}

        {view === 'projects' && (
          <div className="space-y-14">
            <EthiopiaMap markers={markers} projects={projects} />
            <NationalProjectsTracker projects={projects} />
          </div>
        )}

        {view === 'sources' && <SourceRegistryView sources={sources} healthSummary={healthSummary} />}

        {view === 'about' && <AboutAndCommercialView tiers={tiers} />}

        {view === 'admin' && isEditorialUser && (
          <AdminConsole onDataChanged={loadPlatformData} />
        )}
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

function LatestNewsVisuals() {
  const [records, setRecords] = useState<KnowledgeRecordItem[]>([]);
  useEffect(() => {
    let active = true;
    apiFetch('/api/domains/news')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { records?: KnowledgeRecordItem[] } | null) => {
        if (active) setRecords((data?.records || []).slice(0, 6));
      })
      .catch(() => {
        if (active) setRecords([]);
      });
    return () => { active = false; };
  }, []);

  if (records.length === 0) return null;
  return (
    <section className="space-y-5" aria-labelledby="kaku-latest-news">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-[#2592B1]">Continuously collected · Source-linked</p>
          <h2 id="kaku-latest-news" className="text-2xl sm:text-3xl font-semibold text-slate-900">Latest from Ethiopia</h2>
          <p className="mt-1 text-sm text-slate-600">Live-collected reporting and official updates. AI research remains clearly marked pending editorial review.</p>
        </div>
        <a href="/domains/news" className="text-xs font-semibold text-[#084868] hover:text-[#2592B1]">Open news desk →</a>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {records.slice(0, 3).map((record) => (
          <article key={record.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {record.imageUrl ? (
              <img src={record.imageUrl} alt={`Publisher image for ${record.title}`} loading="lazy" referrerPolicy="no-referrer" className="aspect-[16/9] w-full object-cover bg-slate-100" />
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center bg-slate-100 px-5 text-center text-xs text-slate-500">No publisher image supplied for this story</div>
            )}
            <div className="space-y-2 p-4">
              <p className="text-[11px] text-slate-500">{record.sourceName} · {record.publishedAt}</p>
              <h3 className="text-base font-semibold leading-snug text-slate-900">{record.title}</h3>
              <p className="text-xs leading-5 text-slate-600 line-clamp-3">{record.summary}</p>
              {record.imageAttribution && <p className="text-[10px] text-slate-500">Image: {record.imageAttribution}</p>}
              <a href={record.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex text-xs font-semibold text-[#084868] hover:text-[#2592B1]">Original source →</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <KakuPlatform />
    </AuthProvider>
  );
}
