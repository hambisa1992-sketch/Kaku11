import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { EconomicIndicatorItem, NationalProjectItem } from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';
import { EvidenceEmptyState } from './EvidenceEmptyState';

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
          <h3 className="font-semibold">No economic indicators currently meet the publication evidence requirements</h3>
          <p className="mt-1 leading-6">Source records may exist but are withheld when the publisher's release date, geographic scope or verification status is missing or incomplete. The reporting period is not a substitute for the source publication date. KAKU will show figures only after the evidence is complete; missing data does not mean zero or that the indicator does not exist.</p>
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
                  {ind.dataOrigin === 'live_api' ? 'Live API retrieval' : 'Source collection status not confirmed'}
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

export function NationalProjectsTracker({ projects }: { projects: NationalProjectItem[] }) {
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
            Distinguishes source-documented announcements, procurement, construction and operational delivery. Only evidence-reviewed project records are displayed; missing project information is not inferred.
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

      {filtered.length === 0 ? (
        <EvidenceEmptyState
          title={projects.length === 0 ? 'No source-reviewed project records are available yet' : 'No projects match these filters'}
          description={projects.length === 0
            ? 'Projects appear after an attributable source documents the project, its status and geographic scope. Planned, announced and completed states are kept distinct.'
            : 'Try another sector or lifecycle state. Projects excluded by evidence and review rules are not included.'}
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filtered.map((project) => (
          <article
            key={project.id}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <VerificationLabel status={project.verificationStatus} />
                <span className="font-mono tabular-nums text-slate-500">
                  {project.status} · Verified {project.lastVerifiedAt}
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
                      : 'Origin not classified'}
                  </span>
                </p>
              </div>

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
      )}
    </section>
  );
}
