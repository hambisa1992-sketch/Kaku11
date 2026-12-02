import { useMemo, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Clock, ExternalLink, Lock, PowerOff, Shield } from 'lucide-react';
import { CommercialTierItem, SourceHealthSummary, SourceRegistryItem } from '../types/kaku';
import { EvidenceEmptyState } from './EvidenceEmptyState';

const HEALTH_META: Record<
  string,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  active_collecting: {
    label: 'Active & Collecting',
    colorClass: 'text-[#084868]',
    Icon: CheckCircle2,
  },
  temporarily_failing: {
    label: 'Temporarily Failing',
    colorClass: 'text-amber-800',
    Icon: AlertCircle,
  },
  awaiting_credentials: {
    label: 'Awaiting Credentials / Bot Gate',
    colorClass: 'text-red-700',
    Icon: Lock,
  },
  registered_unintegrated: {
    label: 'Registered / Unintegrated',
    colorClass: 'text-slate-600',
    Icon: Clock,
  },
  disabled: {
    label: 'Disabled',
    colorClass: 'text-slate-400',
    Icon: PowerOff,
  },
};

function formatCollectionCadence(minutes: number): string {
  if (minutes < 60) return `Every ${minutes} minutes`;
  if (minutes % 1440 === 0) return `Every ${minutes / 1440} day${minutes === 1440 ? '' : 's'}`;
  if (minutes % 60 === 0) return `Every ${minutes / 60} hour${minutes === 60 ? '' : 's'}`;
  return `Every ${minutes} minutes`;
}

function getSourceScheduleState(source: SourceRegistryItem): {
  label: string;
  detail: string;
  className: string;
} {
  if (!source.isActive || source.healthStatus === 'disabled') {
    return { label: 'Paused', detail: 'Collection disabled', className: 'text-slate-500' };
  }
  if (source.healthStatus === 'awaiting_credentials') {
    return { label: 'Access required', detail: 'Automated access is not available', className: 'text-red-700' };
  }
  if (source.healthStatus === 'registered_unintegrated') {
    return { label: 'Not integrated', detail: 'No successful collection recorded', className: 'text-slate-500' };
  }

  const now = Date.now();
  const nextRun = source.nextRunAt ? Date.parse(source.nextRunAt) : Number.NaN;
  const lastSuccess = source.lastSuccessfulCollection
    ? Date.parse(source.lastSuccessfulCollection)
    : Number.NaN;
  const staleAfterMs = Math.max(source.collectionFrequencyMinutes * 2, source.collectionFrequencyMinutes + 15) * 60_000;

  if (!Number.isNaN(lastSuccess) && now - lastSuccess > staleAfterMs) {
    return { label: 'Stale', detail: 'Last success is older than two collection intervals', className: 'text-amber-800' };
  }
  if (!Number.isNaN(nextRun) && nextRun <= now) {
    return { label: 'Due', detail: 'Waiting for the next scheduler cycle', className: 'text-amber-800' };
  }
  if (Number.isNaN(lastSuccess)) {
    return { label: 'No successful run', detail: 'No completed collection recorded yet', className: 'text-slate-500' };
  }
  return { label: 'Within schedule', detail: 'Last successful run is within the expected interval', className: 'text-emerald-700' };
}

