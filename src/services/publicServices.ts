import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { publicServices } from '../db/schema.ts';

let publicServicesSeeded = false;

const MESOB_DISCLAIMER =
  'Independent KAKU Discovery Guide: KAKU does NOT duplicate MESOB or execute official government transactions. Always submit applications directly on the authoritative government portal or designated service desk.';

const PUBLIC_SERVICES_BASELINE = [
  {
    slug: 'business-registration-commercial-licensing-motri',
    name: 'Commercial Registration & Business Licensing',
    category: 'Business & Trade',
    responsibleInstitution: 'Ministry of Trade and Regional Integration (MoTRI) / Regional Trade Bureaus',
    officialChannel: 'eTrade Ethiopia Portal (etrade.gov.et) & Regional Trade Offices',
    officialUrl: 'https://etrade.gov.et/',
    eligibility: 'Sole proprietors, PLC/Share companies, and licensed branch offices operating in Ethiopia.',
    requiredDocuments: [
      'National ID / Kebele ID / Passport & Taxpayer Identification Number (TIN)',
      'Trade Name reservation certificate',
      'Authenticated Memorandum & Articles of Association (for PLCs/SCs via DARS)',
      'Office lease agreement or title deed & Competency Certificate (for regulated sectors)',
    ],
    processSteps: [
      'Reserve unique trade name through eTrade portal or regional trade bureau.',
      'Authenticate incorporation documents (if company) and obtain TIN from Ministry of Revenue.',
      'Submit commercial registration & sector-specific business license application via eTrade.',
      'Pay statutory registration stamp/service fee and collect digital/printed certificate.',
    ],
    applicableFees: 'Statutory registration & licensing fees vary by business form and annual renewal cycle (verify current tariff schedule on eTrade).',
    geographicAvailability: 'Online via eTrade; regional trade bureaus across all 12 regions and Addis Ababa / Dire Dawa sub-cities.',
    onlineAvailability: 'Online portal + in-person regional verification',
    mesobDisclaimer: MESOB_DISCLAIMER,
    sourceName: 'Ministry of Trade and Regional Integration (MoTRI)',
    sourceUrl: 'https://etrade.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2025-03-01',
  },
  {
    slug: 'foreign-investment-permit-eic',
    name: 'Foreign Investment Permit & One-Stop Investor Services',
    category: 'Investment & Licensing',
    responsibleInstitution: 'Ethiopian Investment Commission (EIC)',
    officialChannel: 'EIC One-Stop Service Center & investethiopia.gov.et',
    officialUrl: 'https://www.investethiopia.gov.et/',
    eligibility: 'Foreign investors and joint-venture enterprises meeting Investment Proclamation No. 1180/2020 sector & capital rules ($200k wholly foreign / $150k JV standard threshold).',
    requiredDocuments: [
      'Completed EIC Investment Permit Application & Project Profile',
      'Authenticated parent company registration / passport copies',
      'Draft Memorandum & Articles of Association',
      'Bank confirmation of foreign capital inflow registered with NBE',
    ],
    processSteps: [
      'Confirm sector openness under Investment Regulation No. 474/2020 negative list.',
      'Submit investment permit application and project profile to EIC One-Stop Service.',
      'Obtain Commercial Registration, TIN, and NBE capital registration certificate.',
      'Apply for work/residence permits or industrial park shed allocation if applicable.',
    ],
    applicableFees: 'Official EIC investment permit & commercial registration fees (verify latest schedule directly with EIC).',
    geographicAvailability: 'Federal EIC HQ (Addis Ababa) and regional investment commissions.',
    onlineAvailability: 'Advisory online + EIC One-Stop physical/hybrid processing',
    mesobDisclaimer: MESOB_DISCLAIMER,
    sourceName: 'Ethiopian Investment Commission (EIC)',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2025-02-20',
  },
  {
    slug: 'taxpayer-identification-tin-ministry-of-revenue',
    name: 'Taxpayer Identification Number (TIN) & Tax Clearance',
    category: 'Taxation & Revenue',
    responsibleInstitution: 'Ministry of Revenue (MoR) / Regional Revenue Bureaus',
    officialChannel: 'Ministry of Revenue e-Tax / Branch Tax Centers',
    officialUrl: 'https://www.mor.gov.et/',
    eligibility: 'Individuals, enterprises, NGOs, and foreign investors earning taxable income or registering a business in Ethiopia.',
    requiredDocuments: [
      'Valid Kebele/National ID (Fayda) or Passport',
      'Biometric registration at designated tax office',
      'Business name reservation / Memorandum of Association (for corporate TIN)',
    ],
    processSteps: [
      'Appear at designated tax center (or EIC One-Stop desk for foreign investors) for biometric verification.',
      'Receive TIN certificate prior to final business license issuance.',
      'Register for VAT/TOT and electronic filing credentials where revenue thresholds apply.',
    ],
    applicableFees: 'TIN issuance is generally free of charge; late-filing or statutory penalties apply per tax proclamation.',
    geographicAvailability: 'Nationwide federal & regional revenue offices.',
    onlineAvailability: 'In-person biometrics for initial TIN; online e-Filing for registered taxpayers',
    mesobDisclaimer: MESOB_DISCLAIMER,
    sourceName: 'Ministry of Revenue Ethiopia',
    sourceUrl: 'https://www.mor.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2025-02-15',
  },
  {
    slug: 'passport-ethiopian-origin-id-ics',
    name: 'Passport Services, Ethiopian Origin ID (Yellow Card) & Residence Permits',
    category: 'Identity & Immigration',
    responsibleInstitution: 'Immigration and Citizenship Service (ICS)',
    officialChannel: 'ICS Official Appointment Portal (ethiopianpassportservices.gov.et)',
    officialUrl: 'https://www.ethiopianpassportservices.gov.et/',
    eligibility: 'Ethiopian citizens (passports), foreign nationals of Ethiopian origin (Origin ID), and expatriate workers/investors (residence permits).',
    requiredDocuments: [
      'Kebele/Fayda ID & Birth Certificate (for citizens)',
      'Proof of Ethiopian origin or EIC/MoLS work authorization (for Origin ID / Residence Permit)',
      'Online appointment confirmation & payment receipt',
    ],
    processSteps: [
      'Book an official appointment on the ICS portal and upload required identity documents.',
      'Pay official service fee through authorized banking/mobile money channels (CBE / Telebirr).',
      'Attend biometric capture at assigned ICS branch and track passport/ID pickup.',
    ],
    applicableFees: 'Standard vs. urgent passport & Origin ID fees published on official ICS portal.',
    geographicAvailability: 'Addis Ababa HQ & regional ICS branch offices (Hawassa, Adama, Bahir Dar, Dire Dawa, Mekelle, Jimma, etc.).',
    onlineAvailability: 'Online scheduling & payment + mandatory in-person biometrics',
    mesobDisclaimer: MESOB_DISCLAIMER,
    sourceName: 'Immigration and Citizenship Service (ICS)',
    sourceUrl: 'https://www.ethiopianpassportservices.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2025-02-18',
  },
  {
    slug: 'higher-education-credential-authentication-eta',
    name: 'Higher Education Degree Authentication & Equivalence',
    category: 'Education & Licensing',
    responsibleInstitution: 'Education and Training Authority (ETA)',
    officialChannel: 'ETA Credential Authentication Portal / Addis Ababa Desk',
    officialUrl: 'https://www.eta.gov.et/',
    eligibility: 'Graduates of domestic accredited institutions and foreign degree holders seeking official equivalence in Ethiopia.',
    requiredDocuments: [
      'Original degree/diploma and official academic transcripts',
      'Accredited institution verification letter or sealed foreign transcript',
      'National ID / Passport & passport-size photographs',
    ],
    processSteps: [
      'Verify institution accreditation status with ETA.',
      'Submit degree & transcript documents through ETA portal or service counter.',
      'Pay statutory authentication/equivalence fee and collect stamped verification certificate.',
    ],
    applicableFees: 'Statutory verification and equivalence assessment fees set by ETA.',
    geographicAvailability: 'Federal ETA Addis Ababa headquarters and designated regional desks.',
    onlineAvailability: 'Hybrid online intake + document inspection',
    mesobDisclaimer: MESOB_DISCLAIMER,
    sourceName: 'Education and Training Authority (ETA)',
    sourceUrl: 'https://www.eta.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2025-02-10',
  },
  {
    slug: 'coffee-exporter-traceability-licensing-ecta',
    name: 'Coffee & Tea Exporter Competency & Origin Traceability',
    category: 'Agriculture & Exports',
    responsibleInstitution: 'Ethiopian Coffee and Tea Authority (ECTA)',
    officialChannel: 'ECTA Licensing & Quality Cupping Directorate',
    officialUrl: 'https://www.investethiopia.gov.et/',
    eligibility: 'Licensed Ethiopian coffee exporters, washing station owners, and commercial smallholder growers exporting direct lots.',
    requiredDocuments: [
      'Commercial Registration & Exporter License',
      'Warehouse/cupping-lab inspection & competency certificate',
      'ECX or direct-contract traceability lot documentation & NBE bank export permit',
    ],
    processSteps: [
      'Obtain ECTA exporter competency certification and register processing/warehouse facility.',
      'Submit green coffee samples for quality grading and origin certification.',
      'Obtain phytosanitary clearance, NBE FX export permit, and customs clearance.',
    ],
    applicableFees: 'Statutory competency & quality certification fees.',
    geographicAvailability: 'Addis Ababa ECTA HQ and regional coffee inspection centers (Hawassa, Jimma, Dire Dawa).',
    onlineAvailability: 'In-person sample inspection + bank/customs digital export clearance',
    mesobDisclaimer: MESOB_DISCLAIMER,
    sourceName: 'Ethiopian Coffee and Tea Authority (ECTA)',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2025-02-22',
  },
];

