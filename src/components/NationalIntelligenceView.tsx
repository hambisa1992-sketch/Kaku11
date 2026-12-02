import { apiFetch } from '../lib/api';
import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  Briefcase,
  Building2,
  CloudRain,
  ExternalLink,
  Factory,
  Globe2,
  History,
  Landmark,
  Layers,
  MapPin,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  BenchmarkComparisonGroup,
  CityDirectoryItem,
  ClimateResilienceItem,
  JobsSkillsItem,
  NationalAssetItem,
  NationalCoverageReport,
  NationalMemoryRecordItem,
  NationalMemoryVersionItem,
  NationalProjectHistoryItem,
  ObservatoryProjectItem,
  PublicServiceItem,
} from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';
import { EvidenceEmptyState } from './EvidenceEmptyState';

type SubTab =
  | 'observatory'
  | 'memory'
  | 'coverage'
  | 'cities'
  | 'assets'
  | 'jobs'
  | 'services'
  | 'climate'
  | 'benchmarks';

const CLASSIFICATION_STYLES: Record<string, string> = {
  verified_fact: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  official_announcement: 'bg-[#084868]/10 text-[#084868] border-[#084868]/25',
  reported_information: 'bg-slate-100 text-slate-700 border-slate-200',
  analysis: 'bg-sky-50 text-sky-800 border-sky-200',
  estimate: 'bg-amber-50 text-amber-800 border-amber-200',
  forecast: 'bg-purple-50 text-purple-800 border-purple-200',
  unverified_claim: 'bg-red-50 text-red-800 border-red-200',
};

const ASSET_STATUS_STYLES: Record<string, string> = {
  operational: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  under_construction: 'bg-amber-50 text-amber-800 border-amber-200',
  planned: 'bg-sky-50 text-sky-800 border-sky-200',
  proposed: 'bg-slate-100 text-slate-700 border-slate-300',
  potential_opportunity: 'bg-[#BB9445]/15 text-[#7A5C1E] border-[#BB9445]/40',
};