export function SourceRegistryView({
  sources,
  healthSummary,
}: {
  sources: SourceRegistryItem[];
  healthSummary?: SourceHealthSummary;
}) {
  const [healthFilter, setHealthFilter] = useState<string>('all');

  const computedSummary = useMemo(() => {
    if (healthSummary) return healthSummary;
    return {
      active_collecting: sources.filter((s) => s.isActive && s.healthStatus === 'active_collecting').length,
      temporarily_failing: sources.filter((s) => s.isActive && s.healthStatus === 'temporarily_failing').length,
      registered_unintegrated: sources.filter((s) => s.isActive && s.healthStatus === 'registered_unintegrated').length,
      awaiting_credentials: sources.filter((s) => s.isActive && s.healthStatus === 'awaiting_credentials').length,
      disabled: sources.filter((s) => !s.isActive || s.healthStatus === 'disabled').length,
      total: sources.length,
    };
  }, [sources, healthSummary]);

  const filteredSources = useMemo(() => {
    if (healthFilter === 'all') return sources;
    if (healthFilter === 'disabled') {
      return sources.filter((s) => !s.isActive || s.healthStatus === 'disabled');
    }
    return sources.filter((s) => s.isActive && s.healthStatus === healthFilter);
  }, [sources, healthFilter]);

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1] mb-1">
          Multi-Source Verification & Live Collection Telemetry
        </p>
        <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">
          KAKU Source Health Dashboard & Registry
        </h2>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          Sources registered by authorized editors are tracked for publisher metadata, access conditions and collection health. KAKU stores source URLs and permitted excerpts rather than republishing copyrighted full articles.
        </p>
      </div>

      {/* 5-Category Source Health Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {(
          [
            {
              key: 'active_collecting',
              label: 'Active & Collecting',
              count: computedSummary.active_collecting,
              accent: 'text-[#084868]',
            },
            {
              key: 'temporarily_failing',
              label: 'Temporarily Failing',
              count: computedSummary.temporarily_failing,
              accent: 'text-amber-800',
            },
            {
              key: 'awaiting_credentials',
              label: 'Awaiting Credentials',
              count: computedSummary.awaiting_credentials,
              accent: 'text-red-700',
            },
            {
              key: 'registered_unintegrated',
              label: 'Registered Only',
              count: computedSummary.registered_unintegrated,
              accent: 'text-slate-700',
            },
            {
              key: 'disabled',
              label: 'Disabled',
              count: computedSummary.disabled,
              accent: 'text-slate-500',
            },
          ] as const
        ).map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => setHealthFilter(healthFilter === card.key ? 'all' : card.key)}
            className={`text-left bg-white border rounded-xl p-4 transition-colors cursor-pointer ${
              healthFilter === card.key
                ? 'border-[#084868] ring-1 ring-[#084868]'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <span className="text-xs text-slate-500 block">{card.label}</span>
            <span
              className={`text-2xl font-semibold font-mono tabular-nums mt-1 block ${card.accent}`}
            >
              {card.count}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {[
            { id: 'all', label: `All Sources (${computedSummary.total})` },
            { id: 'active_collecting', label: 'Active' },
            { id: 'temporarily_failing', label: 'Failing' },
            { id: 'awaiting_credentials', label: 'Bot-Gated / Auth' },
            { id: 'registered_unintegrated', label: 'Unintegrated' },
            { id: 'disabled', label: 'Disabled' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setHealthFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                healthFilter === tab.id
                  ? 'bg-white text-[#084868] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Activity className="w-3.5 h-3.5 text-[#2592B1]" />
          <span>Showing {filteredSources.length} registered source entries</span>
        </span>
      </div>

      {filteredSources.length === 0 ? (
        <EvidenceEmptyState
          title={sources.length === 0 ? 'No source feeds have been registered yet' : 'No sources match this health filter'}
          description={sources.length === 0
            ? 'Editors must register and authorize source feeds before collection begins. KAKU does not invent publisher entries or collection history.'
            : 'Choose another health filter to inspect the registered source feeds.'}
        />
      ) : (
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 text-xs">
            <tr>
              <th className="py-3.5 px-4 font-semibold">Publisher & Domain</th>
              <th className="py-3.5 px-4 font-semibold">Health State</th>
              <th className="py-3.5 px-4 font-semibold">Category & Method</th>
              <th className="py-3.5 px-4 font-semibold text-right">Records</th>
              <th className="py-3.5 px-4 font-semibold text-right">Reliability</th>
              <th className="py-3.5 px-4 font-semibold">Collection Schedule</th>
              <th className="py-3.5 px-4 font-semibold">Last Success / Failure</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredSources.map((src) => {
              const effectiveStatus = !src.isActive ? 'disabled' : src.healthStatus;
              const meta = HEALTH_META[effectiveStatus] || HEALTH_META.registered_unintegrated;
              const StatusIcon = meta.Icon;

              return (
                <tr key={src.id} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">{src.name}</div>
                    <a
                      href={src.feedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono text-[#084868] hover:text-[#2592B1]"
                    >
                      <span>{src.domain}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {src.lastError && (
                      <p className="text-[11px] text-amber-800 mt-1 max-w-xs break-words">
                        Last error: {src.lastError}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${meta.colorClass}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                    {src.consecutiveFailures > 0 && (
                      <div className="text-[11px] font-mono tabular-nums text-amber-700 mt-0.5">
                        {src.consecutiveFailures} consecutive fail{src.consecutiveFailures > 1 ? 's' : ''}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      Every {src.collectionFrequencyMinutes}m
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                    <div className="capitalize font-medium text-slate-800">
                      {src.category.replace('_', ' ')} · {src.country}
                    </div>
                    <div className="text-slate-600 mt-0.5">{src.integrationMethod}</div>
                    <div className="text-slate-500 mt-0.5">{src.accessNotes}</div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-800">
                    {src.totalRecordsCollected}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#084868]">
                    {src.reliabilityScore}/100
                  </td>
                  <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                    {(() => {
                      const schedule = getSourceScheduleState(src);
                      return (
                        <>
                          <div className="font-semibold text-slate-700">{formatCollectionCadence(src.collectionFrequencyMinutes)}</div>
                          <div className={`font-semibold mt-0.5 ${schedule.className}`}>{schedule.label}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {src.nextRunAt
                              ? `Next due: ${new Date(src.nextRunAt).toLocaleString()}`
                              : 'Next due: scheduler check'}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{schedule.detail}</div>
                        </>
                      );
                    })()}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    <div>
                      OK:{' '}
                      {src.lastSuccessfulCollection
                        ? new Date(src.lastSuccessfulCollection).toISOString().slice(0, 16).replace('T', ' ')
                        : 'Never'}
                    </div>
                    {src.lastFailureAt && (
                      <div className="text-amber-700 mt-0.5">
                        Fail: {new Date(src.lastFailureAt).toISOString().slice(0, 16).replace('T', ' ')}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </section>
  );
}

export function AboutAndCommercialView({ tiers }: { tiers: CommercialTierItem[] }) {
  return (
    <div className="space-y-14">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-slate-200 pb-12">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1]">
            Independence & Methodology
          </p>
          <h2 className="text-3xl font-semibold text-slate-900 font-editorial">
            About KAKU Ethiopia
          </h2>
          <p className="text-base text-slate-700 leading-relaxed">
            KAKU Ethiopia is an independent, privately developed AI intelligence and research
            platform built under KAKU. Its mission is to make verified knowledge about Ethiopia’s
            economy, institutions, trade, heritage, and national development understandable and
            accessible worldwide.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            KAKU operates on strict evidence hygiene: claims are separated by verification status
            (Verified, Corroborated, Published, Pending, Disputed, Outdated, or Unverified),
            official announcements are never conflated with project completion, and original source
            links remain visible to every reader.
          </p>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#084868]">
            <Shield className="w-4 h-4" />
            <span>Institutional Independence Charter</span>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
            <li>• KAKU Ethiopia is NOT a government website or official state portal.</li>
            <li>• KAKU is NOT a replacement for MESOB or official public payment portals.</li>
            <li>• All public service explanations link directly to official institutional sources.</li>
            <li>• Commercial memberships never alter factual answers or verification grades.</li>
          </ul>
        </div>
      </section>

      <section className="space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <p className="text-xs font-medium tracking-widest uppercase text-[#BB9445] mb-1">
            Commercial Platform Architecture
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            KAKU Intelligence Products & Tiers
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Essential public Ethiopian discovery and AI assistance remain openly accessible under
            KAKU Public while modular enterprise and research tiers scale sustainably.
          </p>
        </div>

        {tiers.length === 0 ? (
          <EvidenceEmptyState
            title="Commercial access tiers have not been configured"
            description="KAKU will display tier names, limits and features only when an authorized commercial configuration is available. No prices or service limits are invented here."
          />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tiers.map((tier) => (
            <div
              key={tier.code}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#084868] font-semibold">{tier.code}</span>
                  <span className="text-slate-500">{tier.status}</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 font-editorial">{tier.name}</h3>
                <p className="text-xs text-slate-500">{tier.audience}</p>
                <p className="text-xs font-mono tabular-nums font-medium text-[#2592B1] pt-1">
                  {tier.monthlyLimit}
                </p>
                <ul className="space-y-1.5 pt-2 text-xs text-slate-700">
                  {tier.features.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
        )}
      </section>
    </div>
  );
}
