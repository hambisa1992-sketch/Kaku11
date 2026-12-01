import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { marketIntelligencePrices } from '../db/schema.ts';

let marketSeedChecked = false;

const CANONICAL_MARKET_ENTRIES = [
  {
    itemName: 'Teff (Magna) per Quintal',
    category: 'Food & Staple Grains',
    region: 'Addis Ababa Market',
    priceValue: 14500,
    currency: 'ETB',
    unit: '100 kg Quintal',
    sourceType: 'verified_quotation',
    sourceName: 'Addis Ababa Grain Syndicate & KAKU Commercial Desk',
    sourceUrl: 'https://kaku.et/market/teff-magna',
    observedDate: '2026-11-20',
    evidenceNotes: 'Weighted wholesale market transaction data verified across 4 major municipal hubs.',
    collectionMethod: 'Direct wholesale grain market spot survey (4 Addis Ababa grain hubs)',
    sampleSize: '4 municipal wholesale hubs (Addis Ababa only)',
    priceScope: 'wholesale_hub',
    isRepresentativeNationalAverage: false,
    regionalComparisonNote: 'Addis Ababa wholesale prices typically carry transport markups above surplus producing zones in East Gojjam and West Shewa.',
  },
  {
    itemName: 'Arabica Coffee (Washed Grade 1) per Kg',
    category: 'Export Agriculture',
    region: 'Sidama / Yirgacheffe',
    priceValue: 480,
    currency: 'ETB',
    unit: 'Kilogram',
    sourceType: 'official_stats',
    sourceName: 'Ethiopian Coffee and Tea Authority (ECTA)',
    sourceUrl: 'https://ecta.gov.et',
    observedDate: '2026-11-18',
    evidenceNotes: 'Official auction benchmark closing price for premium washed specialty coffee.',
    collectionMethod: 'Official ECTA / ECX specialty auction floor clearing price',
    sampleSize: 'Registered washed Grade-1 lots cleared at auction window',
    priceScope: 'official_index',
    isRepresentativeNationalAverage: false,
    regionalComparisonNote: 'Reflects export-grade washed Sidama/Yirgacheffe lots; domestic local consumption unwashed coffee trades separately.',
  },
  {
    itemName: 'Portland Cement per 50kg Bag',
    category: 'Construction & Materials',
    region: 'Dire Dawa / Addis Ababa',
    priceValue: 1250,
    currency: 'ETB',
    unit: '50 kg Bag',
    sourceType: 'supplier_submitted',
    sourceName: 'National Cement Factory Direct Quote',
    sourceUrl: 'https://kaku.et/market/cement',
    observedDate: '2026-11-22',
    evidenceNotes: 'Direct factory gate pricing reported by certified distributors with tax included.',
    collectionMethod: 'Supplier-submitted distributor gate quote',
    sampleSize: '1 factory distributor channel (Dire Dawa / Addis delivery corridor)',
    priceScope: 'single_market',
    isRepresentativeNationalAverage: false,
    regionalComparisonNote: 'Retail secondary-market prices in remote regions (e.g., Somali, Gambella, Tigray) frequently exceed factory-gate quotes due to freight and distribution bottlenecks.',
  },
  {
    itemName: 'Standard 40ft Container Transport (Djibouti - Addis)',
    category: 'Logistics & Transport',
    region: 'Corridor Route',
    priceValue: 165000,
    currency: 'ETB',
    unit: 'Trip',
    sourceType: 'verified_quotation',
    sourceName: 'Ethiopian Freight Forwarders and Shipping Association',
    sourceUrl: 'https://kaku.et/market/logistics',
    observedDate: '2026-11-15',
    evidenceNotes: 'Average contracted dry port clearance and multimodal transport rate.',
    collectionMethod: 'Contracted freight forwarder rate survey',
    sampleSize: 'Corridor quotes across Djibouti–Modjo/Addis dry-port route',
    priceScope: 'corridor_quote',
    isRepresentativeNationalAverage: false,
    regionalComparisonNote: 'Applies strictly to Djibouti–Addis corridor; domestic regional feeder routes vary by road condition and return-load availability.',
  },
  {
    itemName: 'Regulated Retail Automotive Diesel (Addis Ababa Tariff)',
    category: 'Fuel & Energy',
    region: 'Addis Ababa (Regulated Reference)',
    priceValue: 95.6,
    currency: 'ETB',
    unit: 'Liter',
    sourceType: 'official_stats',
    sourceName: 'Ministry of Trade and Regional Integration (MoTRI Fuel Tariff)',
    sourceUrl: 'https://etrade.gov.et/',
    observedDate: '2026-11-10',
    evidenceNotes: 'Government-announced regulated pump tariff reference for Addis Ababa; regional pump prices adjust for transport distance.',
    collectionMethod: 'Official MoTRI regulated retail fuel price schedule',
    sampleSize: 'Official regulated tariff schedule (Addis Ababa reference)',
    priceScope: 'official_index',
    isRepresentativeNationalAverage: false,
    regionalComparisonNote: 'Regional towns further from Djibouti/Addis fuel depots reflect regulated distance differentials; informal scarcity premiums are excluded.',
  },
  {
    itemName: 'NPS / Urea Agricultural Fertilizer Reference (Cooperative Window)',
    category: 'Agricultural Inputs',
    region: 'Oromia / Amhara Cooperative Distribution Hubs',
    priceValue: 4850,
    currency: 'ETB',
    unit: '50 kg Bag',
    sourceType: 'reported_observation',
    sourceName: 'Regional Cooperative Union & Agricultural Inputs Desk',
    sourceUrl: 'https://www.ena.et/web/eng',
    observedDate: '2026-11-12',
    evidenceNotes: 'Reported seasonal cooperative distribution price per 50 kg bag; availability and transport surcharges vary by woreda.',
    collectionMethod: 'Reported regional cooperative distribution price check',
    sampleSize: 'Selected highland cooperative distribution points (non-exhaustive)',
    priceScope: 'single_market',
    isRepresentativeNationalAverage: false,
    regionalComparisonNote: 'Not a national average; secondary market informal fertilizer prices may diverge sharply from cooperative allocations.',
  },
  {
    itemName: 'Addis Ababa Urban 2-Bedroom Apartment Lease Indicator (Bole / Yeka)',
    category: 'Housing & Urban Indicators',
    region: 'Addis Ababa (Bole & Yeka Sub-cities)',
    priceValue: 55000,
    currency: 'ETB',
    unit: 'Monthly Lease',
    sourceType: 'estimated',
    sourceName: 'KAKU Urban Housing & Real Estate Desk',
    sourceUrl: 'https://kaku.et/market/housing-addis',
    observedDate: '2026-11-14',
    evidenceNotes: 'Indicative mid-market urban apartment rental ask in Bole/Yeka; excludes luxury diplomatic compounds and peri-urban informal housing.',
    collectionMethod: 'Broker listing sample (18 mid-tier residential listings in 2 Addis sub-cities)',
    sampleSize: '18 Addis Ababa broker listings (NOT nationally representative)',
    priceScope: 'single_market',
    isRepresentativeNationalAverage: false,
    regionalComparisonNote: 'Addis Ababa rental levels do NOT represent regional cities (e.g. Hawassa, Bahir Dar, Dire Dawa) where housing costs are substantially lower.',
  },
  {
    itemName: 'National Headline CPI Inflation Context (ESS / IMF Tracking)',
    category: 'Inflation & Cost-of-Living',
    region: 'National (Macro Reference)',
    priceValue: 18.5,
    currency: '% YoY',
    unit: 'Annual % Change (IMF WEO Projection)',
    sourceType: 'forecast',
    sourceName: 'IMF DataMapper / Ethiopian Statistical Service Context',
    sourceUrl: 'https://www.imf.org/en/Countries/ETH',
    observedDate: '2026-11-01',
    evidenceNotes: 'Macroeconomic inflation projection following 2024 FX reform; official monthly ESS CPI basket releases remain subject to ess.gov.et direct bulletin verification.',
    collectionMethod: 'Multilateral macro projection paired with official statistical agency tracking note',
    sampleSize: 'National macroeconomic model (forecast — not a direct retail survey)',
    priceScope: 'official_index',
    isRepresentativeNationalAverage: true,
    regionalComparisonNote: 'Regional food vs. non-food inflation diverges between surplus grain belts and deficit/pastoral regions.',
  },
];

