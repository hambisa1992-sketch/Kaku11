import { apiFetch } from '../lib/api';
import { useEffect, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import { ClaimEvidenceItem, KnowledgeRecordItem } from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';

const DOMAINS = [
  { id: 'all', label: 'All Domains' },
  { id: 'discovery', label: 'Discovery' },
  { id: 'tourism', label: 'Tourism' },
  { id: 'economy', label: 'Economy' },
  { id: 'business', label: 'Business & Trade' },
  { id: 'investment', label: 'Investment' },
  { id: 'education', label: 'Education' },
  { id: 'health', label: 'Health' },
  { id: 'living', label: 'Living & Working' },
  { id: 'news', label: 'News & Developments' },
  { id: 'infrastructure', label: 'Infrastructure' },
  { id: 'government', label: 'Government & Policy' },
  { id: 'agriculture', label: 'Agriculture & Resources' },
];

export function KnowledgeExplorer({
  initialRecords,
  initialDomain = 'all',
}: {
  initialRecords: KnowledgeRecordItem[];
  initialDomain?: string;
}) {
  const [domain, setDomain] = useState(initialDomain);
  const [statusFilter, setStatusFilter] = useState('all');
  const [originFilter, setOriginFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [records, setRecords] = useState<KnowledgeRecordItem[]>(initialRecords);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detailRecord, setDetailRecord] = useState<KnowledgeRecordItem | null>(null);
  const [detailEvidence, setDetailEvidence] = useState<ClaimEvidenceItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    setDomain(initialDomain);
  }, [initialDomain]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchFiltered = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const params = new URLSearchParams();
        if (domain !== 'all') params.set('domain', domain);
        if (statusFilter !== 'all') params.set('status', statusFilter);
        if (originFilter !== 'all') params.set('origin', originFilter);
        if (query.trim()) params.set('q', query.trim());

        const res = await apiFetch(`/api/knowledge?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('The knowledge service could not retrieve records.');
        const data = (await res.json()) as { records: KnowledgeRecordItem[] };
        setRecords(data.records || []);
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load knowledge records.');
        }
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchFiltered, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [domain, statusFilter, originFilter, query]);

  const openDetail = async (slug: string) => {
    setSelectedSlug(slug);
    setDetailLoading(true);
    try {
      const res = await apiFetch(`/api/knowledge/${encodeURIComponent(slug)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          record: KnowledgeRecordItem;
          evidence: ClaimEvidenceItem[];
        };
        setDetailRecord(data.record);
        setDetailEvidence(data.evidence || []);
      }
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1] mb-1">
            Structured Knowledge Base
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Explore Ethiopian Intelligence Domains
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Verified briefings, regulatory frameworks, trade analysis, and multi-source news items
            with explicit reporting periods and original references.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search briefs, sectors, topics..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
            />
          </div>

          <select
            aria-label="Filter by verification status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
          >
            <option value="all">All Verification States</option>
            <option value="VERIFIED">Verified</option>
            <option value="CORROBORATED">Corroborated</option>
            <option value="PUBLISHED">Published</option>
            <option value="DISPUTED">Disputed</option>
          </select>

          <select
            aria-label="Filter by data origin"
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
          >
            <option value="all">All Origins</option>
            <option value="live_collected">Live Collected Only</option>
            <option value="editorial_curated">Editorial Curated</option>
            <option value="unknown">Origin not classified</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
        {DOMAINS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDomain(d.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              domain === d.id
                ? 'bg-white text-[#084868] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>

      {loadError ? (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          <h3 className="font-semibold">Knowledge records could not be loaded</h3>
          <p className="mt-1 leading-6">{loadError} The rest of KAKU remains available where its data services are working.</p>
        </div>
      ) : loading && records.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-52 bg-white border border-slate-200 rounded-xl p-6 animate-pulse" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center">
          <h3 className="text-base font-semibold text-slate-900">No published records in this view yet</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">There are no records matching the selected filters. Try another domain or clear the search. KAKU will not fill gaps with unsupported or invented information.</p>
          <button type="button" onClick={() => { setDomain('all'); setStatusFilter('all'); setOriginFilter('all'); setQuery(''); }} className="mt-4 rounded-lg bg-[#084868] px-4 py-2 text-xs font-semibold text-white hover:bg-[#06364F]">Clear all filters</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {records.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-[#2592B1] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <VerificationLabel status={item.verificationStatus} />
                  <span className="font-mono tabular-nums">{item.publishedAt}</span>
                </div>

                <h3 className="text-lg font-semibold text-slate-900 font-editorial leading-snug">
                  <button
                    type="button"
                    onClick={() => openDetail(item.slug)}
                    className="text-left hover:text-[#084868] cursor-pointer"
                  >
                    {item.title}
                  </button>
                </h3>

                <p className="text-xs text-slate-500">
                  <span className="capitalize">{item.domain}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="capitalize">{item.recordType.replace('_', ' ')}</span>
                  {item.region ? ` · ${item.region}` : ''}
                  <span aria-hidden="true"> · </span>
                  <span
                    className={
                      item.dataOrigin === 'live_collected'
                        ? 'text-[#084868] font-medium'
                        : item.dataOrigin === 'unknown'
                          ? 'text-amber-800'
                          : 'text-slate-600'
                    }
                  >
                    {item.dataOrigin === 'live_collected'
                      ? 'Live Collected'
                      : item.dataOrigin === 'editorial_curated'
                        ? 'Editorial Curated'
                        : item.dataOrigin === 'approved_contribution' ? 'Approved Contribution' : item.dataOrigin === 'source_discovered' ? 'Source Discovered' : 'Origin Not Classified'}
                  </span>
                </p>

                <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 truncate pr-2">{item.sourceName}</span>
                <button
                  type="button"
                  onClick={() => openDetail(item.slug)}
                  className="font-semibold text-[#084868] hover:text-[#2592B1] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Read Dossier →
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedSlug && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              {detailRecord ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <VerificationLabel status={detailRecord.verificationStatus} />
                    <span>·</span>
                    <span className="capitalize">{detailRecord.domain}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{detailRecord.publishedAt}</span>
                    <span>·</span>
                    <span
                      className={
                        detailRecord.dataOrigin === 'live_collected'
                          ? 'text-[#084868] font-semibold'
                          : detailRecord.dataOrigin === 'unknown'
                            ? 'text-amber-800 font-medium'
                            : 'text-slate-600'
                      }
                    >
                      {detailRecord.dataOrigin === 'live_collected'
                        ? 'Live Collected Source Record'
                        : detailRecord.dataOrigin === 'editorial_curated'
                          ? 'Editorial Curated Briefing'
                          : detailRecord.dataOrigin === 'approved_contribution' ? 'Approved Contribution' : detailRecord.dataOrigin === 'source_discovered' ? 'Source Discovered' : 'Origin Not Classified'}
                    </span>
                    {detailRecord.reportingPeriod && (
                      <>
                        <span>·</span>
                        <span>{detailRecord.reportingPeriod}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-2xl font-semibold text-slate-900 font-editorial">
                    {detailRecord.title}
                  </h3>
                </div>
              ) : (
                <div className="text-sm text-slate-500">Loading knowledge dossier...</div>
              )}

              <button
                type="button"
                aria-label="Close dossier"
                onClick={() => {
                  setSelectedSlug(null);
                  setDetailRecord(null);
                }}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading || !detailRecord ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Retrieving evidence and multi-source comparison...
              </div>
            ) : (
              <div className="space-y-6">
                <p className="text-base font-medium text-slate-800 leading-relaxed">
                  {detailRecord.summary}
                </p>

                <div className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                  {detailRecord.content}
                </div>

                {detailRecord.domain === 'health' && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <strong>Public Health Disclaimer:</strong> KAKU Ethiopia provides institutional
                    and general health education only—never professional medical diagnosis or
                    treatment.
                  </p>
                )}

                {detailRecord.domain === 'investment' && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <strong>Investment Research Notice:</strong> Regulatory frameworks and sector
                    summaries are informational intelligence and do not guarantee returns or serve as
                    legal counsel.
                  </p>
                )}

                {detailEvidence.length > 0 && (
                  <div className="border-t border-slate-100 pt-5 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Multi-Source Evidence & Comparison ({detailEvidence.length})
                    </h4>
                    <div className="space-y-3">
                      {detailEvidence.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-4 rounded-lg bg-[#F8FAFB] border border-slate-200 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#084868] uppercase tracking-wide">
                              {ev.stance} · {ev.confidenceStatus}
                            </span>
                            <span className="font-mono tabular-nums text-slate-500">
                              {ev.sourcePublisher} · {ev.publishedDate}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-900">{ev.claim}</p>
                          <p className="text-xs text-slate-600">{ev.excerpt}</p>
                          <a
                            href={ev.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#084868] hover:text-[#2592B1]"
                          >
                            <span>Original Source</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-600">
                  <span>Primary Attribution: {detailRecord.sourceName}</span>
                  <a
                    href={detailRecord.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#084868] hover:text-[#2592B1]"
                  >
                    <span>Open Original URL</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
