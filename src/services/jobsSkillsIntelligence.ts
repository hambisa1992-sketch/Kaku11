import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { entities, jobsSkillsIntelligence } from '../db/schema.ts';

let jobsSkillsSeeded = false;

const JOBS_SKILLS_BASELINE = [
  {
    slug: 'ict-software-engineering-fintech-talent',
    title: 'Software Engineering, Cloud & Digital Financial Services Skills',
    sector: 'Technology & Digital Finance',
    region: 'Addis Ababa / Hawassa / Adama',
    recordKind: 'skills_signal',
    employerDemandLevel: 'High structural demand (urban digital & telecom sector)',
    skillsRequired: [
      'Full-stack TypeScript/Python & API architecture',
      'Mobile payments & Telebirr/M-Pesa API integration',
      'Cybersecurity & banking compliance',
      'Data engineering & Amharic/Afaan Oromoo NLP',
    ],
    trainingProvider: 'Addis Ababa University (AAiT), ASTU (Adama), Jimma University & Ethiopian Tech Hub programmes',
    credentialLevel: 'University & Industry Bootcamps',
    summary:
      'Telecom liberalization (Ethio Telecom & Safaricom), banking digitization, and fintech expansion have increased demand for software engineers and compliance-aware cloud specialists.',
    regionalEmploymentNote:
      'Employer concentration remains heavily skewed toward Addis Ababa, with emerging regional tech hubs in Adama, Hawassa, and Bahir Dar.',
    missingVacancyDataNote:
      'Live private vacancy counts are not fabricated; national labor-force microdata awaits updated Ethiopian Statistical Service (ESS) quarterly labor survey feeds.',
    sourceName: 'Ethiopian Communications Authority / Addis Ababa University',
    sourceUrl: 'https://www.aau.edu.et/',
    verificationStatus: 'PUBLISHED',
    canonicalEntityId: 'eth:research:addis-ababa-university',
    lastVerifiedAt: '2025-03-01',
  },
  {
    slug: 'textile-apparel-industrial-park-tvet',
    title: 'Garment Production, Quality Control & Industrial Maintenance (TVET)',
    sector: 'Manufacturing & Textiles',
    region: 'Sidama (Hawassa) / Addis Ababa (Bole Lemi) / Tigray',
    recordKind: 'training_programme',
    employerDemandLevel: 'Moderate / Cyclic (linked to SEZ occupancy & export orders)',
    skillsRequired: [
      'Industrial sewing & lean line balancing',
      'Apparel QA/QC & compliance auditing',
      'Zero-liquid-discharge (ZLD) effluent plant operation',
      'Preventive textile machinery maintenance',
    ],
    trainingProvider: 'Ministry of Labor and Skills (MoLS) TVET Institutes & Hawassa Industrial Park Training Centers',
    credentialLevel: 'TVET Levels I–IV',
    summary:
      'Industrial parks rely on regional TVET recruitment pipelines for line operators, supervisors, and maintenance technicians.',
    regionalEmploymentNote:
      'High young-female employment share in Sidama and Bole Lemi industrial zones; factory utilization depends on export market recovery and SEZ transition.',
    missingVacancyDataNote:
      'Current active tenant headcounts fluctuate across parks; KAKU does not invent factory payroll totals without audited IPDC tenant disclosures.',
    sourceName: 'Ethiopian Investment Commission / IPDC',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'CORROBORATED',
    canonicalEntityId: 'eth:project:hawassa-industrial-park',
    lastVerifiedAt: '2025-02-20',
  },
  {
    slug: 'agro-processing-cold-chain-coffee-grading',
    title: 'Coffee Q-Grading, Horticulture Cold-Chain & Agro-Processing Skills',
    sector: 'Agriculture & Agro-Processing',
    region: 'Oromia / Sidama / South Ethiopia / Amhara',
    recordKind: 'occupational_trend',
    employerDemandLevel: 'Growing export-corridor demand',
    skillsRequired: [
      'ECTA-aligned coffee cupping & green bean grading',
      'Post-harvest cold-chain & packhouse hygiene (GlobalGAP)',
      'Traceability documentation for EU EUDR deforestation rules',
      'Agro-machinery & irrigation maintenance',
    ],
    trainingProvider: 'Jimma University, Haramaya University, EIAR & ECTA Coffee Training Center',
    credentialLevel: 'Mixed (TVET + University Agronomy)',
    summary:
      'EU deforestation traceability requirements (EUDR) and integrated agro-industrial parks (Bulbula, Bure, Yirgalem, Baeker) increase demand for certified quality graders and food-safety technicians.',
    regionalEmploymentNote:
      'Strongest rural and cooperative-union demand in Jimma, Sidama, Gedeo, Ziway, and northwestern oilseed corridors.',
    missingVacancyDataNote:
      'Cooperative seasonal hiring figures are informal and not centrally tabulated; figures are not estimated.',
    sourceName: 'EIAR / ECTA / Ethiopian Investment Commission',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    canonicalEntityId: 'eth:commodity:arabica-coffee',
    lastVerifiedAt: '2025-02-25',
  },
  {
    slug: 'hydropower-grid-engineering-electrical-tvet',
    title: 'High-Voltage Power Systems, Substation & Renewable Energy Technicians',
    sector: 'Energy & Infrastructure',
    region: 'National / Benishangul-Gumuz / Oromia / South West',
    recordKind: 'skills_signal',
    employerDemandLevel: 'Sustained institutional & EPC demand',
    skillsRequired: [
      'Hydroelectric turbine & electromechanical maintenance',
      'High-voltage substation & grid protection engineering',
      'Solar mini-grid & off-grid PV installation (TVET)',
      'Power SCADA & utility metering operations',
    ],
    trainingProvider: 'Adama Science & Technology University, Bahir Dar University (BiT) & EEP Training Center',
    credentialLevel: 'University & TVET',
    summary:
      'Large-scale generation expansion (GERD, Koysha) and off-grid solar mini-grid programs require engineers and regional maintenance technicians.',
    regionalEmploymentNote:
      'Major generation sites sit outside Addis Ababa, creating regional technical staffing needs in Benishangul-Gumuz, South West, and Rift Valley corridors.',
    missingVacancyDataNote:
      'Utility and EPC contractor open vacancy rosters are tracked only when publicly posted on official portals.',
    sourceName: 'Ethiopian Electric Power / Ministry of Education',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    canonicalEntityId: 'eth:sector:hydropower-energy',
    lastVerifiedAt: '2025-02-18',
  },
  {
    slug: 'tourism-hospitality-multilingual-guiding',
    title: 'Hospitality Management, Tour Guiding & Eco-Lodge Operations',
    sector: 'Tourism & Hospitality',
    region: 'Addis Ababa / Amhara (Lalibela, Gondar) / Oromia (Bale) / Harari',
    recordKind: 'training_programme',
    employerDemandLevel: 'Seasonal & recovery-sensitive demand',
    skillsRequired: [
      'Hotel front-office & conference catering management',
      'Multilingual heritage & ecological interpretation',
      'Eco-lodge sustainability & safety protocols',
      'Digital booking & customer inquiry management',
    ],
    trainingProvider: 'Tourism Training Institute (TTI Ethiopia), Hawassa University & Gondar University',
    credentialLevel: 'TVET & Bachelor Degrees',
    summary:
      'New urban hospitality properties in Addis Ababa and eco-lodges around Rift Valley lakes and Bale Mountains rely on Tourism Training Institute graduates.',
    regionalEmploymentNote:
      'Northern heritage corridor hospitality employment remains sensitive to regional travel advisories and seasonal tourist inflows.',
    missingVacancyDataNote:
      'Private hotel turnover and seasonal guide earnings are not systematically published.',
    sourceName: 'Ministry of Tourism / Tourism Training Institute',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'PUBLISHED',
    canonicalEntityId: 'eth:location:addis-ababa',
    lastVerifiedAt: '2025-02-15',
  },
  {
    slug: 'public-health-laboratory-clinical-workforce',
    title: 'Public Health, Health Extension & Diagnostic Laboratory Workforce',
    sector: 'Healthcare & Life Sciences',
    region: 'National (All 12 Regional States & 2 Chartered Cities)',
    recordKind: 'employment_framework',
    employerDemandLevel: 'Public health system priority',
    skillsRequired: [
      'Community Health Extension & primary maternal care',
      'Clinical laboratory diagnostics & EPHI disease surveillance',
      'Pharmaceutical supply-chain & cold-storage handling',
      'Health informatics (DHIS2)',
    ],
    trainingProvider: 'Jimma University, Gondar University, AAU College of Health Sciences & Regional Health Colleges',
    credentialLevel: 'University & Health Science Colleges',
    summary:
      'Ethiopia’s Health Extension Program and regional referral hospitals anchor healthcare employment across primary health posts and specialized urban centers.',
    regionalEmploymentNote:
      'Rural regions (Afar, Somali, Benishangul-Gumuz, Gambella) face higher specialist retention gaps compared to Addis Ababa.',
    missingVacancyDataNote:
      'Exact regional civil-service clinical vacancy totals require direct Ministry of Health / Regional Health Bureau announcements.',
    sourceName: 'WHO Ethiopia / EPHI',
    sourceUrl: 'https://www.who.int/countries/eth',
    verificationStatus: 'PUBLISHED',
    canonicalEntityId: 'eth:research:addis-ababa-university',
    lastVerifiedAt: '2025-02-10',
  },
];

