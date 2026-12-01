import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { climateResilienceIntel, entities } from '../db/schema.ts';

let climateSeeded = false;

const EMERGENCY_DISCLAIMER =
  'Non-Emergency Information Notice: KAKU Ethiopia does NOT act as an official emergency warning or evacuation service. For real-time weather alerts or disaster advisories, consult the Ethiopian Meteorology Institute (EMI) and the Ethiopian Disaster Risk Management Commission (NDRMC).';

const CLIMATE_BASELINE = [
  {
    slug: 'borena-somali-lowland-drought-resilience',
    title: 'Southern & Southeastern Lowlands Drought Exposure & Pastoral Resilience',
    hazardOrDomain: 'drought',
    region: 'Oromia (Borena) & Somali Region',
    severityOrTrend: 'High recurring multi-season drought vulnerability',
    observationPeriod: '2020–2025 Seasonal Cycles',
    summary:
      'Successive failed rainy seasons in Borena and parts of Somali Region caused significant livestock loss and pasture depletion before partial seasonal rains provided uneven recovery.',
    agriculturalImpact:
      'Pastoralist livestock herd mortality, water-point stress, and acute seasonal feed shortages requiring rangeland rehabilitation.',
    resilienceProjectStatus:
      'World Bank & NDRMC-supported Lowlands Livelihood Resilience Project (LLRP) expanding borehole rehabilitation, rangeland enclosures, and index-based livestock insurance.',
    responsibleInstitution: 'Ethiopian Disaster Risk Management Commission (NDRMC) & Ministry of Irrigation and Lowlands',
    emergencyDisclaimer: EMERGENCY_DISCLAIMER,
    sourceName: 'World Bank / UN OCHA Ethiopia',
    sourceUrl: 'https://www.worldbank.org/en/country/ethiopia',
    verificationStatus: 'CORROBORATED',
    missingDataNote:
      'Real-time woreda-level pasture conditions and weekly relief caseloads require direct NDRMC/OCHA bulletins.',
    canonicalEntityId: 'eth:location:oromia',
    lastVerifiedAt: '2025-02-28',
  },
  {
    slug: 'awash-omo-basin-seasonal-flood-risk',
    title: 'Awash River & Lower Omo Seasonal Flood Risk & Watershed Management',
    hazardOrDomain: 'flooding',
    region: 'Afar / Oromia (Awash Basin) & South Ethiopia (Lower Omo)',
    severityOrTrend: 'Elevated Kiremt peak-runoff flood exposure',
    observationPeriod: 'Annual June–September Kiremt Peak',
    summary:
      'Heavy highland Kiremt rainfall regularly increases discharge across the Upper/Middle/Lower Awash Basin and Lower Omo floodplains, impacting agricultural estates and settlement corridors.',
    agriculturalImpact:
      'Seasonal inundation risk to irrigated sugar, cotton, and smallholder riverside farms alongside riverbank erosion.',
    resilienceProjectStatus:
      'Awash Basin Authority embankment maintenance, dam-release coordination (Koka/Kesem), and regional flood-preparedness planning.',
    responsibleInstitution: 'Ministry of Water and Energy (MoWE) & Ethiopian Meteorology Institute (EMI)',
    emergencyDisclaimer: EMERGENCY_DISCLAIMER,
    sourceName: 'Ministry of Water and Energy / UN OCHA',
    sourceUrl: 'https://www.undp.org/ethiopia',
    verificationStatus: 'PUBLISHED',
    missingDataNote:
      'Daily river-gauge telemetry is not ingested via live API; consult EMI/MoWE flood advisories during peak Kiremt rains.',
    canonicalEntityId: 'eth:location:oromia',
    lastVerifiedAt: '2025-02-20',
  },
  {
    slug: 'kiremt-belg-rainfall-variability-highlands',
    title: 'Belg & Kiremt Seasonal Rainfall Variability Across Cereal Belts',
    hazardOrDomain: 'rainfall',
    region: 'Amhara / Oromia / Central Ethiopia / Tigray',
    severityOrTrend: 'High inter-annual onset & cessation variability',
    observationPeriod: 'Belg (Feb–May) & Kiremt (Jun–Sep)',
    summary:
      'Delayed Belg rains and erratic spatial distribution during main Kiremt seasons directly govern planting windows for teff, wheat, maize, and sorghum across rain-fed highland farms.',
    agriculturalImpact:
      'Late onset compresses short-maturing crop windows and raises reliance on supplementary irrigation and drought-tolerant seeds.',
    resilienceProjectStatus:
      'EIAR & Regional Agriculture Bureaus expanding dry-season irrigated wheat programs and agro-meteorological advisory bulletins.',
    responsibleInstitution: 'Ethiopian Meteorology Institute (EMI) & EIAR',
    emergencyDisclaimer: EMERGENCY_DISCLAIMER,
    sourceName: 'Ethiopian Institute of Agricultural Research (EIAR) / World Bank',
    sourceUrl: 'https://www.worldbank.org/en/country/ethiopia',
    verificationStatus: 'PUBLISHED',
    missingDataNote:
      'Station-level daily rainfall millimeters require direct EMI meteorological bulletin access.',
    canonicalEntityId: 'eth:research:eiar',
    lastVerifiedAt: '2025-02-22',
  },
  {
    slug: 'highland-coffee-climate-shift-exposure',
    title: 'Wild & Cultivated Arabica Coffee Climate Suitability Exposure',
    hazardOrDomain: 'agricultural_exposure',
    region: 'Oromia (Jimma, Bale Harenna) / Sidama / South Ethiopia (Gedeo)',
    severityOrTrend: 'Long-term warming & pest shift sensitivity below 1,500m',
    observationPeriod: 'Multi-decadal Agro-Ecological Assessment',
    summary:
      'Scientific assessments (EIAR / Kew / international coffee agronomy studies) document rising temperature stress and Coffee Berry Disease shifts in lower-elevation coffee zones.',
    agriculturalImpact:
      'Shade-tree agroforestry preservation (as practiced in Gedeo and Harenna forests) buffers microclimates and preserves specialty cup quality.',
    resilienceProjectStatus:
      'EIAR Jimma Coffee Research Center developing climate-resilient cultivars alongside UNESCO Gedeo & Bale agroforestry conservation.',
    responsibleInstitution: 'EIAR & Ethiopian Coffee and Tea Authority (ECTA)',
    emergencyDisclaimer: EMERGENCY_DISCLAIMER,
    sourceName: 'EIAR / UNESCO',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'CORROBORATED',
    missingDataNote:
      'Parcel-level EU EUDR polygon mapping and woreda micro-yield data remain partially digitized across smallholder cooperatives.',
    canonicalEntityId: 'eth:commodity:arabica-coffee',
    lastVerifiedAt: '2025-02-25',
  },
  {
    slug: 'rift-valley-lakes-water-resources-balance',
    title: 'Central Rift Valley Lakes (Ziway, Abiyata, Hawassa) Water Balance Pressure',
    hazardOrDomain: 'water_resources',
    region: 'Oromia / Central Ethiopia / Sidama',
    severityOrTrend: 'Moderate-to-high abstraction & sedimentation stress',
    observationPeriod: '2015–2025 Hydrological Reviews',
    summary:
      'Closed-basin Rift Valley lakes support floriculture irrigation, municipal water supply, and fisheries while facing agricultural runoff, sedimentation, and shoreline encroachment.',
    agriculturalImpact:
      'Lake Ziway irrigation intake sustainability and Lake Hawassa catchment erosion affect surrounding horticulture and tourism.',
    resilienceProjectStatus:
      'Rift Valley Lakes Basin integrated watershed protection, buffer-zone enforcement, and closed-loop greenhouse irrigation pilots.',
    responsibleInstitution: 'Ministry of Water and Energy & Regional Environmental Authorities',
    emergencyDisclaimer: EMERGENCY_DISCLAIMER,
    sourceName: 'World Bank / Academic Hydrology Reviews',
    sourceUrl: 'https://api.crossref.org/works?query=ethiopia+rift+valley+lakes',
    verificationStatus: 'PUBLISHED',
    missingDataNote:
      'Continuous real-time lake-level and effluent water-quality sensor feeds are not yet publicly exposed.',
    canonicalEntityId: 'eth:sector:horticulture-floriculture',
    lastVerifiedAt: '2025-02-18',
  },
  {
    slug: 'green-legacy-watershed-restoration-tracking',
    title: 'Green Legacy & Community Watershed Restoration (Soil & Forest Cover)',
    hazardOrDomain: 'resilience_project',
    region: 'National (All Regional States)',
    severityOrTrend: 'Active large-scale afforestation & soil-bund conservation',
    observationPeriod: '2019–2025 Annual Campaigns',
    summary:
      'Ethiopia’s national Green Legacy and Sustainable Land Management (SLM) programs combine hillside terracing, check-dams, and seedling planting across degraded highland watersheds.',
    agriculturalImpact:
      'Reduces topsoil erosion in upper Nile/Awash catchments and supports long-term dam siltation mitigation.',
    resilienceProjectStatus:
      'Annual national planting campaigns active; independent survival-rate auditing varies across regions and tree species.',
    responsibleInstitution: 'Ministry of Agriculture & Ethiopian Forestry Development',
    emergencyDisclaimer: EMERGENCY_DISCLAIMER,
    sourceName: 'UNDP Ethiopia / Ethiopian News Agency',
    sourceUrl: 'https://www.undp.org/ethiopia',
    verificationStatus: 'PUBLISHED',
    missingDataNote:
      'Independent third-party multi-year seedling survival audits are reported selectively rather than uniformly across all woredas.',
    canonicalEntityId: 'eth:project:gerd',
    lastVerifiedAt: '2025-02-12',
  },
];