export async function ensureMarketIntelligenceSeed() {
  if (marketSeedChecked) return;

  const existing = await db.select().from(marketIntelligencePrices);
  const byName = new Map(existing.map((r) => [r.itemName, r]));

  for (const item of CANONICAL_MARKET_ENTRIES) {
    const match = byName.get(item.itemName);
    if (!match) {
      await db.insert(marketIntelligencePrices).values(item);
    } else if (!match.collectionMethod || !match.sampleSize || match.category !== item.category) {
      await db
        .update(marketIntelligencePrices)
        .set({
          category: item.category,
          collectionMethod: match.collectionMethod || item.collectionMethod,
          sampleSize: match.sampleSize || item.sampleSize,
          priceScope: match.priceScope || item.priceScope,
          isRepresentativeNationalAverage: item.isRepresentativeNationalAverage,
          regionalComparisonNote: match.regionalComparisonNote || item.regionalComparisonNote,
        })
        .where(eq(marketIntelligencePrices.id, match.id));
    }
  }

  marketSeedChecked = true;
}

export async function getMarketIntelligencePrices(filters?: { category?: string; region?: string }) {

  const all = await db
    .select()
    .from(marketIntelligencePrices)
    .where(eq(marketIntelligencePrices.verificationStatus, 'VERIFIED'))
    .orderBy(desc(marketIntelligencePrices.createdAt));

  return all.filter((p) => {
    const catOk = !filters?.category || filters.category === 'all' || p.category.toLowerCase().includes(filters.category.toLowerCase());
    const regOk = !filters?.region || filters.region === 'all' || p.region.toLowerCase().includes(filters.region.toLowerCase());
    return catOk && regOk;
  });
}
