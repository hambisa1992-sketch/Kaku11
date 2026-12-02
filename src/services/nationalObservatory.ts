import { and, desc, eq, ne } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { nationalProjectHistory, nationalProjects } from '../db/schema.ts';
import { assertFactualProvenance, hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export async function getDevelopmentObservatory(filters?: {
  status?: string;
  sector?: string;
  region?: string;
}) {
  const allRows = await db.select().from(nationalProjects).where(and(
    eq(nationalProjects.verificationStatus, 'VERIFIED'),
    ne(nationalProjects.dataOrigin, 'seed_reference'),
  )).orderBy(desc(nationalProjects.lastVerifiedAt));

  const eligibleRows = allRows.filter((project) => hasPublicFactualProvenance({
    sourceUrl: project.supportingSources?.[0]?.url,
    sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
    sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
    geographicScope: project.geographicScope,
    verificationStatus: project.verificationStatus,
    dataOrigin: project.dataOrigin,
  }));
  const filtered = eligibleRows.filter((row) => {
    const statusMatches = !filters?.status || filters.status === 'all' || row.status === filters.status;
    const sectorMatches = !filters?.sector || filters.sector === 'all' || row.sector === filters.sector;
    const regionMatches = !filters?.region || filters.region === 'all' ||
      row.region.toLowerCase().includes(filters.region.toLowerCase());
    return statusMatches && sectorMatches && regionMatches;
  });

  const historyRows = await db.select().from(nationalProjectHistory)
    .orderBy(desc(nationalProjectHistory.recordedAt));
  const historyByProject = new Map<number, typeof historyRows>();
  for (const history of historyRows) {
    const entries = historyByProject.get(history.projectId) || [];
    entries.push(history);
    historyByProject.set(history.projectId, entries);
  }

  return {
    projects: filtered.map((project) => ({
      ...project,
      historyCount: (historyByProject.get(project.id) || []).length,
      recentHistory: (historyByProject.get(project.id) || []).slice(0, 3),
    })),
    lifecycleSummary: {
      total: eligibleRows.length,
      announcedOrPlanned: eligibleRows.filter((project) =>
        ['Announced', 'Planned', 'Proposed', 'Procurement', 'Under review', 'Approved', 'Financing secured'].includes(project.status)
      ).length,
      underConstruction: eligibleRows.filter((project) =>
        ['Under construction', 'Construction started'].includes(project.status)
      ).length,
      operationalOrCompleted: eligibleRows.filter((project) =>
        ['Operational', 'Completed'].includes(project.status)
      ).length,
      delayedOrSuspended: eligibleRows.filter((project) =>
        ['Delayed', 'Suspended', 'Cancelled'].includes(project.status)
      ).length,
      disputed: eligibleRows.filter((project) => project.verificationStatus === 'DISPUTED').length,
    },
    announcementVsCompletionNotice: 'Project announcements, plans, construction progress and operational completion are distinct lifecycle states. Only evidence-reviewed records are displayed.',
    coverageNotice: eligibleRows.length === 0
      ? 'No evidence-reviewed national project records are currently available.'
      : 'Project status is limited to evidence-reviewed records. Announcements and forecasts are not treated as completed outcomes.',
  };
}

export async function getProjectObservatoryHistory(projectId: number) {
  const [project] = await db.select().from(nationalProjects).where(and(
    eq(nationalProjects.id, projectId),
    eq(nationalProjects.verificationStatus, 'VERIFIED'),
    ne(nationalProjects.dataOrigin, 'seed_reference'),
  )).limit(1);
  if (!project || !hasPublicFactualProvenance({
    sourceUrl: project.supportingSources?.[0]?.url,
    sourceName: project.sourcePublisher || project.supportingSources?.[0]?.name,
    sourcePublishedAt: project.sourcePublishedAt || project.supportingSources?.[0]?.publishedDate,
    geographicScope: project.geographicScope,
    verificationStatus: project.verificationStatus,
    dataOrigin: project.dataOrigin,
  })) return null;

  const history = await db.select().from(nationalProjectHistory)
    .where(eq(nationalProjectHistory.projectId, projectId))
    .orderBy(desc(nationalProjectHistory.recordedAt), desc(nationalProjectHistory.id));

  return { project, history };
}

export async function updateObservatoryProjectWithHistory(
  projectId: number,
  input: {
    status: string;
    verificationStatus: string;
    completionSummary?: string;
    disputeNotes?: string | null;
    targets?: string | null;
    reportedOutcomes?: string | null;
    verifiedResults?: string | null;
    policyAlignment?: string | null;
    changeReason?: string;
    sourceUrl: string;
    sourcePublisher: string;
    sourcePublishedAt: string;
    geographicScope: string;
  },
  actorEmail: string
) {
  assertFactualProvenance({
    sourceUrl: input.sourceUrl,
    sourcePublisher: input.sourcePublisher,
    publishedAt: input.sourcePublishedAt,
    geographicScope: input.geographicScope,
  });

  const [existing] = await db.select().from(nationalProjects)
    .where(eq(nationalProjects.id, projectId)).limit(1);
  if (!existing) return null;

  const supportingSources = [
    ...(existing.supportingSources || []),
    { name: input.sourcePublisher, url: input.sourceUrl, publishedDate: input.sourcePublishedAt },
  ];

  const [updated] = await db.update(nationalProjects).set({
    status: input.status,
    verificationStatus: input.verificationStatus,
    completionSummary: input.completionSummary ?? existing.completionSummary,
    disputeNotes: input.disputeNotes !== undefined ? input.disputeNotes : existing.disputeNotes,
    targets: input.targets !== undefined ? input.targets : existing.targets,
    reportedOutcomes: input.reportedOutcomes !== undefined ? input.reportedOutcomes : existing.reportedOutcomes,
    verifiedResults: input.verifiedResults !== undefined ? input.verifiedResults : existing.verifiedResults,
    policyAlignment: input.policyAlignment !== undefined ? input.policyAlignment : existing.policyAlignment,
    supportingSources,
    sourcePublisher: input.sourcePublisher,
    sourcePublishedAt: input.sourcePublishedAt,
    geographicScope: input.geographicScope,
    changeSummary: input.changeReason || `Status updated from ${existing.status} to ${input.status}.`,
    lastVerifiedAt: new Date().toISOString().slice(0, 10),
    updatedAt: new Date(),
  }).where(eq(nationalProjects.id, projectId)).returning();

  const [historyEntry] = await db.insert(nationalProjectHistory).values({
    projectId,
    previousStatus: existing.status,
    newStatus: input.status,
    verificationStatus: input.verificationStatus,
    completionSummary: updated.completionSummary,
    reportedOutcomes: updated.reportedOutcomes,
    verifiedResults: updated.verifiedResults,
    changeReason: input.changeReason || `Evidence-backed project update (${existing.status} → ${input.status}).`,
    changedBy: actorEmail,
    sourceUrl: input.sourceUrl,
    sourcePublisher: input.sourcePublisher,
    sourcePublishedAt: input.sourcePublishedAt,
    geographicScope: input.geographicScope,
    previousState: existing as unknown as Record<string, unknown>,
    newState: updated as unknown as Record<string, unknown>,
  }).returning();

  return { project: updated, historyEntry };
}
