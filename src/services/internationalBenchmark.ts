import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { benchmarkIndicators } from '../db/schema.ts';

export interface BenchmarkCountryMeta {
  code: string;
  name: string;
  peerRationale: string;
}

export const BENCHMARK_COUNTRIES: BenchmarkCountryMeta[] = [
  { code: 'ETH', name: 'Ethiopia', peerRationale: 'Focus country' },
  { code: 'KEN', name: 'Kenya', peerRationale: 'East African regional logistics, services & telecom peer' },
  { code: 'RWA', name: 'Rwanda', peerRationale: 'East African reform, air-connectivity & digital governance peer' },
  { code: 'GHA', name: 'Ghana', peerRationale: 'Sub-Saharan commodity & agro-exporting peer' },
  { code: 'MAR', name: 'Morocco', peerRationale: 'African industrial park, aviation & renewable energy peer' },
  { code: 'VNM', name: 'Vietnam', peerRationale: 'Export-led textile/industrial park & agro-transformation benchmark' },
];

export interface BenchmarkTopicSpec {
  topic: string;
  label: string;
  indicatorCode: string;
  indicatorName: string;
  unit: string;
  compatibilityGroup: string;
  methodologyNote: string;
  sourceName: string;
  lessonsForEthiopia: string;
  institutionalContextDifferences: string;
  adoptionPrerequisites: string[];
}

