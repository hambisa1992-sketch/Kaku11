import { apiFetch } from '../lib/api';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  GitBranch,
  Globe2,
  Layers,
  Scale,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  CommercialListingItem,
  CorroborationClusterItem,
  EntityDetailPayload,
  EntitySummaryItem,
} from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';

interface BenchmarkRow {
  countryCode: string;
  countryName: string;
  numericValue: number | null;
  displayValue: string;
  referenceYear: number;
  dataOrigin: string;
  sourceName: string;
  sourceUrl: string;
  missingReason?: string | null;
  lastSyncedAt: string;
}
interface BenchmarkComparison {
  indicatorCode: string;
  indicatorName: string;
  topic: string;
  unit: string;
  compatibilityGroup: string;
  methodologyNote: string;
  sourceName: string;
  rows: BenchmarkRow[];
  warnings: string[];
  lessonsForEthiopia: string;
  institutionalContextDifferences: string;
  adoptionPrerequisites: string[];
}
interface BenchmarkPayload {
  topics: Array<{ topic: string; label: string; indicatorCode: string; unit: string; methodologyNote: string }>;
  countries: Array<{ code: string; name: string; peerRationale: string }>;
  comparisons: BenchmarkComparison[];
}

interface OpportunityLead {
  id: number; sector: string; region: string; title: string; summary: string;
  evidence: string[]; assumptions: string[]; risks: string[];
  confidenceScore: null; evidenceStatus: string;
  recommendedVerificationSteps: string[]; lastUpdated: string;
}

const ENTITY_TYPES = [
  { id: 'all', label: 'All Types' },
  { id: 'location', label: 'Regions & Cities' },
  { id: 'government_institution', label: 'Institutions' },
  { id: 'company', label: 'Companies' },
  { id: 'commodity_resource', label: 'Commodities' },
  { id: 'project', label: 'Projects' },
  { id: 'national_challenge', label: 'Challenges' },
  { id: 'skill_labour_demand', label: 'Skills & Labour' },
  { id: 'natural_asset', label: 'Natural Assets' },
  { id: 'investment_opportunity', label: 'Opportunities' },
  { id: 'climate_resilience', label: 'Climate' },
  { id: 'tourism_site', label: 'Tourism & UNESCO' },
  { id: 'policy_law', label: 'Policies & Laws' },
  { id: 'university_research', label: 'Research' },
];

