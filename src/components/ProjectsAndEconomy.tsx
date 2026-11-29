import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../lib/api';
import { ExternalLink } from 'lucide-react';
import { EconomicIndicatorItem, NationalProjectItem } from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';

export function EconomicSnapshot({ indicators }: { indicators: EconomicIndicatorItem[] }) {
  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1] mb-1">
            Macroeconomic & Policy Indicators
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Ethiopia Economic Snapshot
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Each figure shows its reporting period and source. “Last checked” is KAKU’s retrieval/review date, not the publisher’s release date.
        </p>
      </div>

      {indicators.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          <h3 className="font-semibold">Economic indicators are not available yet</h3>
          <p className="mt-1 leading-6">KAKU is unable to display a sourced snapshot right now. No figures are being estimated or invented. Please check again after the data service is restored.</p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {indicators.map((ind) => (
          <div
            key={ind.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <VerificationLabel status={ind.verificationStatus} />
                <span className="font-mono tabular-nums text-slate-400">
                  Last checked {ind.updatedDate}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-700">{ind.label}</h3>
              <p className="text-2xl sm:text-3xl font-semibold text-[#084868] font-mono tabular-nums">
                {ind.value}
              </p>
              <p className="text-xs text-slate-500">
                {ind.unit} · {ind.reportingPeriod} ·{' '}
                <span
                  className={
                    ind.dataOrigin === 'live_api'
                      ? 'text-[#084868] font-semibold'
                      : 'text-amber-800'
                  }
                >
                  {ind.dataOrigin === 'live_api' ? 'Live API retrieval' : 'Seed / curated reference'}
                </span>
              </p>
              {ind.notes && <p className="text-xs text-slate-600 leading-relaxed">{ind.notes}</p>}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 truncate pr-2">{ind.sourceName}</span>
              <a
                href={ind.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#084868] hover:text-[#2592B1] shrink-0"
              >
                <span>Source</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
      )}
    </section>
  );
}

export function isProjectVerificationStale(project: NationalProjectItem): boolean {
  const verifiedAt = Date.parse(project.lastVerifiedAt);
  return !Number.isFinite(verifiedAt) || Date.now() - verifiedAt > 365 * 24 * 60 * 60 * 1000;
}

function NationalProjectsTracker({ projects }: { projects: NationalProjectItem[] }) {
  const [sector, setSector] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const sectors = useMemo(
    () => ['all', ...Array.from(new Set(projects.map((p) => p.sector)))],
    [projects]
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const sOk = sector === 'all' || p.sector === sector;
      const stOk = statusFilter === 'all' || p.status === statusFilter;
      return sOk && stOk;
    });
  }, [projects, sector, statusFilter]);

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#BB9445] mb-1">
            Evidence-Tracked Infrastructure
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            National Development Project Intelligence
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Distinguishes official announcements and procurement from documented construction and
            operational delivery. Seeded entries represent historical reference baselines (reviewed
            early 2025) and are labeled separately from live-collected feeds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter projects by sector"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg capitalize"
          >
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec === 'all' ? 'All Sectors' : sec.replace('_', ' ')}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter projects by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
          >
            <option value="all">All Controlled Statuses</option>
            <option value="Operational">Operational</option>
            <option value="Completed">Completed</option>
            <option value="Under construction">Under construction</option>
            <option value="Procurement">Procurement</option>
            <option value="Financing secured">Financing secured</option>
            <option value="Planned">Planned</option>
            <option value="Announced">Announced</option>
            <option value="Proposed">Proposed</option>
            <option value="Delayed">Delayed</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filtered.map((project) => (
          <article
            key={project.id}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <VerificationLabel status={isProjectVerificationStale(project) ? 'PUBLISHED' : project.verificationStatus} />
                <span className={`font-mono tabular-nums ${isProjectVerificationStale(project) ? 'text-amber-800' : 'text-slate-500'}`}>
                  {project.status} · {isProjectVerificationStale(project) ? 'Historical status · review required' : `Last checked ${project.lastVerifiedAt}`}
                </span>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-slate-900 font-editorial">
                  {project.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  <span className="capitalize">{project.sector.replace('_', ' ')}</span> ·{' '}
                  {project.locationName} · {project.responsibleOrg} ·{' '}
                  <span
                    className={
                      project.dataOrigin === 'editorial_curated'
                        ? 'text-[#084868] font-medium'
                        : 'text-amber-800'
                    }
                  >
                    {project.dataOrigin === 'editorial_curated'
                      ? 'Editorial Curated'
                      : 'Reference Baseline'}
                  </span>
                </p>
              </div>

              {isProjectVerificationStale(project) && (
                <p className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950">
                  <strong>Historical reference only:</strong> this project status has not been rechecked within the last 12 months. Do not treat it as a current delivery update. The listed sources may be institutional landing pages rather than direct, dated project-status evidence.
                </p>
              )}
              <p className="text-sm text-slate-700 leading-relaxed">{project.description}</p>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFB] p-3.5 rounded-lg border border-slate-100">
                <div>
                  <span className="text-slate-500 block">Estimated Investment</span>
                  <span className="font-medium text-slate-900">
                    {project.estimatedInvestment || 'Not available'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Announced Date</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {project.announcedDate}
                  </span>
                </div>
              </div>

              {project.completionSummary && (
                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900">Completion Reality:</strong>{' '}
                  {project.completionSummary}
                </p>
              )}

              {(project.targets || project.reportedOutcomes || project.verifiedResults || project.policyAlignment) && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 space-y-1.5 text-xs text-slate-700">
                  {project.targets && (
                    <p>
                      <strong className="text-slate-900">Target:</strong> {project.targets}
                    </p>
                  )}
                  {project.reportedOutcomes && (
                    <p>
                      <strong className="text-slate-900">Reported Outcomes:</strong> {project.reportedOutcomes}
                    </p>
                  )}
                  {project.verifiedResults && (
                    <p>
                      <strong className="text-slate-900">Verified Results:</strong> {project.verifiedResults}
                    </p>
                  )}
                  {project.policyAlignment && (
                    <p>
                      <strong className="text-slate-900">Policy Alignment:</strong> {project.policyAlignment}
                    </p>
                  )}
                </div>
              )}

              {project.disputeNotes && (
                <p className="text-xs text-amber-900 bg-amber-50/70 border border-amber-200/70 rounded-lg p-3">
                  <strong>Disputed / Sensitivity Note:</strong> {project.disputeNotes}
                </p>
              )}

              {project.milestones && project.milestones.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Tracked Milestones</p>
                  <div className="space-y-1">
                    {project.milestones.map((m, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 text-xs text-slate-600"
                      >
                        <span className="truncate">
                          <span className="font-mono tabular-nums text-slate-400 mr-2">
                            {m.date}
                          </span>
                          {m.title}
                        </span>
                        <span className="text-slate-500 shrink-0">{m.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {project.supportingSources && project.supportingSources.length > 0 && (
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs">
                {project.supportingSources.map((src, i) => (
                  <a
                    key={i}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#084868] hover:text-[#2592B1]"
                  >
                    <span>
                      {src.name} ({src.publishedDate})
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}



type OutlookPoint = { year: number; value: number };
type OutlookScenario = { year: number; baseline: number; downside: number; upside: number };
type OutlookIndicator = {
  code: string;
  label: string;
  unit: string;
  method: string;
  sourceName: string;
  sourceUrl: string;
  latestActual: OutlookPoint | null;
  history: OutlookPoint[];
  scenarios: OutlookScenario[];
  caveats: string[];
};
type OutlookPayload = {
  generatedAt: string;
  source: string;
  outlookType: string;
  horizonYears: number;
  indicators: OutlookIndicator[];
  methodology: string[];
  limitations: string[];
};

function HistoricalSeriesChart({ points, label, unit }: { points: OutlookPoint[]; label: string; unit: string }) {
  const values = points.map((point) => point.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const span = maxValue - minValue || Math.max(Math.abs(maxValue) * 0.1, 1);
  const width = 640;
  const height = 210;
  const left = 54;
  const right = 18;
  const top = 18;
  const bottom = 34;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const xFor = (index: number) => left + (points.length < 2 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const yFor = (value: number) => top + ((maxValue + span * 0.08 - value) / (span * 1.16)) * plotHeight;
  const segments: OutlookPoint[][] = [];
  for (const point of points) {
    const current = segments[segments.length - 1];
    if (!current || point.year !== current[current.length - 1].year + 1) segments.push([point]);
    else current.push(point);
  }
  const ticks = [0, 1, 2, 3].map((tick) => maxValue + span * 0.08 - (span * 1.16 * tick) / 3);
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <div className="rounded-lg border border-slate-100 bg-[#FBFCFD] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-700">Historical series · observed values only</p>
        <p className="text-[10px] text-slate-500">{first.year}–{last.year} · {points.length} observations</p>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label} historical observations from ${first.year} to ${last.year}, measured in ${unit}`} className="block h-auto w-full">
        <title>{label}: historical World Bank observations, {first.year} to {last.year}</title>
        {ticks.map((tick, index) => {
          const y = top + (index / 3) * plotHeight;
          return (
            <g key={index}>
              <line x1={left} y1={y} x2={width - right} y2={y} stroke="#E2E8F0" strokeDasharray="3 4" />
              <text x={left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">{tick.toFixed(1)}</text>
            </g>
          );
        })}
        <line x1={left} y1={top} x2={left} y2={height - bottom} stroke="#CBD5E1" />
        <line x1={left} y1={height - bottom} x2={width - right} y2={height - bottom} stroke="#CBD5E1" />
        {segments.filter((segment) => segment.length > 1).map((segment, segmentIndex) => (
          <polyline key={segmentIndex} points={segment.map((point) => {
            const index = points.findIndex((candidate) => candidate.year === point.year);
            return `${xFor(index)},${yFor(point.value)}`;
          }).join(' ')} fill="none" stroke="#087A91" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {points.map((point, index) => (
          <circle key={point.year} cx={xFor(index)} cy={yFor(point.value)} r={points.length > 15 ? 2.5 : 4} fill="#084868">
            <title>{point.year}: {point.value.toFixed(2)} {unit}</title>
          </circle>
        ))}
        <text x={left} y={height - 9} fontSize="10" fill="#64748B">{first.year}</text>
        <text x={width - right} y={height - 9} textAnchor="end" fontSize="10" fill="#64748B">{last.year}</text>
      </svg>
      <p className="mt-1 text-[10px] leading-relaxed text-slate-500">Source observations are plotted at their reported years. Lines break wherever the source has a missing year; no interpolation is performed.</p>
    </div>
  );
}

export function EconomicOutlook() {
  const [data, setData] = useState<OutlookPayload | null>(null);
  const [horizon, setHorizon] = useState(3);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch(`/api/economy/outlook?horizon=${horizon}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Historical World Bank data is temporarily unavailable.');
        return response.json() as Promise<OutlookPayload>;
      })
      .then((payload) => { if (active) setData(payload); })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Economic outlook unavailable.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [horizon]);

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-[#BB9445] mb-1">Evidence-led analysis · Scenario modelling</p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">KAKU Economic Outlook</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">What might happen next? Explore baseline, downside and upside scenarios built from Ethiopia’s historical economic data. These are not official forecasts.</p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="kaku-outlook-horizon" className="text-xs text-slate-600">Scenario horizon</label>
          <select id="kaku-outlook-horizon" value={horizon} onChange={(event) => { setHorizon(Number(event.target.value)); setLoading(true); setError(''); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
            {[1, 2, 3, 4, 5].map((years) => <option key={years} value={years}>{years} {years === 1 ? 'year' : 'years'}</option>)}
          </select>
        </div>
        {data && <span className="text-xs text-slate-500">Retrieved {new Date(data.generatedAt).toLocaleString()}</span>}
      </div>

      {loading && <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading historical economic observations…</div>}
      {!loading && error && <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">{error} KAKU will not invent a forecast when source data is unavailable.</div>}
      {data && (
        <>
          <div className="rounded-xl border border-[#BB9445]/40 bg-[#FBF8F0] p-4 text-sm text-slate-700">
            <strong className="text-slate-900">KAKU statistical scenario analysis · {data.horizonYears}-year horizon</strong>
            <p className="mt-1">Based on historical World Bank observations. Not an official forecast, probability interval or investment recommendation.</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.indicators.map((item) => (
              <article key={item.code} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{item.label}</h3>
                    <p className="mt-1 text-xs text-slate-500">{item.unit}</p>
                  </div>
                  <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-[#084868] underline underline-offset-2">World Bank source</a>
                </div>
                {item.latestActual ? (
                  <>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">Latest available observation · {item.latestActual.year}</p>
                      <p className="mt-1 text-2xl font-semibold font-mono text-slate-900">{item.latestActual.value.toLocaleString(undefined,{maximumFractionDigits:2})} <span className="text-xs font-normal">{item.unit}</span></p>
                    </div>
                    {item.scenarios.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead><tr className="border-b border-slate-100 text-left text-slate-500"><th className="py-2">Year</th><th className="py-2 text-right">Downside</th><th className="py-2 text-right">Baseline</th><th className="py-2 text-right">Upside</th></tr></thead>
                          <tbody>{item.scenarios.map((scenario) => <tr key={scenario.year} className="border-b border-slate-50"><td className="py-2 font-mono">{scenario.year}</td><td className="py-2 text-right font-mono">{scenario.downside.toFixed(2)}</td><td className="py-2 text-right font-mono font-semibold text-[#084868]">{scenario.baseline.toFixed(2)}</td><td className="py-2 text-right font-mono">{scenario.upside.toFixed(2)}</td></tr>)}</tbody>
                        </table>
                      </div>
                    ) : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Insufficient annual observations for a scenario range. No projection is shown.</p>}
                    {item.history.length > 0 && <HistoricalSeriesChart points={item.history} label={item.label} unit={item.unit} />}
                    <p className="text-[11px] text-slate-500">{item.method}</p>
                  </>
                ) : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{item.caveats.join(' ')}</p>}
                <p className="border-t border-slate-100 pt-3 text-[11px] text-slate-400">Source: {item.sourceName} · Historical data may be revised.</p>
              </article>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-semibold text-slate-900">Methodology and limitations</h3>
            <ol className="list-decimal pl-5 space-y-1 text-sm leading-relaxed text-slate-600">{data.methodology.map((note) => <li key={note}>{note}</li>)}</ol>
            <ul className="list-disc pl-5 space-y-1 text-sm leading-relaxed text-slate-600">{data.limitations.map((note) => <li key={note}>{note}</li>)}</ul>
          </div>
        </>
      )}
    </section>
  );
}


type PrimaryEconomicPayload = {
  generatedAt: string;
  nbe: {
    sourceName: string;
    sourceUrl: string;
    methodologyNote: string;
    latest: null | { date: string; rates: Array<{ currencyCode: string; weightedAverage: number; buying: number | null; selling: number | null }> };
    usdHistory: Array<{ date: string; etbPerUsd: number }>;
    status: 'available' | 'unavailable';
    note: string;
  };
  ess: {
    sourceName: string;
    sourceUrl: string;
    status: string;
    releases: Array<{ title: string; url: string; reportingPeriod: string | null; publicationDate: string | null; metrics: { headlineInflationYoy: number | null; inflationMom: number | null; foodInflationYoy: number | null; nonFoodInflationYoy: number | null; twelveMonthAverageInflation: number | null } | null; extractionNote: string }>;
    monthlyObservations: Array<{ reportingPeriod: string; publicationDate: string | null; headlineInflationYoy: number | null; inflationMom: number | null; foodInflationYoy: number | null; nonFoodInflationYoy: number | null; twelveMonthAverageInflation: number | null; sourceUrl: string; extractionNote: string }>;
    note: string;
  };
  otherOfficialSources: Array<{ name: string; url: string; coverage: string; integrationStatus: string }>;
};

export function EthiopiaPrimaryEconomicDataPanel() {
  const [data, setData] = useState<PrimaryEconomicPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch('/api/economy/primary-data')
      .then(async (response) => {
        if (!response.ok) throw new Error('Official Ethiopian data sources could not be reached.');
        return response.json() as Promise<PrimaryEconomicPayload>;
      })
      .then((payload) => { if (active) setData(payload); })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Primary data unavailable.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const fxHistory = data?.nbe.usdHistory ?? [];
  const fxFirst = fxHistory[0];
  const fxLatest = fxHistory[fxHistory.length - 1];
  const fxChangePct = fxFirst && fxLatest && fxFirst.etbPerUsd !== 0
    ? ((fxLatest.etbPerUsd / fxFirst.etbPerUsd) - 1) * 100
    : null;

  return (
    <section className="space-y-5">
      <div className="border-b border-slate-200 pb-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#BB9445]">National primary sources</p>
        <h2 className="mt-1 text-xl sm:text-2xl font-semibold text-slate-900">Ethiopia Official Economic Data</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">National Bank of Ethiopia reference rates and Ethiopian Statistics Service CPI publication records, with source and reporting-date transparency.</p>
      </div>
      {loading && <p className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500">Checking official Ethiopian data sources…</p>}
      {error && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error} KAKU will not replace missing official observations with estimates.</p>}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <article className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex justify-between gap-2">
              <div>
                <h3 className="font-semibold text-slate-900">Exchange rates · NBE</h3>
                <p className="text-xs text-slate-500">Indicative daily weighted averages</p>
              </div>
              <span className={data.nbe.status === 'available' ? 'text-xs text-emerald-700' : 'text-xs text-amber-700'}>{data.nbe.status === 'available' ? 'Source responding' : 'Unavailable'}</span>
            </div>
            {data.nbe.latest ? (
              <>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-slate-500">USD reference rate · {data.nbe.latest.date}</p>
                  <p className="mt-1 text-2xl font-semibold font-mono text-slate-900">{data.nbe.latest.rates.find((rate) => rate.currencyCode === 'USD')?.weightedAverage.toLocaleString(undefined,{maximumFractionDigits:4}) ?? 'Not reported'} <span className="text-xs font-normal">ETB / USD</span></p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="border-b text-slate-500"><th className="py-2 text-left">Currency</th><th className="py-2 text-right">Weighted average</th><th className="py-2 text-right">Buying</th><th className="py-2 text-right">Selling</th></tr></thead>
                    <tbody>{data.nbe.latest.rates.map((rate) => <tr key={rate.currencyCode} className="border-b border-slate-50"><td className="py-2 font-medium">{rate.currencyCode}</td><td className="py-2 text-right font-mono">{rate.weightedAverage.toFixed(4)}</td><td className="py-2 text-right font-mono">{rate.buying?.toFixed(4) ?? '—'}</td><td className="py-2 text-right font-mono">{rate.selling?.toFixed(4) ?? '—'}</td></tr>)}</tbody>
                  </table>
                </div>
                {data.nbe.usdHistory.length > 1 && <div className="flex flex-wrap gap-1.5">{data.nbe.usdHistory.map((point) => <span key={point.date} className="rounded bg-slate-50 px-2 py-1 text-[10px] font-mono text-slate-600">{point.date}: {point.etbPerUsd.toFixed(3)}</span>)}</div>}
                {fxFirst && fxLatest && fxChangePct !== null && <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-slate-500">Observed change across retrieved dates · {fxFirst.date} to {fxLatest.date}</p>
                  <p className="mt-1 text-lg font-semibold font-mono text-slate-800">{fxChangePct > 0 ? '+' : ''}{fxChangePct.toFixed(2)}%</p>
                  <p className="text-[11px] text-slate-500">Change in the NBE ETB-per-USD reference rate over this sample, not an estimate of the parallel-market premium or a causal measure of inflation.</p>
                </div>}
              </>
            ) : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{data.nbe.note}</p>}
            <p className="text-xs leading-relaxed text-slate-500">{data.nbe.methodologyNote}</p>
            <a href={data.nbe.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-[#084868] underline underline-offset-2">NBE source and methodology</a>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div>
              <h3 className="font-semibold text-slate-900">Consumer prices · ESS</h3>
              <p className="text-xs text-slate-500">Official CPI release register</p>
            </div>
            {data.ess.releases.length ? (
              <div className="space-y-3">
                {data.ess.releases.map((release) => (
                  <div key={release.url} className="border-b border-slate-100 pb-3 last:border-0">
                    <a href={release.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#084868] hover:underline">{release.title}</a>
                    <p className="mt-1 text-xs text-slate-500">Reporting period: {release.reportingPeriod ?? 'Not identified'} · Publication date: {release.publicationDate ?? 'Not identified'}</p>
                    {release.metrics && <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      {[
                        ['Headline inflation (YoY)', release.metrics.headlineInflationYoy],
                        ['Monthly inflation', release.metrics.inflationMom],
                        ['Food inflation (YoY)', release.metrics.foodInflationYoy],
                        ['Non-food inflation (YoY)', release.metrics.nonFoodInflationYoy],
                        ['12-month average', release.metrics.twelveMonthAverageInflation],
                      ].filter(([, value]) => value !== null).map(([label, value]) => <div key={String(label)} className="rounded bg-slate-50 p-2"><span className="block text-slate-500">{label}</span><strong className="font-mono text-slate-800">{Number(value).toFixed(2)}%</strong></div>)}
                    </div>}
                    <p className="mt-2 text-[11px] text-slate-400">{release.extractionNote}</p>
                  </div>
                ))}
              </div>
            ) : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">No CPI release records could be retrieved. No inflation value is inferred.</p>}
            <p className="text-xs leading-relaxed text-slate-500">{data.ess.note}</p>
            <a href={data.ess.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-[#084868] underline underline-offset-2">ESS official CPI publications</a>
          </article>

          <article className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold text-slate-900">Additional official macroeconomic sources</h3>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.otherOfficialSources.map((source) => (
                <div key={source.name} className="rounded-lg bg-slate-50 p-3">
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#084868] underline underline-offset-2">{source.name}</a>
                  <p className="mt-1 text-xs text-slate-600">{source.coverage}</p>
                  <p className="mt-2 text-xs text-slate-500">{source.integrationStatus}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-slate-400">Checked {new Date(data.generatedAt).toLocaleString()}. Publication catalogues are not equivalent to parsed and validated statistical tables.</p>
          </article>
        </div>
      )}
    </section>
  );
}