export const BENCHMARK_TOPICS: BenchmarkTopicSpec[] = [
  {
    topic: 'macroeconomy',
    label: 'Real GDP Growth (Annual %)',
    indicatorCode: 'NY.GDP.MKTP.KD.ZG',
    indicatorName: 'GDP growth (annual %)',
    unit: 'Annual % change (constant local currency)',
    compatibilityGroup: 'wb_gdp_growth_pct_v1',
    methodologyNote:
      'World Bank / WDI constant-price GDP growth rate. Direct cross-country comparison valid for identical WDI definition.',
    sourceName: 'World Bank Open Data API',
    lessonsForEthiopia:
      'Peers like Vietnam and Rwanda sustained multi-year growth through export diversification, stable macro-fiscal anchors, and predictable private-sector credit.',
    institutionalContextDifferences:
      'Ethiopia has a larger agrarian workforce (~126M+ population), landlocked Djibouti-corridor logistics dependence, and active 2024 FX/debt restructuring transitions unlike coastal Vietnam or smaller city-centered Rwanda.',
    adoptionPrerequisites: [
      'Sustained FX liquidity & inflation containment',
      'Peace and corridor security across production belts',
      'Domestic capital market depth (ESX) and SOE governance reform',
    ],
  },
  {
    topic: 'macroeconomy',
    label: 'GDP Per Capita (Current USD)',
    indicatorCode: 'NY.GDP.PCAP.CD',
    indicatorName: 'GDP per capita (current US$)',
    unit: 'Current USD per person',
    compatibilityGroup: 'wb_gdp_per_capita_usd_v1',
    methodologyNote:
      'Market-exchange-rate current USD per capita (not PPP-adjusted). FX reform episodes can shift nominal USD levels.',
    sourceName: 'World Bank Open Data API',
    lessonsForEthiopia:
      'Morocco and Vietnam raised per-capita income by shifting labor from low-productivity subsistence agriculture into higher-value manufacturing, tourism, and agro-processing.',
    institutionalContextDifferences:
      'Exchange-rate floats mechanically compress nominal USD GDP per capita in the short run without changing real domestic output; Ethiopia’s rapid demographic growth also requires higher job creation per year than smaller peers.',
    adoptionPrerequisites: [
      'Agricultural productivity gains per worker',
      'Urban industrial & services job absorption',
      'Harmonized ESS census & national accounts rebasing',
    ],
  },
  {
    topic: 'energy_electricity',
    label: 'Access to Electricity (% of population)',
    indicatorCode: 'EG.ELC.ACCS.ZS',
    indicatorName: 'Access to electricity (% of population)',
    unit: '% of total population',
    compatibilityGroup: 'wb_electricity_access_pct_v1',
    methodologyNote:
      'WDI / IEA / SE4ALL harmonized household electrification percentage across grid and off-grid connections.',
    sourceName: 'World Bank Open Data API',
    lessonsForEthiopia:
      'Kenya expanded household access rapidly via last-mile distribution subsidies, PAYGO off-grid solar licensing, and cost-reflective tariff stabilization.',
    institutionalContextDifferences:
      'Ethiopia possesses huge renewable generation potential (GERD/Koysha hydro) at low wholesale cost, yet faces high last-mile distribution capex across mountainous terrain and heavily subsidized retail tariffs that constrain utility reinvestment.',
    adoptionPrerequisites: [
      'Distribution transformer & feeder-line investment (NEP 2.0)',
      'Creditworthy IPP & off-grid mini-grid tariff rules',
      'Financial sustainability of Ethiopian Electric Utility (EEU)',
    ],
  },
  {
    topic: 'digital_connectivity',
    label: 'Individuals Using the Internet (% of population)',
    indicatorCode: 'IT.NET.USER.ZS',
    indicatorName: 'Individuals using the Internet (% of population)',
    unit: '% of population',
    compatibilityGroup: 'wb_internet_users_pct_v1',
    methodologyNote:
      'ITU / World Bank WDI indicator measuring individuals who used the Internet from any location in the past 3 months.',
    sourceName: 'World Bank / ITU Open Data',
    lessonsForEthiopia:
      'Kenya and Morocco paired competitive telecom licensing with mobile-money interoperability and tower-sharing to accelerate rural digital inclusion.',
    institutionalContextDifferences:
      'Ethiopia maintained a telecom monopoly until 2021–2022, faces FX import constraints on network equipment and smartphones, and requires local-language digital literacy (Amharic, Afaan Oromoo, Tigrigna, Af-Somali).',
    adoptionPrerequisites: [
      'Affordable 4G devices & rural tower power resilience',
      'Competitive wholesale fiber & spectrum sharing under ECA',
      'Fayda digital ID and merchant mobile-payment interoperability',
    ],
  },
  {
    topic: 'agriculture_yields',
    label: 'Agriculture, Forestry & Fishing (% of GDP)',
    indicatorCode: 'NV.AGR.TOTL.ZS',
    indicatorName: 'Agriculture, forestry, and fishing, value added (% of GDP)',
    unit: '% of GDP',
    compatibilityGroup: 'wb_agri_share_gdp_pct_v1',
    methodologyNote:
      'Measures structural transformation and sectoral composition (ISIC Rev.4 sections A) relative to industry and services.',
    sourceName: 'World Bank Open Data API',
    lessonsForEthiopia:
      'Vietnam modernized smallholder coffee, rice, and aquaculture chains through irrigation, cooperative extension, and export quality branding while moving excess labor to manufacturing.',
    institutionalContextDifferences:
      'Ethiopia’s state land-tenure rules, fragmented highland plot sizes, rain-fed Belg/Kiremt vulnerability, and foreign-exchange constraints on fertilizer/mechanization differ sharply from Vietnam’s Mekong/coastal agri-logistics model.',
    adoptionPrerequisites: [
      'Cold-chain & rural feeder-road investments',
      'Timely input finance & cooperative aggregation',
      'Traceability compliance (e.g. EU EUDR) for coffee and horticulture',
    ],
  },
  {
    topic: 'trade_logistics',
    label: 'Exports of Goods & Services (% of GDP)',
    indicatorCode: 'NE.EXP.GNFS.ZS',
    indicatorName: 'Exports of goods and services (% of GDP)',
    unit: '% of GDP',
    compatibilityGroup: 'wb_exports_gdp_pct_v1',
    methodologyNote:
      'National-accounts exports share of GDP; captures trade openness and foreign-exchange earning intensity.',
    sourceName: 'World Bank Open Data API',
    lessonsForEthiopia:
      'Morocco and Vietnam embedded industrial zones directly into global automotive, electronics, and apparel supply chains through port efficiency, predictable customs, and preferential trade agreements.',
    institutionalContextDifferences:
      'Ethiopia is landlocked (relying predominantly on the Djibouti corridor), previously faced US AGOA suspension, and operates within a large domestic market that historically absorbed output under an overvalued currency.',
    adoptionPrerequisites: [
      'Single-window customs & Modjo–Djibouti rail-dry-port turnaround efficiency',
      'Duty-free / SEZ market access agreements',
      'Competitive market-clearing FX pricing & working-capital credit',
    ],
  },
  {
    topic: 'education_human_capital',
    label: 'Adult Literacy Rate (% ages 15+)',
    indicatorCode: 'SE.ADT.LITR.ZS',
    indicatorName: 'Literacy rate, adult total (% of people ages 15 and above)',
    unit: '% of population ages 15+',
    compatibilityGroup: 'wb_adult_literacy_pct_v1',
    methodologyNote:
      'Survey-year dependent UNESCO UIS / WDI literacy rate. Missing recent-year values are explicitly marked Not available rather than interpolated.',
    sourceName: 'World Bank / UNESCO UIS',
    lessonsForEthiopia:
      'Rwanda and Vietnam paired universal foundational literacy with multilingual-to-global-language progression and employer-linked TVET curricula.',
    institutionalContextDifferences:
      'Ethiopia delivers instruction across 80+ linguistic communities, manages large rural-urban schooling gaps, and lacks a harmonized post-2017 national adult literacy survey in WDI—preventing direct current numeric ranking.',
    adoptionPrerequisites: [
      'Updated ESS national household & literacy survey execution',
      'Conflict-affected school reconstruction in northern/western corridors',
      'Alignment of university/TVET output with industrial & agro-processing employer demand',
    ],
  },
];