export function KnowledgeGraphView({
  onAskAssistant,
}: {
  onAskAssistant: (prompt: string) => void;
}) {
  const [subTab, setSubTab] = useState<'graph' | 'corroboration' | 'opportunities' | 'benchmarks'>('graph');
  const [entities, setEntities] = useState<EntitySummaryItem[]>([]);
  const [graphStats, setGraphStats] = useState({ totalLinks: 0, totalAliases: 0, totalEvidenceLinks: 0 });
  const [clusters, setClusters] = useState<CorroborationClusterItem[]>([]);
  const [listings, setListings] = useState<CommercialListingItem[]>([]);
  const [commercialNotice, setCommercialNotice] = useState('');
  const [opportunityLeads, setOpportunityLeads] = useState<OpportunityLead[]>([]);
  const [opportunityError, setOpportunityError] = useState('');
  const [benchmarks, setBenchmarks] = useState<BenchmarkPayload | null>(null);
  const [benchmarkError, setBenchmarkError] = useState('');
  const [benchmarkTopic, setBenchmarkTopic] = useState('all');

  const [entityType, setEntityType] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detail, setDetail] = useState<EntityDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      try {
        const [entRes, corrRes, commRes] = await Promise.all([
          apiFetch('/api/entities'),
          apiFetch('/api/corroboration'),
          apiFetch('/api/commercial/listings'),
        ]);
        if (!active) return;

        if (entRes.ok) {
          const data = await entRes.json();
          setEntities(data.entities || []);
          setGraphStats({
            totalLinks: data.totalLinks || 0,
            totalAliases: data.totalAliases || 0,
            totalEvidenceLinks: data.totalEvidenceLinks || 0,
          });
          if (!selectedSlug && data.entities?.[0]?.slug) {
            setSelectedSlug(data.entities[0].slug);
          }
        }
        if (corrRes.ok) {
          const cData = await corrRes.json();
          setClusters(cData.clusters || []);
        }
        if (commRes.ok) {
          const lData = await commRes.json();
          setListings(lData.listings || []);
          setCommercialNotice(lData.editorialIndependenceNotice || '');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAll();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch('/api/opportunity-radar')
      .then(async (response) => {
        if (!response.ok) throw new Error('Opportunity assessments are temporarily unavailable.');
        return response.json() as Promise<{ leads?: OpportunityLead[] }>;
      })
      .then((data) => { if (active) setOpportunityLeads(data.leads || []); })
      .catch((error) => { if (active) setOpportunityError(error instanceof Error ? error.message : 'Opportunity assessments unavailable.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch('/api/benchmarks')
      .then(async (response) => {
        if (!response.ok) throw new Error('International benchmark data is temporarily unavailable.');
        return response.json() as Promise<BenchmarkPayload>;
      })
      .then((data) => { if (active) setBenchmarks(data); })
      .catch((error) => { if (active) setBenchmarkError(error instanceof Error ? error.message : 'International benchmark data unavailable.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedSlug) return;
    let active = true;
    setDetailLoading(true);
    apiFetch(`/api/entities/${encodeURIComponent(selectedSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setDetail(data);
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSlug]);

  const filteredEntities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entities.filter((e) => {
      const typeMatch = entityType === 'all' || e.entityType === entityType;
      const searchMatch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q) ||
        (e.region || '').toLowerCase().includes(q) ||
        e.aliases.some((a) => a.alias.toLowerCase().includes(q));
      return typeMatch && searchMatch;
    });
  }, [entities, entityType, search]);

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1] mb-1">
            Canonical Ethiopia Knowledge Graph · Cross-Domain Observatory
          </p>
          <h1 className="text-2xl sm:text-4xl font-semibold text-slate-900 font-editorial">
            National Entity Registry & Evidence Graph
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
            Normalized Ethiopian institutions, regions, commodities, projects, heritage sites, and
            laws with multilingual aliases (English, Amharic, Afaan Oromoo), cross-source claim
            corroboration, and separated commercial directories.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-600 font-mono tabular-nums shrink-0">
          <div>
            <span className="text-slate-400 block">Entities</span>
            <span className="text-lg font-semibold text-[#084868]">{entities.length}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Graph Links</span>
            <span className="text-lg font-semibold text-[#084868]">{graphStats.totalLinks}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Aliases</span>
            <span className="text-lg font-semibold text-[#084868]">{graphStats.totalAliases}</span>
          </div>
        </div>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            { id: 'graph', label: 'Knowledge Graph & Entities', Icon: GitBranch },
            { id: 'corroboration', label: `Claim Corroboration (${clusters.length})`, Icon: Scale },
            { id: 'opportunities', label: `Business & Opportunities (${listings.length})`, Icon: Layers },
            { id: 'benchmarks', label: 'Global Comparisons', Icon: Globe2 },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === t.id
                ? 'bg-white text-[#084868] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <t.Icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {subTab === 'graph' && (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {ENTITY_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setEntityType(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    entityType === t.id
                      ? 'bg-[#084868] text-white border-[#084868]'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search English, አማርኛ, Afaan Oromoo..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
              />
            </div>
          </div>

          {loading ? (
            <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
                {filteredEntities.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No canonical entities match your filter.
                  </div>
                ) : (
                  filteredEntities.map((ent) => (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() => setSelectedSlug(ent.slug)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        selectedSlug === ent.slug ? 'bg-[#F0F7FA]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="capitalize">
                          {ent.entityType.replace('_', ' ')} · {ent.primaryDomain}
                        </span>
                        <span className="font-mono tabular-nums">
                          {ent.connectionsCount} links · {ent.evidenceCount} refs
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 font-editorial mt-1">
                        {ent.name}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-1">{ent.summary}</p>
                    </button>
                  ))
                )}
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                {detailLoading || !detail ? (
                  <div className="py-16 text-center text-sm text-slate-500">
                    Loading canonical entity dossier and cross-domain graph...
                  </div>
                ) : (
                  <>
                    <div className="border-b border-slate-100 pb-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <VerificationLabel status={detail.entity.verificationStatus} />
                        <span className="font-mono text-[11px]">{detail.entity.canonicalId}</span>
                      </div>
                      <h2 className="text-2xl font-semibold text-slate-900 font-editorial">
                        {detail.entity.name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        <span className="capitalize">
                          {detail.entity.entityType.replace('_', ' ')}
                        </span>
                        {detail.entity.region ? ` · ${detail.entity.region}` : ''}
                        {' · Domains: '}
                        {detail.entity.domains.join(', ')}
                      </p>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {detail.entity.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onAskAssistant(
                            `Provide a cross-domain intelligence briefing on ${detail.entity.name} in Ethiopia.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#084868] rounded-lg hover:bg-[#06364F] cursor-pointer"
                      >
                        <span>Research with KAKU AI</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {detail.entity.officialUrl && (
                        <a
                          href={detail.entity.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#084868] hover:text-[#2592B1]"
                        >
                          <span>Official Source</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {detail.aliases.length > 0 && (
                      <div className="border-t border-slate-100 pt-4 space-y-1.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Canonical Names & Multilingual Aliases ({detail.aliases.length})
                        </h3>
                        <p className="text-xs text-slate-700">
                          {detail.aliases
                            .map((a) => `${a.alias} (${a.language.toUpperCase()})`)
                            .join(' · ')}
                        </p>
                      </div>
                    )}

                    {detail.connections.length > 0 && (
                      <div className="border-t border-slate-100 pt-4 space-y-3">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Cross-Domain Knowledge Graph Connections ({detail.connections.length})
                        </h3>
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                          {detail.connections.map((conn) => (
                            <div key={conn.id} className="p-3 text-xs space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[#2592B1] uppercase">
                                  {conn.direction === 'outgoing' ? '→ ' : '← '}
                                  {conn.relationType.replace('_', ' ')}
                                </span>
                                {conn.peerEntity && (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedSlug(conn.peerEntity!.slug)}
                                    className="font-semibold text-[#084868] hover:underline cursor-pointer"
                                  >
                                    {conn.peerEntity.name} ({conn.peerEntity.primaryDomain})
                                  </button>
                                )}
                              </div>
                              <p className="text-slate-600">{conn.evidenceSummary}</p>
                              <div className="flex flex-wrap items-center gap-3 pt-1">
                                <VerificationLabel status={conn.verificationStatus} />
                                {conn.sourceUrl ? (
                                  <a href={conn.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-[#084868] underline underline-offset-2">
                                    Relationship source <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : (
                                  <span className="text-[11px] text-amber-800">No direct source URL attached to this relationship</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {(detail.linkedRecords.length > 0 ||
                      detail.linkedProjects.length > 0 ||
                      detail.linkedIndicators.length > 0) && (
                      <div className="border-t border-slate-100 pt-4 space-y-2.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Connected Evidence Records (
                          {detail.linkedRecords.length +
                            detail.linkedProjects.length +
                            detail.linkedIndicators.length}
                          )
                        </h3>
                        <ul className="space-y-2 text-xs">
                          {detail.linkedIndicators.map((ind) => (
                            <li
                              key={`ind-${ind.id}`}
                              className="p-2.5 rounded-lg bg-[#F8FAFB] border border-slate-200 flex items-center justify-between gap-2"
                            >
                              <span className="font-medium text-slate-900">
                                Indicator: {ind.label} — {ind.value} ({ind.reportingPeriod})
                              </span>
                              <span className="font-mono text-slate-500 shrink-0">
                                {ind.verificationStatus}
                              </span>
                            </li>
                          ))}
                          {detail.linkedProjects.map((p) => (
                            <li
                              key={`proj-${p.id}`}
                              className="p-2.5 rounded-lg bg-[#F8FAFB] border border-slate-200 flex items-center justify-between gap-2"
                            >
                              <span className="font-medium text-slate-900">
                                Project: {p.name} ({p.status})
                              </span>
                              <span className="font-mono text-slate-500 shrink-0">{p.region}</span>
                            </li>
                          ))}
                          {detail.linkedRecords.slice(0, 6).map((rec) => (
                            <li
                              key={`rec-${rec.id}`}
                              className="p-2.5 rounded-lg bg-[#F8FAFB] border border-slate-200 flex items-center justify-between gap-2"
                            >
                              <span className="text-slate-800 truncate">{rec.title}</span>
                              <a
                                href={rec.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#084868] font-medium shrink-0 inline-flex items-center gap-1"
                              >
                                <span>{rec.publishedAt}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'corroboration' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs sm:text-sm text-slate-600">
            KAKU’s corroboration engine groups claims by origin signature so multiple articles
            repeating a single wire or press release count as <strong>one independent origin</strong>,
            and explicitly highlights disputes between official announcements and independent
            reporting.
          </div>

          {clusters.map((c) => (
            <article
              key={c.claimKey}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <VerificationLabel status={c.verdict} />
                  <span className="font-mono tabular-nums text-slate-500">
                    {c.independentOriginCount} independent origin(s) · {c.totalArticles} citation(s)
                    {c.echoDuplicatesDetected > 0
                      ? ` · ${c.echoDuplicatesDetected} wire echo(es) collapsed`
                      : ''}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-slate-500">
                  Latest: {c.latestPublishedDate}
                </span>
              </div>

              <h3 className="text-lg font-semibold text-slate-900 font-editorial">{c.claim}</h3>
              <p className="text-xs sm:text-sm text-slate-600">{c.explanation}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {c.evidenceItems.map((ev, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-lg bg-[#F8FAFB] border border-slate-200 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-semibold uppercase ${
                          ev.stance === 'disputes' ? 'text-amber-800' : 'text-[#084868]'
                        }`}
                      >
                        {ev.stance} · {ev.sourceCategory.replace('_', ' ')}
                      </span>
                      <span className="font-mono text-slate-500">{ev.publishedDate}</span>
                    </div>
                    <p className="font-medium text-slate-900">{ev.sourcePublisher}</p>
                    <p className="text-slate-600">{ev.excerpt}</p>
                    <a
                      href={ev.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#084868] font-medium"
                    >
                      <span>Inspect Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {subTab === 'benchmarks' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#BB9445]">Global access & intelligence</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900 font-editorial">Ethiopia in International Context</h2>
                <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">Compare harmonized World Bank indicators with selected peer economies. Peer selection is analytical context, not a claim that countries are identical. Values retain their reported year and source; no missing value is interpolated.</p>
              </div>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                Indicator group
                <select value={benchmarkTopic} onChange={(event) => setBenchmarkTopic(event.target.value)} className="block min-w-52 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
                  <option value="all">All indicator groups</option>
                  {Array.from(new Set((benchmarks?.topics || []).map((topic) => topic.topic))).map((topic) => <option key={topic} value={topic}>{topic.replace(/_/g, ' ')}</option>)}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {(benchmarks?.countries || []).map((country) => (
                <div key={country.code} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-800">{country.name} <span className="font-mono text-slate-400">({country.code})</span></p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{country.peerRationale}</p>
                </div>
              ))}
            </div>
          </section>
          {benchmarkError && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">{benchmarkError}</p>}
          {!benchmarks && !benchmarkError && <p className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-500">Loading comparable international indicators…</p>}
          {benchmarks?.comparisons.filter((item) => benchmarkTopic === 'all' || item.topic === benchmarkTopic).map((item) => (
            <article key={item.indicatorCode} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{item.indicatorName}</h3>
                <p className="mt-1 text-xs text-slate-500">{item.unit} · {item.sourceName}</p>
              </div>
              {item.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <strong>Comparability notes</strong>
                  <ul className="mt-1 list-disc space-y-1 pl-4">{item.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-xs">
                  <thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="py-2 pr-3">Country</th><th className="py-2 px-3 text-right">Reported value</th><th className="py-2 px-3 text-right">Year</th><th className="py-2 px-3 text-right">Data status</th><th className="py-2 pl-3 text-right">KAKU sync date</th></tr></thead>
                  <tbody>
                    {item.rows.map((row) => (
                      <tr key={row.countryCode} className="border-b border-slate-100 last:border-0">
                        <td className="py-2.5 pr-3 font-medium text-slate-800">{row.countryName} <span className="font-mono text-slate-400">{row.countryCode}</span></td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-800">{row.numericValue === null ? 'Not available' : row.displayValue}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-600">{row.referenceYear}</td>
                        <td className="px-3 py-2.5 text-right text-slate-500">{row.numericValue === null ? 'Missing' : row.dataOrigin === 'world_bank_live_api' ? 'Live API sync' : 'Reference baseline'}</td><td className="py-2.5 pl-3 text-right font-mono text-slate-500">{row.lastSyncedAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {item.rows.some((row) => row.missingReason) && <div className="space-y-1 text-[11px] text-slate-500">{item.rows.filter((row) => row.missingReason).map((row) => <p key={row.countryCode}>{row.countryName}: {row.missingReason}</p>)}</div>}
              <details className="rounded-lg border border-slate-100 p-3">
                <summary className="cursor-pointer text-xs font-semibold text-[#084868]">Methodology and context</summary>
                <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                  <p>{item.methodologyNote}</p>
                  <p><strong className="text-slate-800">Lessons to investigate:</strong> {item.lessonsForEthiopia}</p>
                  <p><strong className="text-slate-800">Institutional differences:</strong> {item.institutionalContextDifferences}</p>
                  <div><strong className="text-slate-800">Prerequisites:</strong><ul className="mt-1 list-disc pl-4">{item.adoptionPrerequisites.map((step) => <li key={step}>{step}</li>)}</ul></div>
                </div>
              </details>
              <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-[11px]">
                {item.rows.map((row) => <a key={row.countryCode} href={row.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[#084868] underline underline-offset-2">{row.countryName} source</a>)}
              </div>
            </article>
          ))}
          <p className="text-[11px] leading-relaxed text-slate-500">Important: Some values may be reference baselines last synchronized on an earlier date. Always inspect each observation’s reporting year and source. Cross-country differences do not establish causation or policy transferability.</p>
        </div>
      )}

      {subTab === 'opportunities' && (
        <div className="space-y-6">
          <section className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#BB9445]">Evidence-led opportunity intelligence</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900 font-editorial">Ethiopia Opportunity Radar</h2>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">Research leads are hypotheses to investigate, not investment recommendations. KAKU requires traceable source links and separates evidence, assumptions, risks and verification steps. No profitability or confidence score is implied.</p>
            </div>
            {opportunityError && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">{opportunityError}</p>}
            {opportunityLeads.length === 0 && !opportunityError && (
              <div className="rounded-xl border border-slate-200 bg-[#FBFCFD] p-5 space-y-3">
                <h3 className="font-semibold text-slate-900">No source-linked opportunity assessments are currently published</h3>
                <p className="text-sm leading-relaxed text-slate-600">KAKU is withholding illustrative leads that lack traceable evidence. Ask the research assistant to assess a sector and region; any resulting opportunity remains a hypothesis until its market evidence, assumptions and risks are checked.</p>
                <button type="button" onClick={() => onAskAssistant('Prepare an evidence-led Ethiopia business and investment opportunity assessment. Identify a specific sector and region only where supporting sources exist. Separate documented facts, evidence-based inferences, assumptions, risks, missing information and practical verification steps. Do not invent market size, prices, returns or confidence scores.')} className="inline-flex items-center gap-2 rounded-lg bg-[#084868] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#06364F]">
                  Research an opportunity with KAKU AI <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {opportunityLeads.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {opportunityLeads.map((lead) => (
                  <article key={lead.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold uppercase tracking-wide text-[#084868]">{lead.sector}</span>
                      <span className="text-slate-500">Not independently verified · {lead.lastUpdated}</span>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 font-editorial">{lead.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">{lead.region}</p>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">{lead.summary}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-lg bg-slate-50 p-3">
                        <h4 className="font-semibold text-slate-800">Assumptions</h4>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">{lead.assumptions.map((item, index) => <li key={index}>{item}</li>)}</ul>
                      </div>
                      <div className="rounded-lg bg-slate-50 p-3">
                        <h4 className="font-semibold text-slate-800">Risks</h4>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">{lead.risks.map((item, index) => <li key={index}>{item}</li>)}</ul>
                      </div>
                    </div>
                    <div className="space-y-1 text-xs">
                      <h4 className="font-semibold text-slate-800">Evidence references</h4>
                      {lead.evidence.map((item, index) => {
                        const match = item.match(/https:\/\/[^\s)]+/);
                        return <p key={index} className="break-words text-slate-600">{match ? <><span>{item.replace(match[0], '').trim()} </span><a href={match[0]} target="_blank" rel="noopener noreferrer" className="font-medium text-[#084868] underline">Open source</a></> : item}</p>;
                      })}
                    </div>
                    <div className="border-t border-slate-100 pt-3 text-xs">
                      <h4 className="font-semibold text-slate-800">Verification steps</h4>
                      <ol className="mt-1 list-decimal space-y-1 pl-4 text-slate-600">{lead.recommendedVerificationSteps.map((item, index) => <li key={index}>{item}</li>)}</ol>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-amber-800" />
            <div>
              <strong>Strict Commercial & Editorial Separation:</strong>{' '}
              {commercialNotice ||
                'Commercial directory listings and disclosed sponsored placements are strictly isolated from KAKU factual search rankings, AI answers, and verification statuses.'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {listings.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono text-[#084868] font-semibold">
                      {item.isSponsored ? 'SPONSORED PLACEMENT' : item.listingType.replace('_', ' ').toUpperCase()}
                    </span>
                    <span className="font-mono">{item.tierRequired}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 font-editorial">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {item.sector} · {item.region}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.summary}</p>
                </div>

                <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{item.disclosureLabel || 'Commercial Listing'}</span>
                  {item.websiteUrl && (
                    <a
                      href={item.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#084868]"
                    >
                      <span>Reference</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