export async function ensurePublicServicesSeed(): Promise<void> {
  if (publicServicesSeeded) return;

  for (const svc of PUBLIC_SERVICES_BASELINE) {
    const existing = await db
      .select({ id: publicServices.id })
      .from(publicServices)
      .where(eq(publicServices.slug, svc.slug))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(publicServices).values(svc);
    }
  }

  publicServicesSeeded = true;
}

export async function getPublicServices(filters?: {
  category?: string;
  institution?: string;
  q?: string;
}) {

  const rows = await db.select().from(publicServices).where(eq(publicServices.verificationStatus, 'VERIFIED'));
  const q = filters?.q?.trim().toLowerCase() || '';

  const filtered = rows.filter((s) => {
    const catOk = !filters?.category || filters.category === 'all' || s.category.toLowerCase().includes(filters.category.toLowerCase());
    const instOk =
      !filters?.institution ||
      filters.institution === 'all' ||
      s.responsibleInstitution.toLowerCase().includes(filters.institution.toLowerCase());
    const qOk =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.responsibleInstitution.toLowerCase().includes(q) ||
      s.eligibility.toLowerCase().includes(q) ||
      s.requiredDocuments.some((d) => d.toLowerCase().includes(q));
    return catOk && instOk && qOk;
  });

  return {
    services: filtered,
    categories: Array.from(new Set(rows.map((s) => s.category))),
    platformNotice: MESOB_DISCLAIMER,
  };
}
