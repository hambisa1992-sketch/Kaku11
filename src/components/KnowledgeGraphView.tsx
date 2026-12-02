import { apiFetch } from '../lib/api';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  GitBranch,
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
import { EvidenceEmptyState } from './EvidenceEmptyState';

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
  const [subTab, setSubTab] = useState<'graph' | 'corroboration' | 'opportunities'>('graph');
  const [entities, setEntities] = useState<EntitySummaryItem[]>([]);
  const [graphStats, setGraphStats] = useState({ totalLinks: 0, totalAliases: 0, totalEvidenceLinks: 0 });
  const [clusters, setClusters] = useState<CorroborationClusterItem[]>([]);
  const [listings, setListings] = useState<CommercialListingItem[]>([]);
  const [commercialNotice, setCommercialNotice] = useState('');

  const [entityType, setEntityType] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detail, setDetail] = useState<EntityDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const [entRes, corrRes, commRes] = await Promise.all([
          apiFetch('/api/entities'),
          apiFetch('/api/corroboration'),
          apiFetch('/api/commercial/listings'),
        ]);
        if (!active) return;
        if (!entRes.ok || !corrRes.ok || !commRes.ok) {
          throw new Error('One or more knowledge graph services could not be reached. Check the API deployment and try again.');
        }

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
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : 'Unable to load evidence graph data.');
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

      {loadError && !loadError.includes('isolated from the production API') && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {loadError} The registry is not being treated as empty because the data service could not be reached.
        </div>
      )}

      {/* Mode Selector */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            { id: 'graph', label: 'Knowledge Graph & Entities', Icon: GitBranch },
            { id: 'corroboration', label: `Claim Corroboration (${clusters.length})`, Icon: Scale },
            { id: 'opportunities', label: `Business & Opportunities (${listings.length})`, Icon: Layers },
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
                  <div className="p-5">
                    <EvidenceEmptyState
                      title={entities.length === 0 ? 'The evidence graph is awaiting its first reviewed entities' : 'No entities match these filters'}
                      description={entities.length === 0
                        ? 'Canonical entities appear here only after they are linked to source-backed records and pass editorial review. No example institutions, places or projects are inserted.'
                        : 'Try another entity type or clear the search. Records excluded by evidence and review rules are not shown.'}
                    />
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
                {detailLoading ? (
                  <div className="py-16 text-center text-sm text-slate-500">
                    Loading the selected entity dossier and its source-linked relationships…
                  </div>
                ) : !detail ? (
                  <EvidenceEmptyState
                    title="Select an evidence-backed entity"
                    description="A dossier appears here when you select a reviewed entity from the registry. If the registry is empty, no dossier is fabricated."
                  />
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

          {clusters.length === 0 ? (
            <EvidenceEmptyState
              title="No claims are ready for source corroboration yet"
              description="Claim comparisons appear after source-backed records are collected and independent origins can be assessed. Repeated copies of one source are not treated as independent confirmation."
            />
          ) : clusters.map((c) => (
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

      {subTab === 'opportunities' && (
        <div className="space-y-6">
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-amber-800" />
            <div>
              <strong>Strict Commercial & Editorial Separation:</strong>{' '}
              {commercialNotice ||
                'Commercial directory listings and disclosed sponsored placements are strictly isolated from KAKU factual search rankings, AI answers, and verification statuses.'}
            </div>
          </div>

          {listings.length === 0 ? (
            <EvidenceEmptyState
              title="No reviewed commercial listings are available yet"
              description="Commercial opportunities are displayed only when their listing evidence, publisher, geographic scope and review status are available. Sponsored placements remain clearly separated from factual intelligence."
            />
          ) : (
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
          )}
        </div>
      )}
    </div>
  );
}
