import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { nationalProjectHistory, nationalProjects } from '../db/schema.ts';

let observatorySeeded = false;

const OBSERVATORY_ENRICHMENTS: Array<{
  slug: string;
  targets: string;
  reportedOutcomes: string;
  verifiedResults: string;
  policyAlignment: string;
  changeSummary: string;
}> = [
  {
    slug: 'grand-ethiopian-renaissance-dam-gerd',
    targets: '5,150 MW installed hydroelectric capacity (~15,700 GWh/year projected generation).',
    reportedOutcomes: 'Ethiopian Electric Power reports multiple generating turbines synchronized to the national grid since 2022–2024.',
    verifiedResults: 'Confirmed electricity generation feeding national grid; full civil/electromechanical completion and downstream basin agreements remain ongoing.',
    policyAlignment: 'Homegrown Economic Reform & National Electrification Program (NEP 2.0)',
    changeSummary: 'Tracked from 2011 foundation to multi-turbine generation while upper units remain under commissioning.',
  },
  {
    slug: 'addis-ababa-djibouti-standard-gauge-railway',
    targets: '752 km electrified standard-gauge freight & passenger rail reducing Djibouti port transit to under 14 hours.',
    reportedOutcomes: 'Ethio-Djibouti Railway (EDR) reports active container freight and passenger trains plus 2024 transition to local joint management.',
    verifiedResults: 'Operational corridor since 2018; freight share remains constrained by feeder road, power reliability, and dry-port spur gaps.',
    policyAlignment: 'National Transport & Logistics Strategy (Djibouti Corridor)',
    changeSummary: 'Operational since Jan 2018; management transitioned from Chinese contractor O&M to joint Ethiopian-Djiboutian operations in 2024.',
  },
  {
    slug: 'hawassa-industrial-park',
    targets: 'Zero-liquid-discharge export apparel & textile manufacturing hub targeting 60,000+ direct factory jobs.',
    reportedOutcomes: 'IPDC reports transition toward Special Economic Zone (SEZ) framework to broaden tenant eligibility.',
    verifiedResults: 'Operational physical sheds and effluent plant; tenant utilization fluctuated significantly after 2022 US AGOA suspension.',
    policyAlignment: 'Industrial Parks Development Proclamation & Special Economic Zone Proclamation',
    changeSummary: 'Inaugurated 2016; undergoing SEZ regulatory repositioning to diversify beyond US AGOA apparel.',
  },
  {
    slug: 'koysha-hydroelectric-power-project',
    targets: '1,800–2,160 MW hydroelectric capacity on the Omo River downstream of Gibe III.',
    reportedOutcomes: 'EEP reports active main roller-compacted concrete dam works and civil progress.',
    verifiedResults: 'Under construction; not yet generating power to the national grid.',
    policyAlignment: 'Ethiopian Energy Expansion Master Plan',
    changeSummary: 'EPC contract signed 2016; main dam construction ongoing without operational commissioning yet.',
  },
  {
    slug: 'bishoftu-greenfield-mega-airport-project',
    targets: 'Multi-runway greenfield international aviation hub planned for 60M–110M annual passenger capacity.',
    reportedOutcomes: 'Ethiopian Airlines Group signed engineering design advisory agreement (Aug 2024) and initiated AfDB/lender talks.',
    verifiedResults: 'In design and financing structuring (Procurement/Planning); construction has not started and site delivery is unverified.',
    policyAlignment: 'Ethiopian Aviation Vision 2035',
    changeSummary: 'Announced Aug 2024; explicitly separated from completed projects because construction has not begun.',
  },
  {
    slug: 'modjo-hawassa-expressway-corridor',
    targets: '202 km 4-lane access-controlled expressway linking Modjo through Ziway to Hawassa.',
    reportedOutcomes: 'ERA reports northern Modjo–Meki–Ziway (Batu) lots open to commercial traffic.',
    verifiedResults: 'Partially operational on Modjo–Batu segments; southern Arsi Negele–Hawassa lots remain under construction.',
    policyAlignment: 'Rift Valley Transport Spine & Kenya-Ethiopia Mombasa-Addis Corridor',
    changeSummary: 'Modjo–Batu segments completed; southern finishing lots remain under construction.',
  },
];