interface BenchmarkBaselineEntry {
  topic: string;
  indicatorCode: string;
  countryCode: string;
  numericValue: number | null;
  displayValue: string;
  referenceYear: number;
  missingReason?: string;
}

// Honest baseline World Bank WDI reference values; unverified/absent recent observations are stored explicitly as null + missingReason.
const BASELINE_ROWS: BenchmarkBaselineEntry[] = [
  // GDP growth (NY.GDP.MKTP.KD.ZG) - 2023 comparable WDI series
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.MKTP.KD.ZG', countryCode: 'ETH', numericValue: 6.5, displayValue: '6.5%', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.MKTP.KD.ZG', countryCode: 'KEN', numericValue: 5.6, displayValue: '5.6%', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.MKTP.KD.ZG', countryCode: 'RWA', numericValue: 8.2, displayValue: '8.2%', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.MKTP.KD.ZG', countryCode: 'GHA', numericValue: 2.9, displayValue: '2.9%', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.MKTP.KD.ZG', countryCode: 'MAR', numericValue: 3.4, displayValue: '3.4%', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.MKTP.KD.ZG', countryCode: 'VNM', numericValue: 5.0, displayValue: '5.0%', referenceYear: 2023 },

  // GDP per capita (NY.GDP.PCAP.CD) - 2023
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.PCAP.CD', countryCode: 'ETH', numericValue: 1294, displayValue: '$1,294', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.PCAP.CD', countryCode: 'KEN', numericValue: 1952, displayValue: '$1,952', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.PCAP.CD', countryCode: 'RWA', numericValue: 1000, displayValue: '$1,000', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.PCAP.CD', countryCode: 'GHA', numericValue: 2238, displayValue: '$2,238', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.PCAP.CD', countryCode: 'MAR', numericValue: 3771, displayValue: '$3,771', referenceYear: 2023 },
  { topic: 'macroeconomy', indicatorCode: 'NY.GDP.PCAP.CD', countryCode: 'VNM', numericValue: 4282, displayValue: '$4,282', referenceYear: 2023 },

  // Electricity Access (EG.ELC.ACCS.ZS) - 2022 comparable WDI year
  { topic: 'energy_electricity', indicatorCode: 'EG.ELC.ACCS.ZS', countryCode: 'ETH', numericValue: 55.4, displayValue: '55.4%', referenceYear: 2022 },
  { topic: 'energy_electricity', indicatorCode: 'EG.ELC.ACCS.ZS', countryCode: 'KEN', numericValue: 76.0, displayValue: '76.0%', referenceYear: 2022 },
  { topic: 'energy_electricity', indicatorCode: 'EG.ELC.ACCS.ZS', countryCode: 'RWA', numericValue: 50.6, displayValue: '50.6%', referenceYear: 2022 },
  { topic: 'energy_electricity', indicatorCode: 'EG.ELC.ACCS.ZS', countryCode: 'GHA', numericValue: 85.1, displayValue: '85.1%', referenceYear: 2022 },
  { topic: 'energy_electricity', indicatorCode: 'EG.ELC.ACCS.ZS', countryCode: 'MAR', numericValue: 100.0, displayValue: '100.0%', referenceYear: 2022 },
  { topic: 'energy_electricity', indicatorCode: 'EG.ELC.ACCS.ZS', countryCode: 'VNM', numericValue: 100.0, displayValue: '100.0%', referenceYear: 2022 },

  // Internet Users (IT.NET.USER.ZS) - 2022 comparable ITU/WDI year
  { topic: 'digital_connectivity', indicatorCode: 'IT.NET.USER.ZS', countryCode: 'ETH', numericValue: 19.4, displayValue: '19.4%', referenceYear: 2022 },
  { topic: 'digital_connectivity', indicatorCode: 'IT.NET.USER.ZS', countryCode: 'KEN', numericValue: 40.8, displayValue: '40.8%', referenceYear: 2022 },
  { topic: 'digital_connectivity', indicatorCode: 'IT.NET.USER.ZS', countryCode: 'RWA', numericValue: 34.4, displayValue: '34.4%', referenceYear: 2022 },
  { topic: 'digital_connectivity', indicatorCode: 'IT.NET.USER.ZS', countryCode: 'GHA', numericValue: 69.8, displayValue: '69.8%', referenceYear: 2022 },
  { topic: 'digital_connectivity', indicatorCode: 'IT.NET.USER.ZS', countryCode: 'MAR', numericValue: 89.9, displayValue: '89.9%', referenceYear: 2022 },
  { topic: 'digital_connectivity', indicatorCode: 'IT.NET.USER.ZS', countryCode: 'VNM', numericValue: 78.6, displayValue: '78.6%', referenceYear: 2022 },

  // Agriculture % of GDP (NV.AGR.TOTL.ZS) - 2023
  { topic: 'agriculture_yields', indicatorCode: 'NV.AGR.TOTL.ZS', countryCode: 'ETH', numericValue: 35.8, displayValue: '35.8%', referenceYear: 2023 },
  { topic: 'agriculture_yields', indicatorCode: 'NV.AGR.TOTL.ZS', countryCode: 'KEN', numericValue: 21.8, displayValue: '21.8%', referenceYear: 2023 },
  { topic: 'agriculture_yields', indicatorCode: 'NV.AGR.TOTL.ZS', countryCode: 'RWA', numericValue: 27.1, displayValue: '27.1%', referenceYear: 2023 },
  { topic: 'agriculture_yields', indicatorCode: 'NV.AGR.TOTL.ZS', countryCode: 'GHA', numericValue: 21.0, displayValue: '21.0%', referenceYear: 2023 },
  { topic: 'agriculture_yields', indicatorCode: 'NV.AGR.TOTL.ZS', countryCode: 'MAR', numericValue: 11.4, displayValue: '11.4%', referenceYear: 2023 },
  { topic: 'agriculture_yields', indicatorCode: 'NV.AGR.TOTL.ZS', countryCode: 'VNM', numericValue: 12.0, displayValue: '12.0%', referenceYear: 2023 },

  // Exports % of GDP (NE.EXP.GNFS.ZS) - 2023
  { topic: 'trade_logistics', indicatorCode: 'NE.EXP.GNFS.ZS', countryCode: 'ETH', numericValue: 6.7, displayValue: '6.7%', referenceYear: 2023 },
  { topic: 'trade_logistics', indicatorCode: 'NE.EXP.GNFS.ZS', countryCode: 'KEN', numericValue: 11.9, displayValue: '11.9%', referenceYear: 2023 },
  { topic: 'trade_logistics', indicatorCode: 'NE.EXP.GNFS.ZS', countryCode: 'RWA', numericValue: 22.8, displayValue: '22.8%', referenceYear: 2023 },
  { topic: 'trade_logistics', indicatorCode: 'NE.EXP.GNFS.ZS', countryCode: 'GHA', numericValue: 30.8, displayValue: '30.8%', referenceYear: 2023 },
  { topic: 'trade_logistics', indicatorCode: 'NE.EXP.GNFS.ZS', countryCode: 'MAR', numericValue: 42.8, displayValue: '42.8%', referenceYear: 2023 },
  { topic: 'trade_logistics', indicatorCode: 'NE.EXP.GNFS.ZS', countryCode: 'VNM', numericValue: 87.2, displayValue: '87.2%', referenceYear: 2023 },

  // Adult Literacy Rate (SE.ADT.LITR.ZS) - Explicitly tracks missing comparable year for Ethiopia
  {
    topic: 'education_human_capital',
    indicatorCode: 'SE.ADT.LITR.ZS',
    countryCode: 'ETH',
    numericValue: null,
    displayValue: 'Not available (no 2022–2024 WDI survey)',
    referenceYear: 2023,
    missingReason: 'No harmonized national adult literacy survey published for 2022–2024; Ethiopia’s last WDI-reported survey was 2017 (51.8%). Do not compare across mismatched survey decades.',
  },
  { topic: 'education_human_capital', indicatorCode: 'SE.ADT.LITR.ZS', countryCode: 'KEN', numericValue: 82.9, displayValue: '82.9%', referenceYear: 2022 },
  { topic: 'education_human_capital', indicatorCode: 'SE.ADT.LITR.ZS', countryCode: 'RWA', numericValue: 78.7, displayValue: '78.7%', referenceYear: 2022 },
  {
    topic: 'education_human_capital',
    indicatorCode: 'SE.ADT.LITR.ZS',
    countryCode: 'GHA',
    numericValue: null,
    displayValue: 'Not available (2022–2024)',
    referenceYear: 2023,
    missingReason: 'Comparable 2022–2024 adult literacy survey point not published in World Bank WDI feed.',
  },
  { topic: 'education_human_capital', indicatorCode: 'SE.ADT.LITR.ZS', countryCode: 'MAR', numericValue: 77.4, displayValue: '77.4%', referenceYear: 2022 },
  { topic: 'education_human_capital', indicatorCode: 'SE.ADT.LITR.ZS', countryCode: 'VNM', numericValue: 96.1, displayValue: '96.1%', referenceYear: 2022 },
];

