import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { benchmarkIndicators, economicIndicatorHistory } from '../db/schema.ts';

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

function formatBenchmarkValue(indicatorCode: string, value: number): string {
  if (indicatorCode === 'NY.GDP.PCAP.CD') {
    return `${Math.round(value).toLocaleString('en-US')}`;
  }
  return `${value.toFixed(1)}%`;
}

export async function syncBenchmarksFromWorldBank(topicFilter?: string) {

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
          const previous = existingRow[0];
          await db.insert(economicIndicatorHistory).values({
            indicatorCode: `benchmark:${previous.indicatorCode}:${previous.countryCode}`,
            snapshot: previous as unknown as Record<string, unknown>,
            sourcePublisher: previous.sourceName,
            sourceUrl: previous.sourceUrl,
            sourcePublishedAt: null,
            geographicScope: previous.countryName,
            changeReason: 'Previous cross-country benchmark observation archived before a new World Bank API sync.',
          });
          await db
            .update(benchmarkIndicators)
            .set({
              numericValue: latest.value,
              displayValue: displayVal,
              referenceYear: yearNum,
              dataOrigin: 'world_bank_live_api',
              verificationStatus: 'VERIFIED',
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
            verificationStatus: 'VERIFIED',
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

  const selectedCountries = Array.from(
    new Set(['ETH', ...(options?.countries && options.countries.length > 0 ? options.countries : ['KEN', 'RWA', 'GHA', 'MAR', 'VNM'])])
  );

  const conditions = [inArray(benchmarkIndicators.countryCode, selectedCountries), eq(benchmarkIndicators.verificationStatus, 'VERIFIED')];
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