export async function ensureClimateResilienceSeed(): Promise<void> {
  if (climateSeeded) return;

  const entityRows = await db.select({ id: entities.id, canonicalId: entities.canonicalId }).from(entities);
  const entityMap = new Map(entityRows.map((e) => [e.canonicalId, e.id]));

  for (const item of CLIMATE_BASELINE) {
    const existing = await db
      .select({ id: climateResilienceIntel.id })
      .from(climateResilienceIntel)
      .where(eq(climateResilienceIntel.slug, item.slug))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(climateResilienceIntel).values({
        slug: item.slug,
        title: item.title,
        hazardOrDomain: item.hazardOrDomain,
        region: item.region,
        severityOrTrend: item.severityOrTrend,
        observationPeriod: item.observationPeriod,
        summary: item.summary,
        agriculturalImpact: item.agriculturalImpact,
        resilienceProjectStatus: item.resilienceProjectStatus,
        responsibleInstitution: item.responsibleInstitution,
        emergencyDisclaimer: item.emergencyDisclaimer,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        verificationStatus: item.verificationStatus,
        missingDataNote: item.missingDataNote,
        linkedEntityId: entityMap.get(item.canonicalEntityId) ?? null,
        lastVerifiedAt: item.lastVerifiedAt,
      });
    }
  }

  climateSeeded = true;
}

export async function getClimateResilienceIntel(filters?: {
  hazardOrDomain?: string;
  region?: string;
  q?: string;
}) {

  const rows = await db
    .select()
    .from(climateResilienceIntel)
    .where(eq(climateResilienceIntel.verificationStatus, 'VERIFIED'))
    .orderBy(desc(climateResilienceIntel.lastVerifiedAt));

  const q = filters?.q?.trim().toLowerCase() || '';
  const filtered = rows.filter((r) => {
    const hazOk =
      !filters?.hazardOrDomain ||
      filters.hazardOrDomain === 'all' ||
      r.hazardOrDomain === filters.hazardOrDomain;
    const regOk =
      !filters?.region ||
      filters.region === 'all' ||
      r.region.toLowerCase().includes(filters.region.toLowerCase());
    const qOk =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.summary.toLowerCase().includes(q) ||
      r.agriculturalImpact.toLowerCase().includes(q);
    return hazOk && regOk && qOk;
  });

  return {
    records: filtered,
    domains: Array.from(new Set(rows.map((r) => r.hazardOrDomain))),
    emergencyDisclaimer: EMERGENCY_DISCLAIMER,
  };
}
