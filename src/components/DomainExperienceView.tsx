import { apiFetch } from '../lib/api';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  ExternalLink,
  Globe2,
  MapPin,
  PlusCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ClaimEvidenceItem,
  DomainDefinitionItem,
  DomainIntelligenceBundle,
  DomainProfileItem,
  EthiopiaRegionItem,
  KnowledgeRecordItem,
  NationalProjectItem,
} from '../types/kaku';
import { EthiopiaMap } from './EthiopiaMap';
import { EconomicSnapshot, NationalProjectsTracker } from './ProjectsAndEconomy';
import { VerificationLabel } from './VerificationLabel';

function RegionalComparison({ regions }: { regions: EthiopiaRegionItem[] }) {
  const [leftSlug, setLeftSlug] = useState(regions[0]?.slug ?? '');
  const [rightSlug, setRightSlug] = useState(regions[1]?.slug ?? regions[0]?.slug ?? '');
  const left = regions.find((region) => region.slug === leftSlug);
  const right = regions.find((region) => region.slug === rightSlug);
  if (regions.length < 2) return null;

  const dimensions: Array<{ label: string; key: keyof EthiopiaRegionItem }> = [
    { label: 'Administrative status', key: 'status' },
    { label: 'Capital', key: 'capital' },
    { label: 'Economic profile', key: 'economyHighlights' },
    { label: 'Agriculture & resources', key: 'agricultureHighlights' },
    { label: 'Education & skills', key: 'educationHighlights' },
    { label: 'Tourism & heritage', key: 'tourismHighlights' },
    { label: 'Geography', key: 'geographySummary' },
    { label: 'Major zones / sub-cities', key: 'majorZones' },
    { label: 'Major towns', key: 'majorTowns' },
    { label: 'Languages', key: 'languagesSpoken' },
    { label: 'Evidence coverage', key: 'coverageStatus' },
    { label: 'Known data gaps', key: 'dataGapsNote' },
  ];

  const display = (value: EthiopiaRegionItem[keyof EthiopiaRegionItem]) =>
    Array.isArray(value) ? value.join(', ') : String(value ?? 'Not documented');

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#BB9445]">Regional intelligence</p>
        <h3 className="mt-1 text-xl font-semibold text-slate-900 font-editorial">Compare Ethiopian regions</h3>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">Compare documented regional context across economy, agriculture, education, tourism and geography. These are descriptive profiles, not a ranking or a substitute for comparable regional statistics.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-medium text-slate-700">
          First region
          <select value={leftSlug} onChange={(event) => setLeftSlug(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
            {regions.map((region) => <option key={region.slug} value={region.slug}>{region.name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-xs font-medium text-slate-700">
          Compare with
          <select value={rightSlug} onChange={(event) => setRightSlug(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
            {regions.map((region) => <option key={region.slug} value={region.slug}>{region.name}</option>)}
          </select>
        </label>
      </div>
      {left && right && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th className="w-[22%] py-3 pr-3 text-slate-500">Dimension</th>
                <th className="w-[39%] px-3 py-3 text-[#084868]">{left.name}</th>
                <th className="w-[39%] px-3 py-3 text-[#084868]">{right.name}</th>
              </tr>
            </thead>
            <tbody>
              {dimensions.map((dimension) => (
                <tr key={dimension.key} className="border-b border-slate-100 align-top last:border-0">
                  <th scope="row" className="py-3 pr-3 text-left font-semibold text-slate-700">{dimension.label}</th>
                  <td className="px-3 py-3 leading-relaxed text-slate-600">{display(left[dimension.key])}</td>
                  <td className="px-3 py-3 leading-relaxed text-slate-600">{display(right[dimension.key])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <span>Regional profiles last checked according to each record’s own metadata.</span>
        {left && <a href={left.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[#084868] underline underline-offset-2">Source for {left.name}</a>}
        {right && right.slug !== left?.slug && <a href={right.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[#084868] underline underline-offset-2">Source for {right.name}</a>}
      </div>
    </section>
  );
}

function renderSourceLinks(content: string) {
  return content.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-[#084868] underline underline-offset-2 hover:text-[#2592B1]"
        >
          {part}
        </a>
      );
    }
    return part;
  });
}

const DOMAIN_COVER_IMAGES: Record<string, { image: string; alt: string; credit: string; source: string }> = {
  discovery: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rock-Hewn_Churches%2C_Lalibela-107573.jpg?width=1600',
    alt: 'Rock-hewn churches of Lalibela, Ethiopia',
    credit: 'Francesco Bandarin / UNESCO · CC BY-SA 3.0 IGO',
    source: 'https://commons.wikimedia.org/wiki/File:Rock-Hewn_Churches,_Lalibela-107573.jpg',
  },
  tourism: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Simien_Mountains_National_Park_in_Ethiopia.jpg?width=1600',
    alt: 'Simien Mountains National Park, Ethiopia',
    credit: 'Barrowbob · CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Simien_Mountains_National_Park_in_Ethiopia.jpg',
  },
  economy: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Addis_Ababa_skyline.jpg?width=1600',
    alt: 'Addis Ababa skyline',
    credit: 'Simfan34 · CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Addis_Ababa_skyline.jpg',
  },
  business: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Coffee_beans_in_Ethiopia.jpg?width=1600',
    alt: 'Coffee beans in Addis Ababa, Ethiopia',
    credit: 'Ninaras · CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Coffee_beans_in_Ethiopia.jpg',
  },
  investment: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Addis_Ababa_skyline.jpg?width=1600',
    alt: 'Addis Ababa skyline and urban economy',
    credit: 'Simfan34 · CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Addis_Ababa_skyline.jpg',
  },
  education: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/University_Campus_in_Addis_Ababa.jpg?width=1600',
    alt: 'University campus in Addis Ababa, Ethiopia',
    credit: 'Ninaras · CC BY 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:University_Campus_in_Addis_Ababa.jpg',
  },
  health: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/ET_Addis_asv2018-01_img04_Balcha_Hospital.jpg?width=1600',
    alt: 'Balcha Hospital in Addis Ababa, Ethiopia',
    credit: 'A. Savin · Free Art License',
    source: 'https://commons.wikimedia.org/wiki/File:ET_Addis_asv2018-01_img04_Balcha_Hospital.jpg',
  },
  living: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Addis_Ababa_skyline.jpg?width=1600',
    alt: 'Addis Ababa city skyline',
    credit: 'Simfan34 · CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Addis_Ababa_skyline.jpg',
  },
  news: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Addis_Ababa_skyline.jpg?width=1600',
    alt: 'Addis Ababa, Ethiopia — national news context image',
    credit: 'Simfan34 · CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Addis_Ababa_skyline.jpg',
  },
  infrastructure: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/GERD_Dam.jpg?width=1600',
    alt: 'Grand Ethiopian Renaissance Dam',
    credit: 'Prime Minister Office Ethiopia · Public domain in Ethiopia',
    source: 'https://commons.wikimedia.org/wiki/File:GERD_Dam.jpg',
  },
  government: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ethiopian_Parliament.jpg?width=1600',
    alt: 'Ethiopian House of Peoples’ Representatives',
    credit: 'Source identified as public domain by VOA',
    source: 'https://commons.wikimedia.org/wiki/File:Ethiopian_Parliament.jpg',
  },
  agriculture: {
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Coffee_beans_in_Ethiopia.jpg?width=1600',
    alt: 'Coffee beans produced in Ethiopia',
    credit: 'Ninaras · CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Coffee_beans_in_Ethiopia.jpg',
  },
};

const FALLBACK_DOMAIN_TABS: Array<{ id: string; label: string }> = [
  { id: 'discovery', label: 'Discovery & Culture' },
  { id: 'tourism', label: 'Tourism' },
  { id: 'economy', label: 'Economy' },
  { id: 'business', label: 'Business & Trade' },
  { id: 'investment', label: 'Investment' },
  { id: 'education', label: 'Education & Careers' },
  { id: 'health', label: 'Health & Society' },
  { id: 'living', label: 'Living & Working' },
  { id: 'news', label: 'News & Developments' },
  { id: 'infrastructure', label: 'Infrastructure & Projects' },
  { id: 'government', label: 'Government & Policy' },
  { id: 'agriculture', label: 'Agriculture & Resources' },
];

interface RegionDetailPayload {
  region: EthiopiaRegionItem;
  profiles: DomainProfileItem[];
  records: KnowledgeRecordItem[];
  projects: NationalProjectItem[];
  entities: Array<{
    id: number;
    slug: string;
    name: string;
    entityType: string;
    primaryDomain: string;
    summary: string;
    officialUrl: string | null;
  }>;
}

export function DomainExperienceView({
  initialDomain = 'discovery',
  onAskAssistant,
}: {
  initialDomain?: string;
  onAskAssistant: (prompt: string) => void;
}) {
  const normalizedInitial =
    initialDomain && initialDomain !== 'all' ? initialDomain : 'discovery';

  const [domainTabs, setDomainTabs] = useState<Array<{ id: string; label: string }>>(FALLBACK_DOMAIN_TABS);
  const [activeDomain, setActiveDomain] = useState<string>(normalizedInitial);
  const [bundle, setBundle] = useState<DomainIntelligenceBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters inside active domain
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [regionTypeFilter, setRegionTypeFilter] = useState<'all' | 'regional_state' | 'chartered_city'>('all');

  // Modals
  const [selectedProfile, setSelectedProfile] = useState<DomainProfileItem | null>(null);
  const [selectedRegionSlug, setSelectedRegionSlug] = useState<string | null>(null);
  const [regionDetail, setRegionDetail] = useState<RegionDetailPayload | null>(null);
  const [regionLoading, setRegionLoading] = useState<boolean>(false);

  const [selectedRecordSlug, setSelectedRecordSlug] = useState<string | null>(null);
  const [recordDetail, setRecordDetail] = useState<KnowledgeRecordItem | null>(null);
  const [recordEvidence, setRecordEvidence] = useState<ClaimEvidenceItem[]>([]);
  const [recordLoading, setRecordLoading] = useState<boolean>(false);

  // Submission modal state
  const [submissionOpen, setSubmissionOpen] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submissionResult, setSubmissionResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [submissionForm, setSubmissionForm] = useState({
    submissionType: 'knowledge_correction',
    domain: normalizedInitial,
    region: 'National',
    title: '',
    organizationName: '',
    summary: '',
    sourceUrl: '',
    submitterName: '',
    submitterEmail: '',
  });

  useEffect(() => {
    const next = initialDomain && initialDomain !== 'all' ? initialDomain : 'discovery';
    setActiveDomain(next);
  }, [initialDomain]);

  useEffect(() => {
    apiFetch('/api/domains')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { domains?: DomainDefinitionItem[] } | null) => {
        if (json?.domains && json.domains.length > 0) {
          setDomainTabs(json.domains.map((d) => ({ id: d.id, label: d.label })));
        }
      })
      .catch(() => {
        // Keep fallback 12 tabs
      });
  }, []);

  useEffect(() => {
    let active = true;
    const loadBundle = async () => {
      setLoading(true);
      setLoadError(null);
      setCategoryFilter('all');
      setRegionFilter('all');
      setSearchQuery('');
      try {
        const res = await apiFetch(`/api/domains/${encodeURIComponent(activeDomain)}`);
        if (!res.ok) {
          throw new Error('Failed to load domain intelligence bundle.');
        }
        const json = (await res.json()) as DomainIntelligenceBundle;
        if (active) {
          setBundle(json);
          setSubmissionForm((prev) => ({ ...prev, domain: json.definition.id }));
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load domain data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadBundle();
    return () => {
      active = false;
    };
  }, [activeDomain]);

  const openRegionDossier = async (slug: string) => {
    setSelectedRegionSlug(slug);
    setRegionLoading(true);
    setRegionDetail(null);
    try {
      const res = await apiFetch(`/api/regions/${encodeURIComponent(slug)}`);
      if (res.ok) {
        setRegionDetail((await res.json()) as RegionDetailPayload);
      }
    } finally {
      setRegionLoading(false);
    }
  };

  const openRecordDossier = async (slug: string) => {
    setSelectedRecordSlug(slug);
    setRecordLoading(true);
    setRecordDetail(null);
    setRecordEvidence([]);
    try {
      const res = await apiFetch(`/api/knowledge/${encodeURIComponent(slug)}`);
      if (res.ok) {
        const json = (await res.json()) as {
          record: KnowledgeRecordItem;
          evidence: ClaimEvidenceItem[];
        };
        setRecordDetail(json.record);
        setRecordEvidence(json.evidence || []);
      }
    } finally {
      setRecordLoading(false);
    }
  };

  const handleSubmitContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmissionResult(null);
    try {
      const res = await apiFetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionForm),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setSubmissionResult({ ok: false, text: json.error || 'Submission rejected.' });
        return;
      }
      setSubmissionResult({
        ok: true,
        text: json.message || 'Submitted to editorial verification queue.',
      });
      setSubmissionForm({
        submissionType: 'knowledge_correction',
        domain: activeDomain,
        region: 'National',
        title: '',
        organizationName: '',
        summary: '',
        sourceUrl: '',
        submitterName: '',
        submitterEmail: '',
      });
    } catch {
      setSubmissionResult({ ok: false, text: 'Network error submitting contribution.' });
    } finally {
      setSubmitting(false);
    }
  };

  const availableRegionsInProfiles = useMemo(() => {
    if (!bundle) return [];
    const set = new Set<string>();
    for (const p of bundle.profiles) {
      if (p.region) set.add(p.region);
    }
    return ['all', ...Array.from(set).sort()];
  }, [bundle]);

  const filteredProfiles = useMemo(() => {
    if (!bundle) return [];
    const q = searchQuery.trim().toLowerCase();
    return bundle.profiles.filter((p) => {
      const catOk = categoryFilter === 'all' || p.category === categoryFilter;
      const regOk = regionFilter === 'all' || p.region === regionFilter;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q) ||
        (p.zoneOrCity || '').toLowerCase().includes(q) ||
        p.alternativeNames.some((a) => a.toLowerCase().includes(q));
      return catOk && regOk && qOk;
    });
  }, [bundle, categoryFilter, regionFilter, searchQuery]);

  const filteredRecords = useMemo(() => {
    if (!bundle) return [];
    const q = searchQuery.trim().toLowerCase();
    return bundle.records.filter((r) => {
      const regOk =
        regionFilter === 'all' ||
        (r.region || '').toLowerCase().includes(regionFilter.toLowerCase());
      const qOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.sourceName.toLowerCase().includes(q);
      return regOk && qOk;
    });
  }, [bundle, regionFilter, searchQuery]);

  const filteredRegions = useMemo(() => {
    if (!bundle?.regions) return [];
    const q = searchQuery.trim().toLowerCase();
    return bundle.regions.filter((reg) => {
      const typeOk = regionTypeFilter === 'all' || reg.status === regionTypeFilter;
      const qOk =
        !q ||
        reg.name.toLowerCase().includes(q) ||
        reg.capital.toLowerCase().includes(q) ||
        reg.majorZones.some((z) => z.toLowerCase().includes(q)) ||
        reg.majorTowns.some((t) => t.toLowerCase().includes(q)) ||
        reg.languagesSpoken.some((l) => l.toLowerCase().includes(q)) ||
        reg.communities.some((c) => c.toLowerCase().includes(q));
      return typeOk && qOk;
    });
  }, [bundle, regionTypeFilter, searchQuery]);

  // Extract Economy sector breakdown bars from indicators (strictly factual numeric parsing)
  const economyComparisonBars = useMemo(() => {
    if (activeDomain !== 'economy' || !bundle) return [];
    const targetCodes = [
      'WB_AGRICULTURE_GDP',
      'WB_INDUSTRY_GDP',
      'WB_SERVICES_GDP',
      'WB_EXPORTS_GDP',
      'WB_IMPORTS_GDP',
    ];
    return targetCodes
      .map((code) => bundle.indicators.find((i) => i.code === code))
      .filter((i): i is NonNullable<typeof i> => Boolean(i))
      .map((ind) => {
        const numeric = Number.parseFloat(ind.value.replace(/[^0-9.-]/g, ''));
        return {
          ...ind,
          numeric: Number.isFinite(numeric) ? Math.min(100, Math.max(0, numeric)) : 0,
        };
      });
  }, [activeDomain, bundle]);

  const domainCover = DOMAIN_COVER_IMAGES[activeDomain];

  return (
    <section className="space-y-10">
      {/* 12-Domain Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1]">
              KAKU Ethiopia · 12 Intelligence Experiences
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 font-editorial">
              Explore Ethiopia by Domain & Region
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmissionResult(null);
              setSubmissionOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#084868] border border-[#084868]/30 bg-[#F8FAFB] rounded-lg hover:border-[#084868] transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Submit Knowledge / Listing</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {domainTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveDomain(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                activeDomain === tab.id
                  ? 'bg-[#084868] text-white border-[#084868]'
                  : 'bg-[#F8FAFB] text-slate-700 border-slate-200 hover:border-[#084868] hover:text-[#084868]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loadError && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm">
          {loadError}
        </div>
      )}

      {loading || !bundle ? (
        <div className="space-y-6">
          <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-52 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-12">
          {domainCover && (
            <figure className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src={domainCover.image}
                alt={domainCover.alt}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="aspect-[21/7] min-h-40 w-full object-cover"
              />
              <figcaption className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 text-[10px] text-slate-500">
                <span>{domainCover.alt} · {domainCover.credit}</span>
                <a href={domainCover.source} target="_blank" rel="noopener noreferrer" className="shrink-0 font-medium text-[#084868] underline">
                  Image source & licence
                </a>
              </figcaption>
            </figure>
          )}
          {/* Domain Hero Overview & AI Prompts */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-4">
                <div>
                  <p className="text-xs font-semibold tracking-widest uppercase text-[#BB9445]">
                    {bundle.definition.label}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 font-editorial mt-1">
                    {bundle.definition.subtitle}
                  </h2>
                </div>
                <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                  {bundle.definition.overview}
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                  {bundle.definition.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#2592B1] font-bold mt-0.5">·</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-4 bg-[#F8FAFB] border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Structured Profiles</span>
                    <span className="text-xl font-semibold font-mono tabular-nums text-[#084868]">
                      {bundle.profiles.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Briefings & News</span>
                    <span className="text-xl font-semibold font-mono tabular-nums text-[#084868]">
                      {bundle.records.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Canonical Entities</span>
                    <span className="text-xl font-semibold font-mono tabular-nums text-slate-900">
                      {bundle.entities.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Live Source Records</span>
                    <span className="text-xl font-semibold font-mono tabular-nums text-slate-900">
                      {bundle.liveRecordsCount}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#BB9445]" />
                    <span>Ask KAKU AI about {bundle.definition.label}</span>
                  </p>
                  <div className="space-y-1.5">
                    {bundle.definition.suggestedPrompts.map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onAskAssistant(prompt)}
                        className="w-full text-left px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 hover:border-[#084868] hover:text-[#084868] transition-colors cursor-pointer"
                      >
                        {prompt} →
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {bundle.definition.disclaimer && (
              <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{bundle.definition.disclaimer}</span>
              </div>
            )}
          </div>

          {/* Search, Category & Region Filter Toolbar */}
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
                {bundle.definition.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      categoryFilter === cat.id
                        ? 'bg-white text-[#084868] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${bundle.definition.label.toLowerCase()}...`}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
                  />
                </div>

                {availableRegionsInProfiles.length > 2 && (
                  <select
                    aria-label="Filter by Ethiopian region"
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
                  >
                    {availableRegionsInProfiles.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg === 'all' ? 'All Regions' : reg}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Structured Domain Profiles Grid */}
            {filteredProfiles.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                No structured profiles match your current filter in {bundle.definition.label}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProfiles.map((prof) => (
                  <article
                    key={prof.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-[#2592B1] transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <VerificationLabel status={prof.verificationStatus} />
                        <span className="font-mono tabular-nums text-slate-400">
                          {prof.lastVerifiedAt}
                        </span>
                      </div>

                      <div>
                        <p className="text-xs text-[#2592B1] font-medium">
                          {prof.subcategory} · {prof.region}
                        </p>
                        <h3 className="text-lg font-semibold text-slate-900 font-editorial mt-1 leading-snug">
                          <button
                            type="button"
                            onClick={() => setSelectedProfile(prof)}
                            className="text-left hover:text-[#084868] cursor-pointer"
                          >
                            {prof.title}
                          </button>
                        </h3>
                        {prof.alternativeNames.length > 0 && (
                          <p className="text-xs text-slate-500 mt-0.5">
                            Also known as: {prof.alternativeNames.join(' · ')}
                          </p>
                        )}
                      </div>

                      <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                        {prof.summary}
                      </p>

                      {prof.latitude !== null && prof.longitude !== null && (
                        <p className="text-xs font-mono tabular-nums text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#2592B1]" />
                          <span>
                            {prof.latitude.toFixed(4)}° N, {prof.longitude.toFixed(4)}° E
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 truncate pr-2">{prof.sourceName}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedProfile(prof)}
                        className="font-semibold text-[#084868] hover:text-[#2592B1] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open Profile →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Discovery Domain: Full 14-Region & Chartered Cities Administrative Hierarchy */}
          {activeDomain === 'discovery' && bundle.regions.length > 0 && (
            <section className="space-y-6 pt-4 border-t border-slate-200">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1] mb-1">
                    Geographic & Administrative Hierarchy
                  </p>
                  <h3 className="text-2xl font-semibold text-slate-900 font-editorial">
                    Ethiopia → 12 Regional States & 2 Chartered Cities
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                    Explore every federal region and chartered city with administrative zones, major
                    towns, languages spoken, communities, sectoral highlights, and transparent data
                    coverage assessments.
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs w-fit">
                  {(
                    [
                      { id: 'all', label: `All (${bundle.regions.length})` },
                      { id: 'regional_state', label: 'Regional States (12)' },
                      { id: 'chartered_city', label: 'Chartered Cities (2)' },
                    ] as const
                  ).map((rt) => (
                    <button
                      key={rt.id}
                      type="button"
                      onClick={() => setRegionTypeFilter(rt.id)}
                      className={`px-3 py-1.5 rounded-md font-medium cursor-pointer whitespace-nowrap ${
                        regionTypeFilter === rt.id
                          ? 'bg-white text-[#084868] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {rt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredRegions.map((reg) => (
                  <article
                    key={reg.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4 hover:border-[#084868] transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold uppercase tracking-wide text-[#084868]">
                          {reg.status === 'chartered_city' ? 'Chartered City' : 'Regional State'}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-medium ${
                            reg.coverageStatus === 'well_covered'
                              ? 'text-[#084868]'
                              : reg.coverageStatus === 'partial'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }`}
                        >
                          Coverage: {reg.coverageStatus.replace('_', ' ')}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-lg font-semibold text-slate-900 font-editorial">
                          {reg.name}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Capital: <strong className="text-slate-700">{reg.capital}</strong>
                          {reg.localNames?.am ? ` · ${reg.localNames.am}` : ''}
                          {reg.localNames?.om ? ` · ${reg.localNames.om}` : ''}
                        </p>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {reg.geographySummary}
                      </p>

                      <div className="text-xs space-y-1 text-slate-600">
                        <p>
                          <strong className="text-slate-800">Zones / Sub-cities:</strong>{' '}
                          {reg.majorZones.slice(0, 4).join(', ')}
                          {reg.majorZones.length > 4 ? ` (+${reg.majorZones.length - 4} more)` : ''}
                        </p>
                        <p>
                          <strong className="text-slate-800">Languages:</strong>{' '}
                          {reg.languagesSpoken.join(', ')}
                        </p>
                      </div>

                      <p className="text-[11px] text-amber-900 bg-amber-50/70 border border-amber-200/70 rounded-lg p-2.5">
                        <strong>Coverage Gap Note:</strong> {reg.dataGapsNote}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums text-slate-400">
                        {reg.majorTowns.length} towns indexed
                      </span>
                      <button
                        type="button"
                        onClick={() => openRegionDossier(reg.slug)}
                        className="font-semibold text-[#084868] hover:text-[#2592B1] cursor-pointer"
                      >
                        Inspect Region Dossier →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {activeDomain === 'discovery' && bundle.regions.length > 1 && (
            <RegionalComparison regions={bundle.regions} />
          )}

          {/* Economy Domain: Sectoral Comparison Bars & Official vs Forecast vs Pending Snapshot */}
          {activeDomain === 'economy' && economyComparisonBars.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1] mb-1">
                  World Bank WDI Live API Breakdown
                </p>
                <h3 className="text-xl font-semibold text-slate-900 font-editorial">
                  Ethiopian GDP Sector Composition & External Trade Share
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Actual national accounts percentages from World Bank Open Data API — strictly
                  separated from IMF WEO forecasts and pending ESS domestic portal indicators.
                </p>
              </div>
              <div className="space-y-4">
                {economyComparisonBars.map((bar) => (
                  <div key={bar.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {bar.label}{' '}
                        <span className="text-slate-400 font-normal">({bar.reportingPeriod})</span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-[#084868]">
                        {bar.value}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#084868] rounded-full transition-all"
                        style={{ width: `${Math.min(100, bar.numeric)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Economic Indicators relevant to this domain */}
          {bundle.indicators.length > 0 && (
            <EconomicSnapshot indicators={bundle.indicators} />
          )}

          {/* National Projects Tracker (when relevant, especially Infrastructure & Investment) */}
          {bundle.projects.length > 0 && (
            <NationalProjectsTracker projects={bundle.projects} />
          )}

          {/* Interactive Geographic Map (when domain has mapped sites/projects) */}
          {bundle.mapMarkers.length > 0 && (
            <EthiopiaMap markers={bundle.mapMarkers} projects={bundle.projects} />
          )}

          {/* Connected Canonical Entities in Knowledge Graph */}
          {bundle.entities.length > 0 && (
            <section className="space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1]">
                  Canonical Knowledge Graph Links
                </p>
                <h3 className="text-xl font-semibold text-slate-900 font-editorial">
                  Connected Ethiopian Entities in {bundle.definition.label}
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {bundle.entities.map((ent) => (
                  <div
                    key={ent.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="uppercase tracking-wide font-semibold text-[#084868]">
                        {ent.entityType}
                      </span>
                      <span className="text-slate-400">{ent.region || 'National'}</span>
                    </div>
                    <h4 className="text-base font-semibold text-slate-900 font-editorial">
                      {ent.name}
                    </h4>
                    <p className="text-xs text-slate-600 line-clamp-3">{ent.summary}</p>
                    {ent.officialUrl && (
                      <a
                        href={ent.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#084868] hover:text-[#2592B1]"
                      >
                        <span>Official Reference</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Connected Live & Verified Briefings / News Records */}
          <section className="space-y-4">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1]">
                  Live & Reference Knowledge Records
                </p>
                <h3 className="text-xl font-semibold text-slate-900 font-editorial">
                  Published Briefings & Source Monitoring ({filteredRecords.length})
                </h3>
              </div>
            </div>

            {filteredRecords.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-xs text-slate-500">
                No matching `knowledge_records` articles in this domain filter yet. Refer to the
                structured domain profiles above or run source collectors from the Admin Console.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredRecords.slice(0, 18).map((rec) => (
                  <article
                    key={rec.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3"
                  >
                    {rec.imageUrl && (
                      <figure className="-mx-5 -mt-5 overflow-hidden border-b border-slate-100">
                        <img
                          src={rec.imageUrl}
                          alt={`Source image for ${rec.title}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="aspect-[16/9] w-full object-cover bg-slate-100"
                        />
                        {rec.imageAttribution && (
                          <figcaption className="px-3 py-1.5 text-[10px] text-slate-500">
                            Image: {rec.imageAttribution} ·{' '}
                            {rec.imageSourceUrl ? (
                              <a href={rec.imageSourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#084868]">
                                Original story
                              </a>
                            ) : 'Source attribution'}
                          </figcaption>
                        )}
                      </figure>
                    )}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <VerificationLabel status={rec.verificationStatus} />
                        <span className="font-mono tabular-nums">{rec.publishedAt}</span>
                      </div>
                      <h4 className="text-base font-semibold text-slate-900 font-editorial leading-snug">
                        <button
                          type="button"
                          onClick={() => openRecordDossier(rec.slug)}
                          className="text-left hover:text-[#084868] cursor-pointer"
                        >
                          {rec.title}
                        </button>
                      </h4>
                      <p className="text-xs text-slate-500">
                        {rec.sourceName} ·{' '}
                        <span className={rec.dataOrigin === 'live_collected' ? 'text-[#084868] font-medium' : 'text-amber-800'}>
                          {rec.dataOrigin === 'live_collected' ? 'Live Collected' : 'Reference Baseline'}
                        </span>
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-3">
                        {rec.summary}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-400">{rec.region || 'National'}</span>
                      <button
                        type="button"
                        onClick={() => openRecordDossier(rec.slug)}
                        className="font-semibold text-[#084868] hover:text-[#2592B1] cursor-pointer"
                      >
                        Read Dossier →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Commercial Directory Isolation Notice (Business / Investment / Tourism) */}
          {bundle.commercialListings.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <p className="text-xs font-semibold tracking-widest uppercase text-[#BB9445]">
                  Strictly Isolated Commercial Directory
                </p>
                <h3 className="text-lg font-semibold text-slate-900 font-editorial mt-1">
                  Disclosed Partner & Sector Directory Entries
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Commercial directory entries and disclosed sponsored listings are strictly separated
                  from KAKU factual search ranking, verification statuses, and AI research synthesis.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bundle.commercialListings.map((cl) => (
                  <div
                    key={cl.id}
                    className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#084868]">
                        {cl.disclosureLabel || 'Commercial Directory Entry'}
                      </span>
                      <span className="text-slate-500">{cl.region}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">{cl.name}</h4>
                    <p className="text-xs text-slate-600">{cl.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Structured Profile Detail Modal */}
      {selectedProfile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <VerificationLabel status={selectedProfile.verificationStatus} />
                  <span>·</span>
                  <span>{selectedProfile.subcategory}</span>
                  <span>·</span>
                  <span>{selectedProfile.region}</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">
                    Verified {selectedProfile.lastVerifiedAt}
                  </span>
                </div>
                <h3 className="text-2xl font-semibold text-slate-900 font-editorial">
                  {selectedProfile.title}
                </h3>
                {selectedProfile.alternativeNames.length > 0 && (
                  <p className="text-xs text-slate-500">
                    Alternative / Local Names: {selectedProfile.alternativeNames.join(', ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close profile"
                onClick={() => setSelectedProfile(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
              {selectedProfile.summary}
            </p>

            {selectedProfile.details && (
              <div className="space-y-4 text-xs sm:text-sm text-slate-700">
                {selectedProfile.details.historicalSignificance && (
                  <div className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-4">
                    <strong className="text-slate-900 block mb-1">Historical Significance</strong>
                    <p className="leading-relaxed">{selectedProfile.details.historicalSignificance}</p>
                  </div>
                )}
                {selectedProfile.details.culturalSignificance && (
                  <div className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-4">
                    <strong className="text-slate-900 block mb-1">Cultural & Social Significance</strong>
                    <p className="leading-relaxed">{selectedProfile.details.culturalSignificance}</p>
                  </div>
                )}
                {(selectedProfile.details.languageFamily ||
                  selectedProfile.details.writingSystem ||
                  selectedProfile.details.regionalUse) && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFB] border border-slate-200 rounded-lg p-4">
                    <div>
                      <span className="text-slate-500 block">Language Family</span>
                      <span className="font-medium text-slate-900">
                        {selectedProfile.details.languageFamily || 'Not specified'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Writing System</span>
                      <span className="font-medium text-slate-900">
                        {selectedProfile.details.writingSystem || 'Not specified'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Regional Use</span>
                      <span className="font-medium text-slate-900">
                        {selectedProfile.details.regionalUse || selectedProfile.region}
                      </span>
                    </div>
                  </div>
                )}
                {selectedProfile.details.naturalAttractions &&
                  selectedProfile.details.naturalAttractions.length > 0 && (
                    <div>
                      <strong className="text-slate-900 block mb-1">Key Sites & Attractions</strong>
                      <ul className="list-disc pl-5 space-y-1">
                        {selectedProfile.details.naturalAttractions.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                {selectedProfile.details.thingsToDo &&
                  selectedProfile.details.thingsToDo.length > 0 && (
                    <div>
                      <strong className="text-slate-900 block mb-1">Documented Activities</strong>
                      <ul className="list-disc pl-5 space-y-1">
                        {selectedProfile.details.thingsToDo.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                {selectedProfile.details.keyPrograms &&
                  selectedProfile.details.keyPrograms.length > 0 && (
                    <div>
                      <strong className="text-slate-900 block mb-1">Core Programs & Scope</strong>
                      <ul className="list-disc pl-5 space-y-1">
                        {selectedProfile.details.keyPrograms.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                {selectedProfile.details.nearbyDestinations &&
                  selectedProfile.details.nearbyDestinations.length > 0 && (
                    <p>
                      <strong className="text-slate-900">Nearby Destinations:</strong>{' '}
                      {selectedProfile.details.nearbyDestinations.join(' · ')}
                    </p>
                  )}
                {selectedProfile.details.transportAccess && (
                  <p>
                    <strong className="text-slate-900">Transport & Access:</strong>{' '}
                    {selectedProfile.details.transportAccess}
                  </p>
                )}
                {selectedProfile.details.bestSeason && (
                  <p>
                    <strong className="text-slate-900">Best Season:</strong>{' '}
                    {selectedProfile.details.bestSeason}
                  </p>
                )}
                {selectedProfile.details.regulatoryBasis && (
                  <p>
                    <strong className="text-slate-900">Regulatory / Legal Basis:</strong>{' '}
                    {selectedProfile.details.regulatoryBasis}
                  </p>
                )}
                {selectedProfile.details.accommodationNote && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <strong>Accommodation & Operator Honesty Note:</strong>{' '}
                    {selectedProfile.details.accommodationNote}
                  </p>
                )}
                {selectedProfile.details.travelAdvisory && (
                  <p className="text-xs text-amber-950 bg-amber-50/80 border border-amber-200 rounded-lg p-3">
                    <strong>Travel & Safety Advisory:</strong>{' '}
                    {selectedProfile.details.travelAdvisory}
                  </p>
                )}
                {selectedProfile.details.dataAvailabilityNote && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <strong>Evidence & Coverage Note:</strong>{' '}
                    {selectedProfile.details.dataAvailabilityNote}
                  </p>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-slate-500">
                Primary Attribution: {selectedProfile.sourceName}
              </span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    const q = `Tell me more about ${selectedProfile.title} in ${selectedProfile.region} based on Ethiopian evidence.`;
                    setSelectedProfile(null);
                    onAskAssistant(q);
                  }}
                  className="font-semibold text-[#2592B1] hover:text-[#084868] cursor-pointer"
                >
                  Ask KAKU AI →
                </button>
                <a
                  href={selectedProfile.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#084868] hover:text-[#2592B1]"
                >
                  <span>Original Source</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 14-Region Hierarchy Dossier Modal */}
      {selectedRegionSlug && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              {regionDetail ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#2592B1]">
                    {regionDetail.region.status === 'chartered_city'
                      ? 'Federal Chartered City'
                      : 'Ethiopian Regional State'}{' '}
                    · Coverage: {regionDetail.region.coverageStatus.replace('_', ' ')}
                  </p>
                  <h3 className="text-2xl font-semibold text-slate-900 font-editorial mt-1">
                    {regionDetail.region.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Capital: {regionDetail.region.capital}
                    {regionDetail.region.localNames?.am ? ` · ${regionDetail.region.localNames.am}` : ''}
                    {regionDetail.region.localNames?.om ? ` · ${regionDetail.region.localNames.om}` : ''}
                  </p>
                </div>
              ) : (
                <div className="text-sm text-slate-500">Loading region intelligence dossier...</div>
              )}

              <button
                type="button"
                aria-label="Close region dossier"
                onClick={() => {
                  setSelectedRegionSlug(null);
                  setRegionDetail(null);
                }}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {regionLoading || !regionDetail ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Loading administrative hierarchy, profiles, and projects...
              </div>
            ) : (
              <div className="space-y-6 text-xs sm:text-sm text-slate-700">
                <p className="leading-relaxed">{regionDetail.region.geographySummary}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-4 space-y-2">
                    <h4 className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-[#084868]" />
                      <span>Administrative Zones / Sub-Cities ({regionDetail.region.majorZones.length})</span>
                    </h4>
                    <p className="text-xs leading-relaxed">
                      {regionDetail.region.majorZones.join(' · ')}
                    </p>
                  </div>
                  <div className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-4 space-y-2">
                    <h4 className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#2592B1]" />
                      <span>Major Cities & Towns ({regionDetail.region.majorTowns.length})</span>
                    </h4>
                    <p className="text-xs leading-relaxed">
                      {regionDetail.region.majorTowns.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                    <strong className="text-slate-900 block">Languages Spoken</strong>
                    <p>{regionDetail.region.languagesSpoken.join(', ')}</p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                    <strong className="text-slate-900 block">Communities Represented</strong>
                    <p>{regionDetail.region.communities.join(', ')}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                    <strong className="text-slate-900 block">Economy & Trade</strong>
                    <p>{regionDetail.region.economyHighlights}</p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                    <strong className="text-slate-900 block">Agriculture & Resources</strong>
                    <p>{regionDetail.region.agricultureHighlights}</p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                    <strong className="text-slate-900 block">Tourism & Heritage</strong>
                    <p>{regionDetail.region.tourismHighlights}</p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                    <strong className="text-slate-900 block">Education & Research</strong>
                    <p>{regionDetail.region.educationHighlights}</p>
                  </div>
                </div>

                <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-950">
                  <strong>Transparent Coverage & Gaps Note:</strong>{' '}
                  {regionDetail.region.dataGapsNote}
                </div>

                {regionDetail.profiles.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Connected Domain Profiles ({regionDetail.profiles.length})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {regionDetail.profiles.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedRegionSlug(null);
                            setSelectedProfile(p);
                          }}
                          className="text-left p-3 bg-[#F8FAFB] border border-slate-200 rounded-lg hover:border-[#084868] cursor-pointer"
                        >
                          <span className="text-[11px] uppercase text-[#2592B1] font-semibold">
                            {p.domain} · {p.subcategory}
                          </span>
                          <p className="text-sm font-semibold text-slate-900">{p.title}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Source: {regionDetail.region.sourceName}</span>
                  <a
                    href={regionDetail.region.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#084868] hover:text-[#2592B1]"
                  >
                    <span>Official Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Knowledge Record Dossier Modal */}
      {selectedRecordSlug && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              {recordDetail ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <VerificationLabel status={recordDetail.verificationStatus} />
                    <span>·</span>
                    <span className="font-mono tabular-nums">{recordDetail.publishedAt}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 font-editorial">
                    {recordDetail.title}
                  </h3>
                </div>
              ) : (
                <div className="text-sm text-slate-500">Loading knowledge dossier...</div>
              )}
              <button
                type="button"
                aria-label="Close knowledge dossier"
                onClick={() => setSelectedRecordSlug(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {recordLoading || !recordDetail ? (
              <div className="py-10 text-center text-sm text-slate-500">Retrieving record...</div>
            ) : (
              <div className="space-y-4 text-sm text-slate-700">
                <p className="font-medium text-slate-900">{recordDetail.summary}</p>
                <p className="whitespace-pre-line leading-relaxed">{renderSourceLinks(recordDetail.content || '')}</p>
                {recordEvidence.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Corroborating & Disputing Evidence ({recordEvidence.length})
                    </h4>
                    {recordEvidence.map((ev) => (
                      <div key={ev.id} className="p-3 bg-[#F8FAFB] border border-slate-200 rounded-lg text-xs space-y-1">
                        <div className="font-semibold text-[#084868]">
                          {ev.stance} · {ev.sourcePublisher} ({ev.publishedDate})
                        </div>
                        <p>{ev.claim}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Attribution: {recordDetail.sourceName}</span>
                  <a
                    href={recordDetail.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#084868]"
                  >
                    <span>Original Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Community / Institution Submission Modal */}
      {submissionOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#2592B1]">
                  Editorial Verification Intake
                </p>
                <h3 className="text-xl font-semibold text-slate-900 font-editorial mt-0.5">
                  Contribute Ethiopian Knowledge or Regional Update
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  All public, institutional, and business submissions enter an editorial queue and are
                  verified against public evidence before publication.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close submission form"
                onClick={() => setSubmissionOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submissionResult && (
              <div
                className={`rounded-lg p-3 text-xs border ${
                  submissionResult.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {submissionResult.text}
              </div>
            )}

            <form onSubmit={handleSubmitContribution} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Submission Type</span>
                  <select
                    value={submissionForm.submissionType}
                    onChange={(e) =>
                      setSubmissionForm({ ...submissionForm, submissionType: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="knowledge_correction">Knowledge Correction / Fact Update</option>
                    <option value="tourism_destination">Tourism Destination / Site</option>
                    <option value="institution_profile">University / Health / Public Institution</option>
                    <option value="business_listing">Business / Exporter Directory Request</option>
                    <option value="regional_update">Regional / Zone / Town Update</option>
                  </select>
                </label>

                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Domain</span>
                  <select
                    value={submissionForm.domain}
                    onChange={(e) =>
                      setSubmissionForm({ ...submissionForm, domain: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {domainTabs.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Region / City</span>
                  <input
                    required
                    type="text"
                    placeholder="e.g., Oromia, Sidama, Addis Ababa"
                    value={submissionForm.region}
                    onChange={(e) =>
                      setSubmissionForm({ ...submissionForm, region: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Organization (Optional)</span>
                  <input
                    type="text"
                    placeholder="University, Bureau, Association"
                    value={submissionForm.organizationName}
                    onChange={(e) =>
                      setSubmissionForm({ ...submissionForm, organizationName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="font-medium text-slate-700">Title / Subject</span>
                <input
                  required
                  type="text"
                  minLength={4}
                  placeholder="Clear factual title"
                  value={submissionForm.title}
                  onChange={(e) => setSubmissionForm({ ...submissionForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </label>

              <label className="space-y-1 block">
                <span className="font-medium text-slate-700">Evidence & Summary (min 15 chars)</span>
                <textarea
                  required
                  minLength={15}
                  rows={4}
                  placeholder="Provide factual details, dates, and verifiable context..."
                  value={submissionForm.summary}
                  onChange={(e) =>
                    setSubmissionForm({ ...submissionForm, summary: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </label>

              <label className="space-y-1 block">
                <span className="font-medium text-slate-700">Public Verification URL (Optional)</span>
                <input
                  type="url"
                  placeholder="https://..."
                  value={submissionForm.sourceUrl}
                  onChange={(e) =>
                    setSubmissionForm({ ...submissionForm, sourceUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Your Name</span>
                  <input
                    required
                    type="text"
                    value={submissionForm.submitterName}
                    onChange={(e) =>
                      setSubmissionForm({ ...submissionForm, submitterName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Contact Email</span>
                  <input
                    required
                    type="email"
                    value={submissionForm.submitterEmail}
                    onChange={(e) =>
                      setSubmissionForm({ ...submissionForm, submitterEmail: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubmissionOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#084868] text-white font-semibold rounded-lg hover:bg-[#06364F] disabled:opacity-50 cursor-pointer"
                >
                  <Globe2 className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Submitting...' : 'Submit for Editorial Review'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