const ADDITIONAL_OBSERVATORY_PROJECTS = [
  {
    slug: 'addis-adama-toll-expressway',
    name: 'Addis Ababa–Adama Expressway',
    description:
      '84.7 km 6-lane access-controlled toll expressway connecting southeastern Addis Ababa (Tulu Dimtu) to Adama, Ethiopia’s first modern tolled highway.',
    sector: 'transport',
    region: 'Addis Ababa / Oromia',
    locationName: 'Tulu Dimtu (Addis Ababa) – Adama, Oromia',
    latitude: 8.75,
    longitude: 39.01,
    responsibleOrg: 'Ethiopian Toll Roads Enterprise (ETRE)',
    announcedDate: '2009-09-01',
    estimatedInvestment: 'Approx. $612M (Exim Bank of China & GoE)',
    fundingInfo: '85% China Exim Bank concessional loan, 15% Government of Ethiopia.',
    status: 'Completed',
    completionSummary:
      'Fully completed in 2014 and continuously operated under Ethiopian Toll Roads Enterprise with documented daily traffic volume.',
    expectedBenefits:
      'Cut Addis–Adama travel time from ~2.5 hours to ~45 minutes along the main Djibouti freight gateway.',
    verificationStatus: 'VERIFIED',
    dataOrigin: 'editorial_curated',
    disputeNotes: null,
    targets: '84.7 km 6-lane tolled expressway linking Addis Ababa to Adama.',
    reportedOutcomes: 'ETRE reports millions of annual vehicle passages and toll revenue reinvestment.',
    verifiedResults: 'Completed and operational since September 2014.',
    policyAlignment: 'Road Sector Development Program (RSDP)',
    changeSummary: 'Completed 2014; serves as benchmark completed corridor project.',
    milestones: [
      { date: '2010-04-01', title: 'Construction commenced', status: 'Completed' },
      { date: '2014-09-14', title: 'Full expressway opened to traffic', status: 'Completed' },
    ],
    supportingSources: [
      { name: 'Ethiopian Roads Administration', url: 'https://www.era.gov.et/', publishedDate: '2024-06-01' },
    ],
    lastVerifiedAt: '2025-03-01',
  },
  {
    slug: 'awash-weldia-hara-gebeya-railway',
    name: 'Awash–Kombolcha–Hara Gebeya (Weldia) Railway',
    description:
      '392 km standard-gauge northern rail spur linking Awash on the Addis–Djibouti line toward Kombolcha and Weldia in Amhara Region.',
    sector: 'railway',
    region: 'Afar / Amhara',
    locationName: 'Awash – Kombolcha – Hara Gebeya Corridor',
    latitude: 11.08,
    longitude: 39.73,
    responsibleOrg: 'Ethiopian Railways Corporation (ERC)',
    announcedDate: '2014-10-01',
    estimatedInvestment: 'Approx. $1.7B reported initial financing package',
    fundingInfo: 'Syndicated European export credit facilities & Turkish Exim financing.',
    status: 'Delayed',
    completionSummary:
      'Substantial civil and track laying completed prior to 2020, but conflict damage, power/signaling rehabilitation needs, and financing restructurings delayed full commercial launch.',
    expectedBenefits:
      'Connects northeastern industrial and agricultural hubs (Kombolcha/Dessie) directly to the Djibouti rail backbone.',
    verificationStatus: 'CORROBORATED',
    dataOrigin: 'editorial_curated',
    disputeNotes:
      'Post-2020 infrastructure damage and rehabilitation cost assessments have delayed commercial commissioning.',
    targets: '392 km electrified single-track standard gauge rail corridor.',
    reportedOutcomes: 'ERC announced rehabilitation assessments following northern ceasefire.',
    verifiedResults: 'Civil infrastructure largely built, but commercial freight/passenger service remains suspended/delayed pending rehabilitation.',
    policyAlignment: 'National Railway Network Master Plan',
    changeSummary: 'Delayed/stalled commercial launch after conflict impact despite earlier physical track completion.',
    milestones: [
      { date: '2015-02-01', title: 'Construction launched by Yapi Merkezi', status: 'Completed' },
      { date: '2024-05-01', title: 'Rehabilitation & commissioning assessment ongoing', status: 'Delayed' },
    ],
    supportingSources: [
      { name: 'Ethiopian Monitor', url: 'https://ethiopianmonitor.com/', publishedDate: '2024-05-10' },
    ],
    lastVerifiedAt: '2025-02-25',
  },
  {
    slug: 'ethiopian-capital-market-esx-rollout',
    name: 'Ethiopian Securities Exchange (ESX) Institutional Launch',
    description:
      'Establishment of Ethiopia’s first regulated securities exchange and capital-market trading infrastructure under the Ethiopian Capital Market Authority (ECMA).',
    sector: 'finance',
    region: 'Addis Ababa / National',
    locationName: 'Addis Ababa Financial District',
    latitude: 9.0192,
    longitude: 38.7525,
    responsibleOrg: 'Ethiopian Capital Market Authority (ECMA) & ESX',
    announcedDate: '2021-06-01',
    estimatedInvestment: 'Initial paid-up capital raised from Ethiopian & international institutional shareholders',
    fundingInfo: 'Ethiopian Investment Holdings, FSD Africa, Nigerian Exchange Group, and local commercial banks.',
    status: 'Operational',
    completionSummary:
      'ECMA licensing framework established and ESX trading platform formally launched in January 2025; secondary equity listings remain in early onboarding.',
    expectedBenefits:
      'Creates domestic equity, treasury/corporate bond, and interbank money-market capital raising channels.',
    verificationStatus: 'CORROBORATED',
    dataOrigin: 'editorial_curated',
    disputeNotes: null,
    targets: 'Regulated capital market infrastructure with 50+ target issuers over medium term.',
    reportedOutcomes: 'ESX officially launched trading platform in Jan 2025; Ethio Telecom partial share sale initiated.',
    verifiedResults: 'Exchange platform inaugurated; liquid daily secondary-market trading volume still developing.',
    policyAlignment: 'Capital Market Proclamation No. 1248/2021',
    changeSummary: 'Progressed from 2021 Proclamation to 2025 institutional launch; active issuer onboarding.',
    milestones: [
      { date: '2021-07-23', title: 'Capital Market Proclamation No. 1248/2021 enacted', status: 'Completed' },
      { date: '2025-01-10', title: 'Ethiopian Securities Exchange formal launch', status: 'Operational' },
    ],
    supportingSources: [
      { name: 'National Bank of Ethiopia', url: 'https://nbe.gov.et/', publishedDate: '2025-01-12' },
    ],
    lastVerifiedAt: '2025-03-01',
  },
  {
    slug: 'tulu-moye-geothermal-power-project',
    name: 'Tulu Moye Geothermal Power Project (Phase 1)',
    description:
      'Independent power producer (IPP) geothermal steam development in the Main Ethiopian Rift near Arsi/Adama targeting clean baseload power.',
    sector: 'energy',
    region: 'Oromia',
    locationName: 'Tulu Moye, Arsi Zone, Oromia',
    latitude: 8.15,
    longitude: 39.13,
    responsibleOrg: 'Tulu Moye Geothermal Operations (TMGO) & EEP',
    announcedDate: '2017-12-01',
    estimatedInvestment: 'Approx. $260M Phase 1 (50 MW) estimate',
    fundingInfo: 'Private IPP consortium with DFC, AfDB, and European development finance backing.',
    status: 'Planned',
    completionSummary:
      'Exploratory drilling completed several wells, with commercial power plant construction awaiting revised tariff/PPA alignment and reservoir confirmation.',
    expectedBenefits:
      'Diversifies Ethiopia’s hydro-heavy power grid with weather-independent geothermal baseload electricity.',
    verificationStatus: 'PUBLISHED',
    dataOrigin: 'editorial_curated',
    disputeNotes: 'Commercial financial close timelines have shifted across multiple PPA renegotiation rounds.',
    targets: '50 MW Phase 1 expanding up to 150 MW across future phases.',
    reportedOutcomes: 'Test drilling conducted across Rift Valley well pads.',
    verifiedResults: 'Plant construction not yet underway; remains in exploratory/planned PPA stage.',
    policyAlignment: 'Ethiopia Renewable Energy IPP Framework',
    changeSummary: 'Exploratory drilling executed; full plant build remains in Planned / PPA structuring stage.',
    milestones: [
      { date: '2020-03-01', title: 'Initial exploratory geothermal drilling initiated', status: 'Completed' },
      { date: '2025-01-01', title: 'Phase 1 commercial plant financial close', status: 'Planned' },
    ],
    supportingSources: [
      { name: 'Addis Fortune', url: 'https://addisfortune.news/', publishedDate: '2024-09-15' },
    ],
    lastVerifiedAt: '2025-02-20',
  },
  {
    slug: 'mekelle-weldia-northern-industrial-grid-rehab',
    name: 'Northern Ethiopia Power & Industrial Rehabilitation Corridor',
    description:
      'Post-conflict reconstruction of high-voltage transmission substations, telecom towers, and industrial sheds across Tigray and northern Amhara.',
    sector: 'infrastructure',
    region: 'Tigray / Amhara',
    locationName: 'Mekelle – Alamata – Weldia Corridor',
    latitude: 13.4967,
    longitude: 39.4753,
    responsibleOrg: 'Ethiopian Electric Power & World Bank Recovery Program',
    announcedDate: '2023-03-01',
    estimatedInvestment: 'Multi-donor recovery & reconstruction allocations',
    fundingInfo: 'Federal treasury allocations and World Bank Response-Recovery-Resilience grants.',
    status: 'Suspended',
    completionSummary:
      'Primary high-voltage links restored to major towns, while full industrial park reactivation and rural substation rebuilds remain suspended or incomplete in several woredas due to financing gaps.',
    expectedBenefits:
      'Restores electricity reliability, banking connectivity, and agro-industrial processing capacity.',
    verificationStatus: 'DISPUTED',
    dataOrigin: 'editorial_curated',
    disputeNotes: 'Coverage of rural woreda restoration varies across regional and federal assessments.',
    targets: 'Full restoration of pre-2020 grid substations and industrial park utilities.',
    reportedOutcomes: 'Major urban grid lines reconnected; secondary rural distribution remains partial.',
    verifiedResults: 'Partial urban restoration documented; broader industrial rehabilitation paused/constrained by funding.',
    policyAlignment: 'National Post-Conflict Recovery & Reconstruction Framework',
    changeSummary: 'Tracked transparently with urban reconnection separated from paused/incomplete industrial rehabilitation.',
    milestones: [
      { date: '2023-04-01', title: 'Primary Mekelle transmission corridor re-energized', status: 'Completed' },
      { date: '2025-01-15', title: 'Secondary industrial & rural substation phases', status: 'Suspended' },
    ],
    supportingSources: [
      { name: 'World Bank Ethiopia', url: 'https://www.worldbank.org/en/country/ethiopia', publishedDate: '2024-11-10' },
    ],
    lastVerifiedAt: '2025-02-28',
  },
];