export async function ensureJobsSkillsSeed(): Promise<void> {
  if (jobsSkillsSeeded) return;

  const entityRows = await db.select({ id: entities.id, canonicalId: entities.canonicalId }).from(entities);
  const entityMap = new Map(entityRows.map((e) => [e.canonicalId, e.id]));

  for (const item of JOBS_SKILLS_BASELINE) {
    const existing = await db
      .select({ id: jobsSkillsIntelligence.id })
      .from(jobsSkillsIntelligence)
      .where(eq(jobsSkillsIntelligence.slug, item.slug))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(jobsSkillsIntelligence).values({
        slug: item.slug,
        title: item.title,
        sector: item.sector,
        region: item.region,
        recordKind: item.recordKind,
        employerDemandLevel: item.employerDemandLevel,
        skillsRequired: item.skillsRequired,
        trainingProvider: item.trainingProvider,
        credentialLevel: item.credentialLevel,
        summary: item.summary,
        regionalEmploymentNote: item.regionalEmploymentNote,
        missingVacancyDataNote: item.missingVacancyDataNote,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        verificationStatus: item.verificationStatus,
        dataOrigin: 'editorial_curated',
        linkedEntityId: entityMap.get(item.canonicalEntityId) ?? null,
        lastVerifiedAt: item.lastVerifiedAt,
      });
    }
  }

  jobsSkillsSeeded = true;
}