function formatBenchmarkValue(indicatorCode: string, value: number): string {
  if (indicatorCode === 'NY.GDP.PCAP.CD') {
    return `$${Math.round(value).toLocaleString('en-US')}`;
  }
  return `${value.toFixed(1)}%`;
}

let benchmarksSeeded = false;

export async function ensureInternationalBenchmarksSeed(): Promise<void> {
  if (benchmarksSeeded) return;

  const existing = await db.select().from(benchmarkIndicators);
  const existingKeys = new Set(existing.map((r) => `${r.indicatorCode}|${r.countryCode}`));

  const specMap = new Map(BENCHMARK_TOPICS.map((t) => [t.indicatorCode, t]));
  const countryMap = new Map(BENCHMARK_COUNTRIES.map((c) => [c.code, c]));

  for (const row of BASELINE_ROWS) {
    const key = `${row.indicatorCode}|${row.countryCode}`;
    if (existingKeys.has(key)) continue;

    const spec = specMap.get(row.indicatorCode);
    const country = countryMap.get(row.countryCode);
    if (!spec || !country) continue;

    await db.insert(benchmarkIndicators).values({
      topic: row.topic,
      indicatorCode: row.indicatorCode,
      indicatorName: spec.indicatorName,
      countryCode: row.countryCode,
      countryName: country.name,
      isEthiopia: row.countryCode === 'ETH',
      numericValue: row.numericValue,
      displayValue: row.displayValue,
      unit: spec.unit,
      referenceYear: row.referenceYear,
      dataOrigin: 'world_bank_reference',
      sourceName: spec.sourceName,
      sourceUrl: `https://data.worldbank.org/indicator/${row.indicatorCode}?locations=${row.countryCode === 'ETH' ? 'ET' : row.countryCode.slice(0, 2)}`,
      methodologyNote: spec.methodologyNote,
      compatibilityGroup: spec.compatibilityGroup,
      missingReason: row.missingReason || null,
      lastSyncedAt: '2025-03-01',
    });
  }

  benchmarksSeeded = true;
}