const CONFIDENCE_STYLES: Record<string, string> = {
  high: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  moderate: 'bg-sky-50 text-sky-800 border-sky-200',
  partial: 'bg-amber-50 text-amber-800 border-amber-200',
  sparse: 'bg-red-50 text-red-800 border-red-200',
  not_assessed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function NationalIntelligenceView({
  onAskAssistant,
}: {
  onAskAssistant?: (prompt: string) => void;
}) {
  const [tab, setTab] = useState<SubTab>('memory');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Priority 1 & 3: National Memory
  const [memoryRecords, setMemoryRecords] = useState<NationalMemoryRecordItem[]>([]);
  const [memorySummary, setMemorySummary] = useState<{
    totalPublishedRecords: number;
    byClassification: Record<string, number>;
    disputedCount: number;
    multiVersionCount: number;
  } | null>(null);
  const [memClassification, setMemClassification] = useState('all');
  const [memImplStatus, setMemImplStatus] = useState('all');
  const [memQuery, setMemQuery] = useState('');
  const [selectedHistory, setSelectedHistory] = useState<{
    record: NationalMemoryRecordItem;
    versions: NationalMemoryVersionItem[];
  } | null>(null);

  // Priority 2: National Coverage
  const [coverage, setCoverage] = useState<NationalCoverageReport | null>(null);

  // Priority 4: Cities & Transformation
  const [cities, setCities] = useState<CityDirectoryItem[]>([]);
  const [selectedCitySlug, setSelectedCitySlug] = useState<string>('');
  const [cityDossier, setCityDossier] = useState<{
    linkedProjects: Array<{ id: number; name: string; status: string; sector: string }>;
    linkedAssets: NationalAssetItem[];
    linkedBusinesses: Array<{ id: number; name: string; category: string; verificationTier: string }>;
  } | null>(null);

  // Priority 5: National Assets
  const [assets, setAssets] = useState<NationalAssetItem[]>([]);
  const [assetStatusSummary, setAssetStatusSummary] = useState<Record<string, number>>({});
  const [assetStatusFilter, setAssetStatusFilter] = useState('all');
  const [assetCategoryFilter, setAssetCategoryFilter] = useState('all');

  // Priority 6: International Benchmarking
  const [benchmarks, setBenchmarks] = useState<BenchmarkComparisonGroup[]>([]);
  const [benchmarkTopic, setBenchmarkTopic] = useState('all');
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);

  // Phase 3D Addendum: Observatory, Jobs & Skills, Public Services, Climate & Resilience
  const [observatoryProjects, setObservatoryProjects] = useState<ObservatoryProjectItem[]>([]);
  const [observatorySummary, setObservatorySummary] = useState<{
    total: number;
    announcedOrPlanned: number;
    underConstruction: number;
    operationalOrCompleted: number;
    delayedOrSuspended: number;
    disputed: number;
  } | null>(null);
  const [observatoryNotice, setObservatoryNotice] = useState('');
  const [observatoryStatusFilter, setObservatoryStatusFilter] = useState('all');
  const [selectedObservatoryHistory, setSelectedObservatoryHistory] = useState<{
    project: ObservatoryProjectItem;
    history: NationalProjectHistoryItem[];
  } | null>(null);

  const [jobsRecords, setJobsRecords] = useState<JobsSkillsItem[]>([]);
  const [jobsSectorFilter, setJobsSectorFilter] = useState('all');
  const [jobsNotice, setJobsNotice] = useState('');

  const [publicServicesList, setPublicServicesList] = useState<PublicServiceItem[]>([]);
  const [serviceCatFilter, setServiceCatFilter] = useState('all');
  const [mesobNotice, setMesobNotice] = useState('');

  const [climateRecords, setClimateRecords] = useState<ClimateResilienceItem[]>([]);
  const [climateDomainFilter, setClimateDomainFilter] = useState('all');
  const [emergencyNotice, setEmergencyNotice] = useState('');

  const loadMemory = async () => {
    try {
      const params = new URLSearchParams();
      if (memClassification !== 'all') params.set('classification', memClassification);
      if (memImplStatus !== 'all') params.set('implementationStatus', memImplStatus);
      if (memQuery.trim()) params.set('q', memQuery.trim());
      const res = await apiFetch(`/api/memory?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMemoryRecords(data.records || []);
        setMemorySummary(data.summary || null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load National Memory records.');
    }
  };

  const loadAssets = async () => {
    try {
      const params = new URLSearchParams();
      if (assetStatusFilter !== 'all') params.set('status', assetStatusFilter);
      if (assetCategoryFilter !== 'all') params.set('category', assetCategoryFilter);
      const res = await apiFetch(`/api/assets?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
        setAssetStatusSummary(data.statusSummary || {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load national asset records.');
    }
  };

  const loadBenchmarks = async () => {
    try {
      const params = new URLSearchParams();
      if (benchmarkTopic !== 'all') params.set('topic', benchmarkTopic);
      if (selectedCountries.length > 0) params.set('countries', selectedCountries.join(','));
      const res = await apiFetch(`/api/benchmarks?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setBenchmarks(data.comparisons || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load international benchmark records.');
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [memRes, covRes, cityRes, assetRes, benchRes, obsRes, jobsRes, svcRes, cliRes] = await Promise.all([
          apiFetch('/api/memory'),
          apiFetch('/api/coverage/national'),
          apiFetch('/api/cities'),
          apiFetch('/api/assets'),
          apiFetch('/api/benchmarks'),
          apiFetch('/api/observatory'),
          apiFetch('/api/jobs-skills'),
          apiFetch('/api/public-services'),
          apiFetch('/api/climate-resilience'),
        ]);
        if (!active) return;
        if (memRes.ok) {
          const m = await memRes.json();
          setMemoryRecords(m.records || []);
          setMemorySummary(m.summary || null);
        }
        if (covRes.ok) setCoverage(await covRes.json());
        if (cityRes.ok) {
          const c = await cityRes.json();
          setCities(c.cities || []);
          if (c.cities?.length > 0) setSelectedCitySlug(c.cities[0].slug);
        }
        if (assetRes.ok) {
          const a = await assetRes.json();
          setAssets(a.assets || []);
          setAssetStatusSummary(a.statusSummary || {});
        }
        if (benchRes.ok) {
          const b = await benchRes.json();
          setBenchmarks(b.comparisons || []);
        }
        if (obsRes.ok) {
          const o = await obsRes.json();
          setObservatoryProjects(o.projects || []);
          setObservatorySummary(o.lifecycleSummary || null);
          setObservatoryNotice(o.announcementVsCompletionNotice || '');
        }
        if (jobsRes.ok) {
          const j = await jobsRes.json();
          setJobsRecords(j.records || []);
          setJobsNotice(j.integrityNotice || '');
        }
        if (svcRes.ok) {
          const s = await svcRes.json();
          setPublicServicesList(s.services || []);
          setMesobNotice(s.platformNotice || '');
        }
        if (cliRes.ok) {
          const cl = await cliRes.json();
          setClimateRecords(cl.records || []);
          setEmergencyNotice(cl.emergencyDisclaimer || '');
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load National Intelligence data.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    loadMemory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memClassification, memImplStatus]);

  useEffect(() => {
    loadAssets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetStatusFilter, assetCategoryFilter]);

  useEffect(() => {
    loadBenchmarks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [benchmarkTopic, selectedCountries]);

  useEffect(() => {
    if (!selectedCitySlug) return;
    apiFetch(`/api/cities/${selectedCitySlug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setCityDossier({
            linkedProjects: d.linkedProjects || [],
            linkedAssets: d.linkedAssets || [],
            linkedBusinesses: d.linkedBusinesses || [],
          });
        }
      })
      .catch(() => {});
  }, [selectedCitySlug]);

  const inspectRecordHistory = async (recordId: number) => {
    const res = await apiFetch(`/api/memory/${recordId}/history`);
    if (res.ok) {
      const data = await res.json();
      setSelectedHistory({ record: data.record, versions: data.versions || [] });
    }
  };

  const inspectObservatoryHistory = async (projectId: number) => {
    const res = await apiFetch(`/api/observatory/${projectId}/history`);
    if (res.ok) {
      const data = await res.json();
      setSelectedObservatoryHistory({ project: data.project, history: data.history || [] });
    }
  };

  const activeCity = cities.find((c) => c.slug === selectedCitySlug) || cities[0] || null;

  return (
    <section className="space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-semibold tracking-widest uppercase text-[#BB9445]">
            KAKU National Intelligence Architecture · Phase 3D
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 font-editorial">
            Ethiopia National Memory, Coverage, Cities, Assets & Benchmarks
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Long-term institutional archive preserving dated policies, transparent knowledge-gap telemetry across
            regional coverage, city transformation histories, verified national assets, and compatible
            peer-country benchmarks.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          {(
            [
              { id: 'observatory', label: 'Observatory', icon: Activity },
              { id: 'memory', label: 'National Memory', icon: Archive },
              { id: 'coverage', label: 'Coverage & Gaps', icon: Layers },
              { id: 'cities', label: 'Cities', icon: Building2 },
              { id: 'assets', label: 'Assets', icon: Factory },
              { id: 'jobs', label: 'Jobs & Skills', icon: Briefcase },
              { id: 'services', label: 'Public Services', icon: Landmark },
              { id: 'climate', label: 'Climate & Resilience', icon: CloudRain },
              { id: 'benchmarks', label: 'Benchmarks', icon: Globe2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === item.id ? 'bg-white text-[#084868] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && !error.includes('isolated from the production API') && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm">{error}</div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* TAB 0: NATIONAL DEVELOPMENT OBSERVATORY */}
          {tab === 'observatory' && (
            <div className="space-y-6">
              <div className="bg-[#084868]/[0.04] border border-[#084868]/20 rounded-xl p-4 text-xs sm:text-sm text-slate-800">
                <strong className="text-[#084868]">Lifecycle Integrity Principle: </strong>
                {observatoryNotice ||
                  'KAKU National Development Observatory separates official announcements and planned targets from construction progress, operational delivery, delays, or suspensions.'}
              </div>

              {observatorySummary && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Total Tracked</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-[#084868] mt-1">
                      {observatorySummary.total}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Announced / Planned</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-sky-700 mt-1">
                      {observatorySummary.announcedOrPlanned}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Under Construction</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
                      {observatorySummary.underConstruction}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Operational / Completed</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
                      {observatorySummary.operationalOrCompleted}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Delayed / Suspended</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-red-700 mt-1">
                      {observatorySummary.delayedOrSuspended}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
                <span className="text-xs font-semibold text-slate-700">Filter by Observatory Lifecycle State:</span>
                <select
                  aria-label="Filter observatory projects by status"
                  value={observatoryStatusFilter}
                  onChange={(e) => setObservatoryStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">All Lifecycle States</option>
                  <option value="Announced">Announced</option>
                  <option value="Planned">Planned</option>
                  <option value="Procurement">Procurement</option>
                  <option value="Under construction">Under construction</option>
                  <option value="Operational">Operational</option>
                  <option value="Completed">Completed</option>
                  <option value="Delayed">Delayed</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>

              {selectedObservatoryHistory && (
                <div className="bg-[#084868]/[0.03] border border-[#084868]/30 rounded-xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#084868]">
                        Immutable Project Change History
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                        {selectedObservatoryHistory.project.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedObservatoryHistory(null)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedObservatoryHistory.history.map((h) => (
                      <div key={h.id} className="bg-white border border-slate-200 rounded-lg p-3.5 text-xs space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#084868]">
                            {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : `Baseline: ${h.newStatus}`} ({h.verificationStatus})
                          </span>
                          <span className="text-slate-500 font-mono">
                            By {h.changedBy} · {String(h.recordedAt).slice(0, 10)}
                          </span>
                        </div>
                        <p className="text-slate-700">{h.changeReason}</p>
                        {h.verifiedResults && (
                          <p className="text-slate-600"><strong>Verified State:</strong> {h.verifiedResults}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {observatoryProjects.filter((p) => observatoryStatusFilter === 'all' || p.status === observatoryStatusFilter).length === 0 ? (
                <EvidenceEmptyState
                  title="No source-reviewed project lifecycle records are available in this view"
                  description="Announcements, plans, construction, operations, delays and suspensions are shown only when dated source evidence supports the status. A missing record does not mean a project does not exist."
                />
              ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {observatoryProjects
                  .filter((p) => observatoryStatusFilter === 'all' || p.status === observatoryStatusFilter)
                  .map((p) => (
                    <article key={p.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <VerificationLabel status={p.verificationStatus} />
                          <span className="font-mono font-semibold text-[#084868]">
                            {p.status} · {p.region}
                          </span>
                        </div>
                        <div>
                          <h3 className="text-base font-semibold text-slate-900 font-editorial">{p.name}</h3>
                          <p className="text-xs text-slate-500">{p.responsibleOrg} · Announced {p.announcedDate}</p>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>
                        <div className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs text-slate-700">
                          {p.targets && <p><strong>Targets:</strong> {p.targets}</p>}
                          {p.reportedOutcomes && <p><strong>Reported Outcomes:</strong> {p.reportedOutcomes}</p>}
                          {p.verifiedResults && <p><strong>Verified Results:</strong> {p.verifiedResults}</p>}
                          {p.policyAlignment && <p><strong>Policy Alignment:</strong> {p.policyAlignment}</p>}
                        </div>
                      </div>
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-500">{p.historyCount} change snapshot(s)</span>
                        <button
                          type="button"
                          onClick={() => inspectObservatoryHistory(p.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#084868] border border-[#084868]/30 rounded-lg hover:bg-[#084868]/5 cursor-pointer whitespace-nowrap"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>Inspect Change History</span>
                        </button>
                      </div>
                    </article>
                  ))}
              </div>
              )}
            </div>
          )}

          {/* TAB 1: NATIONAL MEMORY & POLICY TIMELINE */}
          {tab === 'memory' && (
            <div className="space-y-6">
              {memorySummary && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Archived Records</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-[#084868] mt-1">
                      {memorySummary.totalPublishedRecords}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Verified Facts</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
                      {memorySummary.byClassification.verified_fact || 0}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Official Announcements</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-[#084868] mt-1">
                      {memorySummary.byClassification.official_announcement || 0}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Reported Information</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-slate-700 mt-1">
                      {memorySummary.byClassification.reported_information || 0}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs text-slate-500">Revised / Disputed</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
                      {memorySummary.multiVersionCount} / {memorySummary.disputedCount}
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memQuery}
                    onChange={(e) => setMemQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadMemory()}
                    placeholder="Search policies, decrees, institutions, events..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFB] border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
                  />
                </div>
                <select
                  value={memClassification}
                  onChange={(e) => setMemClassification(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">All Evidence Classifications</option>
                  <option value="verified_fact">Verified Fact</option>
                  <option value="official_announcement">Official Announcement</option>
                  <option value="reported_information">Reported Information</option>
                  <option value="analysis">Analysis</option>
                  <option value="estimate">Estimate</option>
                  <option value="forecast">Forecast</option>
                </select>
                <select
                  value={memImplStatus}
                  onChange={(e) => setMemImplStatus(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">All Implementation States</option>
                  <option value="enacted">Enacted</option>
                  <option value="under_implementation">Under Implementation</option>
                  <option value="completed">Completed</option>
                  <option value="planned">Planned</option>
                  <option value="announced">Announced</option>
                  <option value="disputed">Disputed</option>
                </select>
                <button
                  type="button"
                  onClick={loadMemory}
                  className="px-4 py-2 text-xs font-semibold bg-[#084868] text-white rounded-lg cursor-pointer"
                >
                  Search Archive
                </button>
              </div>

              {selectedHistory && (
                <div className="bg-[#084868]/[0.03] border border-[#084868]/30 rounded-xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#084868]">
                        Immutable National Memory Version History
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                        {selectedHistory.record.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">
                        Retention: {selectedHistory.record.retentionPolicy} · Scope: {selectedHistory.record.accessScope}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedHistory(null)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedHistory.versions.map((ver) => (
                      <div key={ver.id} className="bg-white border border-slate-200 rounded-lg p-3.5 text-xs space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#084868]">
                            Version v{ver.versionNumber} · {ver.changeType}
                          </span>
                          <span className="text-slate-500 font-mono">
                            Event: {ver.eventDate || ver.publishedAt} · Published: {ver.publishedAt} · By: {ver.changedBy}
                          </span>
                        </div>
                        <p className="text-slate-700">{ver.summary}</p>
                        <p className="text-slate-500 italic">Reason: {ver.changeReason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {memoryRecords.length === 0 && (
                  <EvidenceEmptyState
                    title="National Memory has no published records in this view yet"
                    description="The archive displays source-attributed records that have passed publication review. Pending AI discoveries, incomplete submissions and disputed material are not silently promoted into the public archive."
                  />
                )}
                {memoryRecords.slice(0, 30).map((rec) => (
                  <article
                    key={rec.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-start justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <VerificationLabel status={rec.verificationStatus} />
                        <span
                          className={`px-2 py-0.5 rounded border font-medium ${
                            CLASSIFICATION_STYLES[rec.evidenceClassification] || CLASSIFICATION_STYLES.reported_information
                          }`}
                        >
                          {rec.evidenceClassification.replace(/_/g, ' ')}
                        </span>
                        {rec.implementationStatus && rec.implementationStatus !== 'not_applicable' && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                            {rec.implementationStatus.replace(/_/g, ' ')}
                          </span>
                        )}
                        <span className="font-mono text-slate-500">v{rec.versionNumber}</span>
                        <span className="text-slate-400">·</span>
                        <span className="capitalize text-slate-600">{rec.domain}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">{rec.geographicCoverage || 'Geographic scope unknown'}</span>
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 font-editorial">{rec.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{rec.summary}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                        <span>
                          Institution: <strong className="text-slate-700">{rec.issuingInstitution || rec.sourceName}</strong>
                        </span>
                        <span className="font-mono tabular-nums">Event Date: {rec.eventDate || 'Not separately recorded'}</span>
                        <span className="font-mono tabular-nums">Published: {rec.publishedAt}</span>
                        <span className="font-mono tabular-nums">Source assessment: {typeof rec.sourceReliabilityScore === 'number' ? `${rec.sourceReliabilityScore}/100` : 'Not assessed'}</span>
                      </div>
                    </div>

                    <div className="flex md:flex-col items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => inspectRecordHistory(rec.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#084868] border border-[#084868]/30 rounded-lg hover:bg-[#084868]/5 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>Version History</span>
                      </button>
                      <a
                        href={rec.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#084868]"
                      >
                        <span>Original Source</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: COVERAGE & KNOWLEDGE GAPS */}
          {tab === 'coverage' && coverage && (
            <div className="space-y-6">
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
                <div>
                  <strong className="font-semibold block">KAKU Non-Existence Principle</strong>
                  <span>{coverage.nonExistencePrinciple}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <span className="text-xs text-slate-500">Regions & Chartered Cities</span>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-[#084868] mt-1">
                    {coverage.summary.regionsTracked}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <span className="text-xs text-slate-500">Regions Not Yet Assessed</span>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
                    {coverage.summary.regionsNotAssessed ?? 'Not collected'}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <span className="text-xs text-slate-500">Sector Categories</span>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-[#084868] mt-1">
                    {coverage.summary.sectorsTracked}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <span className="text-xs text-slate-500">Federal Institutions Tracked</span>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    {coverage.summary.federalInstitutionsTracked}
                  </p>
                </div>
              </div>

              {coverage.regionCoverage.length === 0 ? (
                <EvidenceEmptyState
                  title="No source-reviewed administrative-area records are available"
                  description="Regional coverage is generated from the reviewed administrative-area registry. KAKU does not insert a fixed list of places or infer that unlisted areas do not exist."
                />
              ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <div className="p-4 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Regional Coverage Matrix
                  </h3>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4">Region / City</th>
                      <th className="py-3 px-4">Confidence</th>
                      <th className="py-3 px-4 text-right">Records</th>
                      <th className="py-3 px-4 text-right">Profiles</th>
                      <th className="py-3 px-4 text-right">Assets</th>
                      <th className="py-3 px-4 text-right">Businesses</th>
                      <th className="py-3 px-4">Transparent Coverage Gaps</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {coverage.regionCoverage.map((r) => (
                      <tr key={r.slug} className="align-top">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{r.name}</div>
                          <div className="text-slate-500">Capital: {r.capital}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded border font-medium capitalize ${
                              CONFIDENCE_STYLES[r.computedConfidence]
                            }`}
                          >
                            {r.computedConfidence === 'not_assessed' ? 'Not assessed' : r.computedConfidence}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{r.counts.knowledgeRecords}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{r.counts.domainProfiles}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{r.counts.nationalAssets}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{r.counts.businesses}</td>
                        <td className="py-3 px-4 text-slate-600 max-w-md">
                          {r.missingDataSignals.slice(0, 2).join(' ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              )}

              {coverage.sectorCoverage.length === 0 ? (
                <EvidenceEmptyState
                  title="Sector coverage has not yet been assessed"
                  description="Sector coverage appears as records are collected, reviewed and linked to the shared knowledge system."
                />
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coverage.sectorCoverage.map((s) => (
                  <div key={s.sectorId} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900">{s.label}</h4>
                      <span
                        className={`px-2 py-0.5 text-[11px] rounded border font-medium capitalize ${
                          CONFIDENCE_STYLES[s.confidence]
                        }`}
                      >
                        {s.confidence}
                      </span>
                    </div>
                    <p className="text-xs font-mono tabular-nums text-slate-600">
                      {s.counts.knowledgeRecords} records · {s.counts.domainProfiles} profiles · {s.counts.entities} entities · {s.counts.nationalAssets} assets
                    </p>
                    {s.missingSignals.length > 0 && (
                      <p className="text-xs text-amber-800 bg-amber-50 rounded p-2">
                        {s.missingSignals.join(' ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              )}
            </div>
          )}
          {tab === 'coverage' && !coverage && (
            <EvidenceEmptyState
              title="Regional coverage data is not available"
              description="Coverage will appear when source-reviewed region records and linked national records can be retrieved. This may indicate that collection has not begun or that the coverage service is unavailable."
            />
          )}

          {/* TAB 3: CITIES & TRANSFORMATION */}
          {tab === 'cities' && activeCity && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-1">
                  Canonical Ethiopian Cities ({cities.length})
                </h3>
                <div className="space-y-2">
                  {cities.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setSelectedCitySlug(c.slug)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        activeCity.slug === c.slug
                          ? 'bg-[#084868] text-white border-[#084868]'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-[#084868]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{c.name}</span>
                        <span
                          className={`text-[11px] font-mono ${
                            activeCity.slug === c.slug ? 'text-white/80' : 'text-slate-500'
                          }`}
                        >
                          {c.regionName}
                        </span>
                      </div>
                      <div
                        className={`text-xs mt-1 flex items-center justify-between ${
                          activeCity.slug === c.slug ? 'text-white/85' : 'text-slate-500'
                        }`}
                      >
                        <span>{c.cityTier.replace('_', ' ')}</span>
                        <span>{c.milestonesCount} transformation milestone(s)</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-8 space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#2592B1] font-semibold">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{activeCity.regionName}</span>
                        <span>·</span>
                        <span className="font-mono">{activeCity.canonicalId}</span>
                      </div>
                      <h2 className="text-2xl font-semibold text-slate-900 font-editorial mt-1">
                        {activeCity.name}
                      </h2>
                      {activeCity.aliases.length > 0 && (
                        <p className="text-xs text-slate-500 mt-1">
                          Also known as: {activeCity.aliases.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="text-right text-xs">
                      <span className="text-slate-500 block">Historical population reference</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                        {activeCity.populationCensus2007
                          ? activeCity.populationCensus2007.toLocaleString('en-US')
                          : 'Not available in this record'}
                      </span>
                      {activeCity.elevationMeters && (
                        <span className="block text-slate-500 font-mono">Elev: {activeCity.elevationMeters}m</span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-700">
                    <strong>Demographic Provenance:</strong> {activeCity.populationReferenceNote}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="space-y-1">
                      <h4 className="font-semibold text-[#084868]">Economic Base</h4>
                      <p className="text-slate-600 leading-relaxed">{activeCity.economicBase}</p>
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-semibold text-[#084868]">Infrastructure</h4>
                      <p className="text-slate-600 leading-relaxed">{activeCity.infrastructureProfile}</p>
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-semibold text-[#084868]">Education & Health</h4>
                      <p className="text-slate-600 leading-relaxed">{activeCity.educationHealthProfile}</p>
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-semibold text-[#084868]">Tourism & Heritage</h4>
                      <p className="text-slate-600 leading-relaxed">{activeCity.tourismProfile}</p>
                    </div>
                  </div>

                  <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <strong>Missing Municipal Data Notice:</strong> {activeCity.missingDataNote}
                    </div>
                  </div>
                </div>

                {/* Transformation Timeline: Historical Baseline vs Current State */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-base font-semibold text-slate-900 font-editorial">
                      Dated Urban Transformation Evidence
                    </h3>
                    {onAskAssistant && (
                      <button
                        type="button"
                        onClick={() => onAskAssistant(`Summarize urban infrastructure and economic transformation in ${activeCity.name}, Ethiopia.`)}
                        className="text-xs font-semibold text-[#084868] hover:text-[#2592B1] cursor-pointer"
                      >
                        Ask KAKU AI about {activeCity.name} →
                      </button>
                    )}
                  </div>

                  {activeCity.milestones.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No structured multi-date before/after transformation milestones have been verified yet for {activeCity.name}.
                      Absence of milestones reflects uncollected records rather than absence of urban activity.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {activeCity.milestones.map((m) => (
                        <div key={m.id} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-[#F8FAFB]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-slate-900">{m.title}</h4>
                            <div className="flex items-center gap-2 text-[11px]">
                              <VerificationLabel status={m.verificationStatus} />
                              <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-medium capitalize">
                                {m.changeStatus.replace('_', ' ')}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
                              <span className="font-mono text-[11px] font-semibold text-slate-500 block">
                                HISTORICAL BASELINE ({m.baselineDate})
                              </span>
                              <p className="text-slate-700 leading-relaxed">{m.historicalBaseline}</p>
                            </div>
                            <div className="bg-white border border-[#084868]/30 rounded-lg p-3 space-y-1">
                              <span className="font-mono text-[11px] font-semibold text-[#084868] block">
                                CURRENT STATE ({m.currentDate})
                              </span>
                              <p className="text-slate-800 leading-relaxed">{m.currentState}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                            <span>{m.comparisonNote}</span>
                            <a
                              href={m.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#084868] font-medium shrink-0"
                            >
                              <span>{m.sourceName}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {cityDossier && (cityDossier.linkedAssets.length > 0 || cityDossier.linkedBusinesses.length > 0) && (
                    <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="font-semibold text-slate-700 block mb-1.5">
                          Linked Strategic Assets ({cityDossier.linkedAssets.length})
                        </span>
                        <ul className="space-y-1 text-slate-600">
                          {cityDossier.linkedAssets.map((a) => (
                            <li key={a.id}>• {a.name} ({a.operationalStatus.replace('_', ' ')})</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700 block mb-1.5">
                          Marketplace Presence ({cityDossier.linkedBusinesses.length})
                        </span>
                        <ul className="space-y-1 text-slate-600">
                          {cityDossier.linkedBusinesses.map((b) => (
                            <li key={b.id}>• {b.name} — {b.category}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'cities' && !activeCity && (
            <EvidenceEmptyState
              title="No reviewed city profiles have been collected yet"
              description="City dossiers appear when a city record has source-backed geographic identity and reviewed supporting information. No city is preselected or inserted as an example."
            />
          )}
          {/* TAB 4: NATIONAL ASSET INTELLIGENCE */}
          {tab === 'assets' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { key: 'operational', label: 'Operational' },
                  { key: 'under_construction', label: 'Under Construction' },
                  { key: 'planned', label: 'Planned' },
                  { key: 'proposed', label: 'Proposed' },
                  { key: 'potential_opportunity', label: 'Potential Opportunity' },
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setAssetStatusFilter(assetStatusFilter === s.key ? 'all' : s.key)}
                    className={`text-left bg-white border rounded-xl p-4 transition-colors cursor-pointer ${
                      assetStatusFilter === s.key ? 'border-[#084868] ring-1 ring-[#084868]' : 'border-slate-200'
                    }`}
                  >
                    <span className="text-xs text-slate-500">{s.label}</span>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                      {assetStatusSummary[s.key] || 0}
                    </p>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={assetCategoryFilter}
                  onChange={(e) => setAssetCategoryFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">All Asset Categories</option>
                  <option value="energy_generation">Energy & Power Generation</option>
                  <option value="industrial_park">Industrial Parks & SEZs</option>
                  <option value="logistics_trade">Logistics, Dry Ports & Aviation</option>
                  <option value="agricultural_zone">Agricultural Zones & Corridors</option>
                  <option value="water_basin">Water & River Basins</option>
                  <option value="tourism_heritage">Tourism & Heritage Sites</option>
                  <option value="education_research">Universities & Research Centers</option>
                  <option value="tech_telecom">Telecom & Digital Infrastructure</option>
                </select>
                <select
                  value={assetStatusFilter}
                  onChange={(e) => setAssetStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">All Asset Lifecycle Statuses</option>
                  <option value="operational">Operational</option>
                  <option value="under_construction">Under Construction</option>
                  <option value="planned">Planned</option>
                  <option value="proposed">Proposed</option>
                  <option value="potential_opportunity">Potential Opportunity (Not Built)</option>
                </select>
              </div>

              {assets.length === 0 ? (
                <EvidenceEmptyState
                  title="No evidence-reviewed national assets are available for this selection"
                  description="Assets appear only after their identity, location, lifecycle status and source evidence have been reviewed. Try another filter or return after new records have been collected."
                />
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assets.map((asset) => (
                  <article key={asset.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 text-[11px] rounded border font-semibold uppercase tracking-wide ${
                          ASSET_STATUS_STYLES[asset.operationalStatus] || ASSET_STATUS_STYLES.proposed
                        }`}
                      >
                        {asset.operationalStatus.replace(/_/g, ' ')}
                      </span>
                      <VerificationLabel status={asset.verificationStatus} />
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-slate-900 font-editorial">{asset.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {asset.region} · {asset.locationName}
                      </p>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{asset.summary}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-[#F8FAFB] border border-slate-200 rounded-lg p-3">
                      <div>
                        <span className="text-slate-500 block">Capacity / Scale</span>
                        <span className="font-medium text-slate-900">{asset.capacityOrScale}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Responsible Institution</span>
                        <span className="font-medium text-slate-900">{asset.responsibleInstitution}</span>
                      </div>
                    </div>

                    <p className="text-xs text-amber-800 bg-amber-50/70 rounded px-3 py-2">
                      <strong>Data Gap:</strong> {asset.dataGapsNote}
                    </p>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                      <span className="font-mono">Verified: {asset.lastVerifiedAt}</span>
                      <a
                        href={asset.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#084868] font-medium"
                      >
                        <span>{asset.sourceName}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
              )}
            </div>
          )}

          {/* TAB 5: INTERNATIONAL BENCHMARKING */}
          {tab === 'benchmarks' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700 mr-1">Topic:</span>
                  {[
                    { id: 'all', label: 'All Topics' },
                    { id: 'macroeconomy', label: 'Macroeconomy' },
                    { id: 'energy_electricity', label: 'Energy' },
                    { id: 'digital_connectivity', label: 'Digital' },
                    { id: 'agriculture_yields', label: 'Agriculture' },
                    { id: 'trade_logistics', label: 'Trade' },
                    { id: 'education_human_capital', label: 'Human Capital' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBenchmarkTopic(t.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                        benchmarkTopic === t.id
                          ? 'bg-[#084868] text-white border-[#084868]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-[#084868]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500">Peers:</span>
                  {Array.from(new Map(
                    benchmarks.flatMap((group) => group.rows)
                      .filter((row) => !row.isEthiopia)
                      .map((row) => [row.countryCode, row.countryName] as const),
                  ).entries()).map(([code, countryName]) => {
                    const active = selectedCountries.includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() =>
                          setSelectedCountries((prev) =>
                            active ? prev.filter((c) => c !== code) : [...prev, code]
                          )
                        }
                        className={`px-2 py-1 rounded font-mono border cursor-pointer ${
                          active
                            ? 'bg-[#2592B1]/10 text-[#084868] border-[#2592B1]'
                            : 'bg-white text-slate-500 border-slate-200'
                        }`}
                      >
                        {countryName} ({code})
                      </button>
                    );
                  })}
                </div>
              </div>

              {benchmarks.length === 0 ? (
                <EvidenceEmptyState
                  title="No comparable source-reviewed indicators are available yet"
                  description="Peer comparisons appear only when KAKU has comparable definitions, reference periods, geographic scope and traceable publisher evidence. Missing series are not ranked or estimated."
                />
              ) : (
              <div className="space-y-5">
                {benchmarks.map((group) => (
                  <div key={group.indicatorCode} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono text-[#2592B1]">
                          <span>{group.indicatorCode}</span>
                          <span>·</span>
                          <span>Unit: {group.unit}</span>
                          <span>·</span>
                          <span>Group: {group.compatibilityGroup}</span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 font-editorial mt-0.5">
                          {group.indicatorName}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">{group.methodologyNote}</p>
                      </div>
                      <span className="text-xs text-slate-500">{group.sourceName}</span>
                    </div>

                    {group.warnings.length > 0 && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 space-y-1">
                        {group.warnings.map((w, i) => (
                          <p key={i}>• {w}</p>
                        ))}
                      </div>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2.5 px-3">Country</th>
                            <th className="py-2.5 px-3">Value</th>
                            <th className="py-2.5 px-3">Year</th>
                            <th className="py-2.5 px-3">Provenance</th>
                            <th className="py-2.5 px-3">Missing / Methodology Note</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {group.rows.map((row) => (
                            <tr key={row.id} className={row.isEthiopia ? 'bg-[#084868]/[0.04] font-medium' : ''}>
                              <td className="py-2.5 px-3 text-slate-900">
                                {row.countryName} <span className="font-mono text-slate-400">({row.countryCode})</span>
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                                {row.numericValue === null ? (
                                  <span className="text-amber-700">{row.displayValue}</span>
                                ) : (
                                  row.displayValue
                                )}
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">{row.referenceYear}</td>
                              <td className="py-2.5 px-3 text-slate-500">{row.dataOrigin.replace(/_/g, ' ')}</td>
                              <td className="py-2.5 px-3 text-slate-600">{row.missingReason || 'Comparable WDI series'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {(group.lessonsForEthiopia || group.institutionalContextDifferences || (group.adoptionPrerequisites && group.adoptionPrerequisites.length > 0)) && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                        {group.lessonsForEthiopia && (
                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                            <span className="font-semibold text-[#084868] block">Lessons for Ethiopia</span>
                            <p className="text-slate-700 leading-relaxed">{group.lessonsForEthiopia}</p>
                          </div>
                        )}
                        {group.institutionalContextDifferences && (
                          <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-3 space-y-1">
                            <span className="font-semibold text-amber-900 block">Institutional & Structural Context</span>
                            <p className="text-amber-950 leading-relaxed">{group.institutionalContextDifferences}</p>
                          </div>
                        )}
                        {group.adoptionPrerequisites && group.adoptionPrerequisites.length > 0 && (
                          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
                            <span className="font-semibold text-slate-900 block">Adoption Prerequisites</span>
                            <ul className="space-y-1 text-slate-700">
                              {group.adoptionPrerequisites.map((pre, i) => (
                                <li key={i}>• {pre}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              )}
            </div>
          )}

          {/* TAB 6: JOBS & SKILLS INTELLIGENCE */}
          {tab === 'jobs' && (
            <div className="space-y-6">
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 text-xs sm:text-sm text-amber-950">
                <strong className="font-semibold">Vacancy & Labor Data Integrity Notice: </strong>
                {jobsNotice ||
                  'KAKU Jobs & Skills Intelligence tracks skills demand, TVET/university training pathways, and official institutional references without fabricating live private vacancy counts.'}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
                <span className="text-xs font-semibold text-slate-700">Filter by Sector:</span>
                <select
                  aria-label="Filter jobs and skills by sector"
                  value={jobsSectorFilter}
                  onChange={(e) => setJobsSectorFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">All Economic Sectors</option>
                  {Array.from(new Set(jobsRecords.map((r) => r.sector))).map((sec) => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>

              {jobsRecords.filter((r) => jobsSectorFilter === 'all' || r.sector === jobsSectorFilter).length === 0 ? (
                <EvidenceEmptyState
                  title="No reviewed jobs or skills records are available in this view"
                  description="Training pathways and labour-demand records require dated source evidence. KAKU does not invent current vacancies, employer demand or salary figures."
                />
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {jobsRecords
                  .filter((r) => jobsSectorFilter === 'all' || r.sector === jobsSectorFilter)
                  .map((job) => (
                    <article key={job.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#084868] uppercase tracking-wide">
                          {job.sector} · {job.credentialLevel}
                        </span>
                        <VerificationLabel status={job.verificationStatus} />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 font-editorial">{job.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{job.region} · {job.employerDemandLevel}</p>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{job.summary}</p>
                      <div className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-3 text-xs space-y-1.5">
                        <p><strong>Training Providers:</strong> {job.trainingProvider}</p>
                        <p><strong>Key Skills:</strong> {job.skillsRequired.join(' · ')}</p>
                        <p><strong>Regional Employment Context:</strong> {job.regionalEmploymentNote}</p>
                      </div>
                      <p className="text-xs text-amber-900 bg-amber-50/70 border border-amber-200 rounded-lg p-2.5">
                        <strong>Missing Vacancy Data:</strong> {job.missingVacancyDataNote}
                      </p>
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                        <span className="font-mono">Verified: {job.lastVerifiedAt}</span>
                        <a
                          href={job.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#084868] font-medium"
                        >
                          <span>{job.sourceName}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </article>
                  ))}
              </div>
              )}
            </div>
          )}

          {/* TAB 7: PUBLIC SERVICE DISCOVERY (NON-MESOB GUIDE) */}
          {tab === 'services' && (
            <div className="space-y-6">
              <div className="bg-[#084868]/[0.06] border border-[#084868]/30 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-900">
                <ShieldAlert className="w-5 h-5 text-[#084868] shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block text-[#084868]">
                    Independent Discovery Guide — Not MESOB & No Transaction Execution
                  </strong>
                  <span>
                    {mesobNotice ||
                      'KAKU does NOT duplicate MESOB or execute official government transactions. Always submit applications directly on the authoritative government portal.'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
                <span className="text-xs font-semibold text-slate-700">Filter Public Service Guides:</span>
                <select
                  aria-label="Filter public services by category"
                  value={serviceCatFilter}
                  onChange={(e) => setServiceCatFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">All Service Categories</option>
                  {Array.from(new Set(publicServicesList.map((s) => s.category))).map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {publicServicesList.filter((s) => serviceCatFilter === 'all' || s.category === serviceCatFilter).length === 0 ? (
                <EvidenceEmptyState
                  title="No source-reviewed public service guides are available yet"
                  description="KAKU will show a guide only when the responsible institution, official channel, eligibility, process, fees and geographic availability are supported by current source evidence. KAKU does not execute government transactions."
                />
              ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {publicServicesList
                  .filter((s) => serviceCatFilter === 'all' || s.category === serviceCatFilter)
                  .map((svc) => (
                    <article key={svc.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#084868] uppercase tracking-wide">{svc.category}</span>
                          <span className="font-mono text-slate-500">Verified {svc.lastVerifiedAt}</span>
                        </div>
                        <div>
                          <h3 className="text-base font-semibold text-slate-900 font-editorial">{svc.name}</h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Institution: <strong>{svc.responsibleInstitution}</strong>
                          </p>
                          <p className="text-xs text-slate-500">Channel: {svc.officialChannel}</p>
                        </div>
                        <p className="text-xs text-slate-700"><strong>Eligibility:</strong> {svc.eligibility}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F8FAFB] border border-slate-200 rounded-lg p-3">
                          <div>
                            <strong className="text-slate-900 block mb-1">Required Documents</strong>
                            <ul className="space-y-1 text-slate-600">
                              {svc.requiredDocuments.map((d, i) => (
                                <li key={i}>• {d}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <strong className="text-slate-900 block mb-1">Process Steps</strong>
                            <ol className="space-y-1 text-slate-600 list-decimal list-inside">
                              {svc.processSteps.map((st, i) => (
                                <li key={i}>{st}</li>
                              ))}
                            </ol>
                          </div>
                        </div>
                        <div className="text-xs text-slate-600 space-y-1">
                          <p><strong>Fees:</strong> {svc.applicableFees}</p>
                          <p><strong>Availability:</strong> {svc.geographicAvailability} ({svc.onlineAvailability})</p>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <VerificationLabel status={svc.verificationStatus} />
                        <a
                          href={svc.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#084868] hover:text-[#2592B1]"
                        >
                          <span>Go to Official Government Portal</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </article>
                  ))}
              </div>
              )}
            </div>
          )}

          {/* TAB 8: CLIMATE & RESILIENCE INTELLIGENCE */}
          {tab === 'climate' && (
            <div className="space-y-6">
              <div className="bg-red-50/80 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-red-950">
                <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block text-red-900">
                    Non-Emergency Warning Disclaimer (Consult EMI & NDRMC for Active Alerts)
                  </strong>
                  <span>
                    {emergencyNotice ||
                      'KAKU Ethiopia does NOT act as an official emergency warning or evacuation service. Consult the Ethiopian Meteorology Institute (EMI) and NDRMC for live alerts.'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
                <span className="text-xs font-semibold text-slate-700">Filter Climate & Hazard Domain:</span>
                <select
                  aria-label="Filter climate intelligence by hazard or domain"
                  value={climateDomainFilter}
                  onChange={(e) => setClimateDomainFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">All Climate & Resilience Domains</option>
                  <option value="drought">Drought Exposure</option>
                  <option value="flooding">Flooding Risk</option>
                  <option value="rainfall">Rainfall Variability</option>
                  <option value="agricultural_exposure">Agricultural Climate Exposure</option>
                  <option value="water_resources">Water Resources</option>
                  <option value="resilience_project">Resilience Projects</option>
                </select>
              </div>

              {climateRecords.filter((c) => climateDomainFilter === 'all' || c.hazardOrDomain === climateDomainFilter).length === 0 ? (
                <EvidenceEmptyState
                  title="No reviewed climate or resilience records are available in this view"
                  description="Climate observations, risk assessments and resilience projects require a stated observation period, geographic scope and source. This empty state is not a safety or emergency alert."
                />
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {climateRecords
                  .filter((c) => climateDomainFilter === 'all' || c.hazardOrDomain === climateDomainFilter)
                  .map((cl) => (
                    <article key={cl.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold uppercase tracking-wide text-[#084868]">
                          {cl.hazardOrDomain.replace(/_/g, ' ')} · {cl.observationPeriod}
                        </span>
                        <VerificationLabel status={cl.verificationStatus} />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 font-editorial">{cl.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{cl.region} · {cl.severityOrTrend}</p>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{cl.summary}</p>
                      <div className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-3 text-xs space-y-1.5">
                        <p><strong>Agricultural Impact:</strong> {cl.agriculturalImpact}</p>
                        <p><strong>Resilience Action:</strong> {cl.resilienceProjectStatus}</p>
                        <p><strong>Institution:</strong> {cl.responsibleInstitution}</p>
                      </div>
                      <p className="text-xs text-amber-900 bg-amber-50/70 border border-amber-200 rounded-lg p-2.5">
                        <strong>Monitoring Gap:</strong> {cl.missingDataNote}
                      </p>
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                        <span className="font-mono">Verified: {cl.lastVerifiedAt}</span>
                        <a
                          href={cl.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#084868] font-medium"
                        >
                          <span>{cl.sourceName}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </article>
                  ))}
              </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