export async function getJobsSkillsIntelligence(filters?: {
  sector?: string;
  region?: string;
  recordKind?: string;
  q?: string;
}) {

  const rows = await db
    .select()
    .from(jobsSkillsIntelligence)
    .where(eq(jobsSkillsIntelligence.verificationStatus, 'VERIFIED'))
    .orderBy(desc(jobsSkillsIntelligence.lastVerifiedAt));

  const q = filters?.q?.trim().toLowerCase() || '';
  const filtered = rows.filter((r) => {
    const sectorOk = !filters?.sector || filters.sector === 'all' || r.sector.toLowerCase().includes(filters.sector.toLowerCase());
    const regionOk = !filters?.region || filters.region === 'all' || r.region.toLowerCase().includes(filters.region.toLowerCase());
    const kindOk = !filters?.recordKind || filters.recordKind === 'all' || r.recordKind === filters.recordKind;
    const qOk =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.summary.toLowerCase().includes(q) ||
      r.trainingProvider.toLowerCase().includes(q) ||
      r.skillsRequired.some((s) => s.toLowerCase().includes(q));
    return sectorOk && regionOk && kindOk && qOk;
  });

  return {
    records: filtered,
    sectors: Array.from(new Set(rows.map((r) => r.sector))),
    integrityNotice:
      'KAKU Jobs & Skills Intelligence tracks documented skills demand, TVET/university training pathways, and official institutional references. Uncollected live private vacancy counts and missing ESS survey metrics are explicitly marked rather than fabricated.',
  };
}