export async function ensureNationalObservatorySeed(): Promise<void> {
  if (observatorySeeded) return;

  for (const enrich of OBSERVATORY_ENRICHMENTS) {
    const [existing] = await db
      .select()
      .from(nationalProjects)
      .where(eq(nationalProjects.slug, enrich.slug))
      .limit(1);

    if (existing && (!existing.targets || !existing.reportedOutcomes || !existing.verifiedResults)) {
      await db
        .update(nationalProjects)
        .set({
          targets: existing.targets || enrich.targets,
          reportedOutcomes: existing.reportedOutcomes || enrich.reportedOutcomes,
          verifiedResults: existing.verifiedResults || enrich.verifiedResults,
          policyAlignment: existing.policyAlignment || enrich.policyAlignment,
          changeSummary: existing.changeSummary || enrich.changeSummary,
        })
        .where(eq(nationalProjects.id, existing.id));
    }
  }

  for (const proj of ADDITIONAL_OBSERVATORY_PROJECTS) {
    const existing = await db
      .select({ id: nationalProjects.id })
      .from(nationalProjects)
      .where(eq(nationalProjects.slug, proj.slug))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(nationalProjects).values(proj);
    }
  }

  // Ensure initial history entry exists for every project without history
  const allProjects = await db.select().from(nationalProjects);
  const allHistory = await db.select({ projectId: nationalProjectHistory.projectId }).from(nationalProjectHistory);
  const historyProjectIds = new Set(allHistory.map((h) => h.projectId));

  for (const p of allProjects) {
    if (!historyProjectIds.has(p.id)) {
      await db.insert(nationalProjectHistory).values({
        projectId: p.id,
        previousStatus: p.status === 'Announced' ? null : 'Announced',
        newStatus: p.status,
        verificationStatus: p.verificationStatus,
        completionSummary: p.completionSummary,
        reportedOutcomes: p.reportedOutcomes,
        verifiedResults: p.verifiedResults,
        changeReason: p.changeSummary || 'Baseline observatory state captured from verified institutional sources.',
        changedBy: 'kaku-observatory-baseline',
        sourceUrl: p.supportingSources?.[0]?.url || null,
      });
    }
  }

  observatorySeeded = true;
}