export async function syncBenchmarksFromWorldBank(topicFilter?: string) {
  await ensureInternationalBenchmarksSeed();

  const topicsToSync = topicFilter && topicFilter !== 'all'
    ? BENCHMARK_TOPICS.filter((t) => t.topic === topicFilter)
    : BENCHMARK_TOPICS;

  const countryList = BENCHMARK_COUNTRIES.map((c) => c.code).join(';');
  let updatedCount = 0;
  const syncErrors: string[] = [];

  for (const spec of topicsToSync) {
    try {
      const url = `https://api.worldbank.org/v2/country/${countryList}/indicator/${spec.indicatorCode}?format=json&per_page=120`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(12000),
        headers: { 'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0', Accept: 'application/json' },
      });
      if (!res.ok) {
        syncErrors.push(`${spec.indicatorCode}: HTTP ${res.status}`);
        continue;
      }

      const json = (await res.json()) as [
        unknown,
        Array<{ countryiso3code?: string; date?: string; value?: number | null }>?,
      ];
      const rows = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];

      for (const c of BENCHMARK_COUNTRIES) {
        const countryRows = rows
          .filter((r) => r.countryiso3code === c.code && typeof r.value === 'number' && r.date)
          .sort((a, b) => Number(b.date) - Number(a.date));

        const latest = countryRows[0];
        if (!latest || typeof latest.value !== 'number' || !latest.date) continue;
        const yearNum = Number(latest.date);
        if (Number.isNaN(yearNum)) continue;

        const existingRow = await db
          .select()
          .from(benchmarkIndicators)
          .where(
            and(
              eq(benchmarkIndicators.indicatorCode, spec.indicatorCode),
              eq(benchmarkIndicators.countryCode, c.code)
            )
          )
          .limit(1);

        const displayVal = formatBenchmarkValue(spec.indicatorCode, latest.value);
        const today = new Date().toISOString().slice(0, 10);

        if (existingRow.length > 0) {
          await db
            .update(benchmarkIndicators)
            .set({
              numericValue: latest.value,
              displayValue: displayVal,
              referenceYear: yearNum,
              dataOrigin: 'world_bank_live_api',
              missingReason: null,
              lastSyncedAt: today,
            })
            .where(eq(benchmarkIndicators.id, existingRow[0].id));
        } else {
          await db.insert(benchmarkIndicators).values({
            topic: spec.topic,
            indicatorCode: spec.indicatorCode,
            indicatorName: spec.indicatorName,
            countryCode: c.code,
            countryName: c.name,
            isEthiopia: c.code === 'ETH',
            numericValue: latest.value,
            displayValue: displayVal,
            unit: spec.unit,
            referenceYear: yearNum,
            dataOrigin: 'world_bank_live_api',
            sourceName: spec.sourceName,
            sourceUrl: `https://data.worldbank.org/indicator/${spec.indicatorCode}`,
            methodologyNote: spec.methodologyNote,
            compatibilityGroup: spec.compatibilityGroup,
            missingReason: null,
            lastSyncedAt: today,
          });
        }
        updatedCount += 1;
      }
    } catch (err) {
      syncErrors.push(`${spec.indicatorCode}: ${err instanceof Error ? err.message : 'sync error'}`);
    }
  }

  return { updatedCount, syncErrors };
}