export async function getDevelopmentObservatory(filters?: {
  status?: string;
  sector?: string;
  region?: string;
}) {

  const conditions = [];
  if (filters?.status && filters.status !== 'all') {
    conditions.push(eq(nationalProjects.status, filters.status));
  }
  if (filters?.sector && filters.sector !== 'all') {
    conditions.push(eq(nationalProjects.sector, filters.sector));
  }

  const allRows = await db
    .select()
    .from(nationalProjects)
    .where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference')))
    .orderBy(desc(nationalProjects.lastVerifiedAt));

  const filtered = allRows.filter((row) => {
    const statusOk = !filters?.status || filters.status === 'all' || row.status === filters.status;
    const sectorOk = !filters?.sector || filters.sector === 'all' || row.sector === filters.sector;
    const regionOk =
      !filters?.region ||
      filters.region === 'all' ||
      row.region.toLowerCase().includes(filters.region.toLowerCase());
    return statusOk && sectorOk && regionOk;
  });

  const historyRows = await db
    .select()
    .from(nationalProjectHistory)
    .orderBy(desc(nationalProjectHistory.recordedAt));

  const historyByProject = new Map<number, typeof historyRows>();
  for (const h of historyRows) {
    const list = historyByProject.get(h.projectId) || [];
    list.push(h);
    historyByProject.set(h.projectId, list);
  }

  const lifecycleSummary = {
    total: allRows.length,
    announcedOrPlanned: allRows.filter((p) => ['Announced', 'Planned', 'Proposed', 'Procurement', 'Under review', 'Approved', 'Financing secured'].includes(p.status)).length,
    underConstruction: allRows.filter((p) => ['Under construction', 'Construction started'].includes(p.status)).length,
    operationalOrCompleted: allRows.filter((p) => ['Operational', 'Completed'].includes(p.status)).length,
    delayedOrSuspended: allRows.filter((p) => ['Delayed', 'Suspended', 'Cancelled'].includes(p.status)).length,
    disputed: allRows.filter((p) => p.verificationStatus === 'DISPUTED' || p.status === 'Unknown or disputed').length,
  };

  return {
    projects: filtered.map((p) => ({
      ...p,
      historyCount: (historyByProject.get(p.id) || []).length,
      recentHistory: (historyByProject.get(p.id) || []).slice(0, 3),
    })),
    lifecycleSummary,
    announcementVsCompletionNotice:
      'KAKU National Development Observatory separates official announcements, procurement, and planned targets from verified physical construction, operational delivery, delays, or suspensions.',
  };
}