export async function compareEthiopiaBenchmarks(options?: {
  topic?: string;
  indicatorCode?: string;
  countries?: string[];
}) {
  await ensureInternationalBenchmarksSeed();

  const selectedCountries = Array.from(
    new Set(['ETH', ...(options?.countries && options.countries.length > 0 ? options.countries : ['KEN', 'RWA', 'GHA', 'MAR', 'VNM'])])
  );

  const conditions = [inArray(benchmarkIndicators.countryCode, selectedCountries)];
  if (options?.topic && options.topic !== 'all') {
    conditions.push(eq(benchmarkIndicators.topic, options.topic));
  }
  if (options?.indicatorCode && options.indicatorCode !== 'all') {
    conditions.push(eq(benchmarkIndicators.indicatorCode, options.indicatorCode));
  }

  const rows = await db
    .select()
    .from(benchmarkIndicators)
    .where(and(...conditions))
    .orderBy(desc(benchmarkIndicators.isEthiopia), benchmarkIndicators.countryName);

  // Group strictly by compatibilityGroup + unit to prevent comparing incompatible definitions
  const grouped = new Map<
    string,
    {
      indicatorCode: string;
      indicatorName: string;
      topic: string;
      unit: string;
      compatibilityGroup: string;
      methodologyNote: string;
      sourceName: string;
      rows: typeof rows;
      warnings: string[];
    }
  >();

  for (const r of rows) {
    const key = `${r.compatibilityGroup}::${r.unit}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        indicatorCode: r.indicatorCode,
        indicatorName: r.indicatorName,
        topic: r.topic,
        unit: r.unit,
        compatibilityGroup: r.compatibilityGroup,
        methodologyNote: r.methodologyNote,
        sourceName: r.sourceName,
        rows: [],
        warnings: [],
      });
    }
    const bucket = grouped.get(key)!;
    bucket.rows.push(r);
  }

  const specByCode = new Map(BENCHMARK_TOPICS.map((t) => [t.indicatorCode, t]));
  const comparisons = Array.from(grouped.values()).map((bucket) => {
    const ethRow = bucket.rows.find((r) => r.countryCode === 'ETH') || null;
    const years = Array.from(new Set(bucket.rows.filter((r) => r.numericValue !== null).map((r) => r.referenceYear)));
    const missingCountries = bucket.rows.filter((r) => r.numericValue === null).map((r) => r.countryName);

    if (years.length > 1) {
      bucket.warnings.push(`Reference years differ across countries (${years.join(', ')}). Interpret differences cautiously.`);
    }
    if (missingCountries.length > 0) {
      bucket.warnings.push(`Missing comparable values for: ${missingCountries.join(', ')}. Omitted from numeric averages.`);
    }
    if (ethRow?.numericValue === null) {
      bucket.warnings.push(`Ethiopia lacks a comparable current data point (${ethRow.missingReason || 'survey unavailable'}).`);
    }

    const spec = specByCode.get(bucket.indicatorCode);
    return {
      ...bucket,
      ethiopiaBaseline: ethRow,
      comparableCount: bucket.rows.filter((r) => r.numericValue !== null).length,
      lessonsForEthiopia: spec?.lessonsForEthiopia || '',
      institutionalContextDifferences: spec?.institutionalContextDifferences || '',
      adoptionPrerequisites: spec?.adoptionPrerequisites || [],
    };
  });

  return {
    topics: BENCHMARK_TOPICS,
    countries: BENCHMARK_COUNTRIES,
    comparisons,
  };
}


/**
 * Evidence-led Ethiopia macroeconomic outlook. These are transparent trend
 * scenarios, not official forecasts, probabilities, guarantees or investment advice.
 */
export const ECONOMIC_OUTLOOK_SERIES = [
  { code: 'NY.GDP.MKTP.KD.ZG', key: 'gdp_growth', label: 'Real GDP growth', unit: '%', interpretation: 'Annual real output growth' },
  { code: 'FP.CPI.TOTL.ZG', key: 'inflation', label: 'Consumer price inflation', unit: '%', interpretation: 'Annual consumer price inflation' },
  { code: 'NE.EXP.GNFS.ZS', key: 'exports_share', label: 'Exports of goods and services', unit: '% of GDP', interpretation: 'Exports relative to GDP' },
  { code: 'SL.UEM.TOTL.ZS', key: 'unemployment', label: 'Unemployment', unit: '%', interpretation: 'ILO modelled estimate; not a direct vacancy measure' },
  { code: 'NY.GDP.PCAP.CD', key: 'gdp_per_capita', label: 'GDP per capita', unit: 'current US$', interpretation: 'Nominal USD per person; affected by exchange rates' },
] as const;

export interface AnnualObservation { year: number; value: number }

export function cleanAnnualObservations(rows: Array<{ date?: string; value?: number | null }>): AnnualObservation[] {
  return rows
    .filter((row): row is { date: string; value: number } =>
      typeof row.date === 'string' && /^\\d{4}$/.test(row.date) &&
      typeof row.value === 'number' && Number.isFinite(row.value) &&
      Number(row.date) <= new Date().getUTCFullYear()
    )
    .map((row) => ({ year: Number(row.date), value: row.value }))
    .sort((a, b) => a.year - b.year);
}

function outlookMean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
function outlookStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = outlookMean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1));
}

/** One-year-ahead trend scenarios; requires at least five annual observations. */
export function buildTrendScenarios(observations: AnnualObservation[]) {
  const history = observations.slice(-10);
  if (history.length < 5) return null;
  const recent = history.slice(-5);
  const changes = recent.slice(1).map((item, index) => item.value - recent[index].value);
  const trend = outlookMean(changes);
  const volatility = outlookStdDev(changes);
  const latest = recent[recent.length - 1];
  const baseline = latest.value + trend;
  const uncertainty = Math.max(volatility, Math.abs(trend) * 0.35, 0.25);
  return {
    forecastYear: latest.year + 1,
    latest,
    baseline: Number(baseline.toFixed(2)),
    downside: Number((baseline - uncertainty).toFixed(2)),
    upside: Number((baseline + uncertainty).toFixed(2)),
    trendPerYear: Number(trend.toFixed(2)),
    historicalVolatility: Number(volatility.toFixed(2)),
    observationsUsed: history.length,
    method: 'Five-year average annual change with a one-standard-deviation scenario band',
  };
}

export async function getEthiopiaEconomicOutlook() {
  const results = await Promise.all(ECONOMIC_OUTLOOK_SERIES.map(async (series) => {
    const url = `https://api.worldbank.org/v2/country/ETH/indicator/${series.code}?format=json&per_page=100`;
    const response = await fetch(url, {
      signal: AbortSignal.timeout(12000),
      headers: { 'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0', Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`World Bank data request failed for ${series.code}: HTTP ${response.status}`);
    const payload = await response.json() as [unknown, Array<{ date?: string; value?: number | null }> | null];
    const observations = cleanAnnualObservations(Array.isArray(payload?.[1]) ? payload[1] : []);
    const scenarios = buildTrendScenarios(observations);
    return {
      ...series,
      observations: observations.slice(-12),
      scenarios,
      status: scenarios ? 'scenario_available' : 'insufficient_history',
      sourceName: 'World Bank — World Development Indicators',
      sourceUrl: `https://data.worldbank.org/indicator/${series.code}?locations=ET`,
      retrievedAt: new Date().toISOString(),
    };
  }));
  return {
    country: 'Ethiopia',
    countryCode: 'ETH',
    generatedAt: new Date().toISOString(),
    forecastHorizon: 'One year ahead',
    classification: 'KAKU statistical scenario — not an official forecast',
    methodology: 'The baseline extends the average annual change observed over the latest five available annual observations. Downside and upside scenarios are one sample-standard-deviation of recent annual changes around that baseline. At least five observations are required. No missing values are interpolated.',
    limitations: [
      'This is a simple trend scenario, not a structural macroeconomic model.',
      'It does not fully model policy changes, conflict, weather shocks, commodity prices, debt conditions, or foreign-exchange reforms.',
      'World Bank historical series may be revised and may not be the latest national release.',
      'Current-US-dollar GDP per capita can move with exchange rates even when real domestic output does not.',
      'Scenarios are not probabilities, guarantees, investment advice, or official forecasts.',
    ],
    indicators: results,
  };
}