export async function getProjectObservatoryHistory(projectId: number) {

  const [project] = await db
    .select()
    .from(nationalProjects)
    .where(eq(nationalProjects.id, projectId))
    .limit(1);
  if (!project) return null;

  const history = await db
    .select()
    .from(nationalProjectHistory)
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
    sourceUrl?: string | null;
  },
  actorEmail: string
) {
  const [existing] = await db
    .select()
    .from(nationalProjects)
    .where(eq(nationalProjects.id, projectId))
    .limit(1);

  if (!existing) return null;

  const [updated] = await db
    .update(nationalProjects)
    .set({
      status: input.status,
      verificationStatus: input.verificationStatus,
      completionSummary: input.completionSummary ?? existing.completionSummary,
      disputeNotes: input.disputeNotes !== undefined ? input.disputeNotes : existing.disputeNotes,
      targets: input.targets !== undefined ? input.targets : existing.targets,
      reportedOutcomes: input.reportedOutcomes !== undefined ? input.reportedOutcomes : existing.reportedOutcomes,
      verifiedResults: input.verifiedResults !== undefined ? input.verifiedResults : existing.verifiedResults,
      policyAlignment: input.policyAlignment !== undefined ? input.policyAlignment : existing.policyAlignment,
      changeSummary: input.changeReason || `Status updated from ${existing.status} to ${input.status}.`,
      lastVerifiedAt: new Date().toISOString().slice(0, 10),
      updatedAt: new Date(),
    })
    .where(eq(nationalProjects.id, projectId))
    .returning();

  const [historyEntry] = await db
    .insert(nationalProjectHistory)
    .values({
      projectId,
      previousStatus: existing.status,
      newStatus: input.status,
      verificationStatus: input.verificationStatus,
      completionSummary: updated.completionSummary,
      reportedOutcomes: updated.reportedOutcomes,
      verifiedResults: updated.verifiedResults,
      changeReason: input.changeReason || `Editorial observatory update (${existing.status} → ${input.status})`,
      changedBy: actorEmail,
      sourceUrl: input.sourceUrl || null,
    })
    .returning();

  return { project: updated, historyEntry };
}
