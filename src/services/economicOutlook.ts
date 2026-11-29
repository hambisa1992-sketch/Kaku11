/**
 * KAKU Economic Outlook
 *
 * A transparent, descriptive scenario model based on historical World Bank WDI
 * observations. It is NOT an official forecast or a causal macroeconomic model.
 * The three paths are sensitivity ranges around a recent-history baseline.
 */
export interface EconomicSeriesPoint {
  year: number;
  value: number;
}

export interface EconomicScenarioPoint {
  year: number;
  baseline: number;
  downside: number;
  upside: number;
}

export interface EconomicOutlookIndicator {
  code: string;
  label: string;
  unit: string;
  sourceName: string;
  sourceUrl: string;
  latestActual: EconomicSeriesPoint | null;
  history: EconomicSeriesPoint[];
  scenarios: EconomicScenarioPoint[];
  method: string;
  caveats: string[];
}

const WDI_SERIES = [
  {
    code: 'NY.GDP.MKTP.KD.ZG',
    label: 'Real GDP growth',
    unit: '% annual change',
    method: 'Mean annualized change across the latest five observations, with a volatility-based scenario band.',
  },
  {
    code: 'FP.CPI.TOTL.ZG',
    label: 'Consumer price inflation',
    unit: '% annual change',
    method: 'Mean annualized change across the latest five observations, with a volatility-based scenario band.',
  },
  {
    code: 'NE.EXP.GNFS.KD.ZG',
    label: 'Real exports growth',
    unit: '% annual change',
    method: 'Mean annualized change across the latest five observations, with a volatility-based scenario band.',
  },
] as const;

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - avg) ** 2)));
}

function linearSlope(points: EconomicSeriesPoint[]): number {
  if (points.length < 2) return 0;
  const xMean = mean(points.map((point) => point.year));
  const yMean = mean(points.map((point) => point.value));
  const numerator = points.reduce(
    (sum, point) => sum + (point.year - xMean) * (point.value - yMean),
    0
  );
  const denominator = points.reduce((sum, point) => sum + (point.year - xMean) ** 2, 0);
  return denominator ? numerator / denominator : 0;
}

export function buildEconomicScenarios(
  history: EconomicSeriesPoint[],
  horizon = 3
): EconomicScenarioPoint[] {
  const byYear = new Map<number, number>();
  for (const point of history) {
    if (
      Number.isInteger(point.year) &&
      point.year <= new Date().getUTCFullYear() &&
      Number.isFinite(point.value)
    ) byYear.set(point.year, point.value);
  }
  const clean = Array.from(byYear, ([year, value]) => ({ year, value }))
    .sort((a, b) => a.year - b.year)
    .slice(-15);
  if (clean.length < 6) return [];

  const recent = clean.slice(-5);
  // Annualize observed changes by the actual gap between reporting years.
  // Missing years are not fabricated or interpolated.
  const annualizedChanges = recent.slice(1).flatMap((point, index) => {
    const prior = recent[index];
    const elapsedYears = point.year - prior.year;
    return elapsedYears > 0 ? [(point.value - prior.value) / elapsedYears] : [];
  });
  if (annualizedChanges.length < 3) return [];
  const trend = mean(annualizedChanges);
  const volatility = standardDeviation(annualizedChanges);
  const latest = clean[clean.length - 1];
  const uncertainty = Math.max(volatility, Math.abs(trend) * 0.35, 0.25);
  return Array.from({ length: Math.max(1, Math.min(5, Math.floor(horizon))) }, (_, index) => {
    const step = index + 1;
    const baseline = latest.value + trend * step;
    const spread = uncertainty * Math.sqrt(step);
    return {
      year: latest.year + step,
      baseline: Number(baseline.toFixed(2)),
      downside: Number((baseline - spread).toFixed(2)),
      upside: Number((baseline + spread).toFixed(2)),
    };
  });
}

async function fetchWdiHistory(
  indicatorCode: string,
  startYear: number,
  endYear: number
): Promise<EconomicSeriesPoint[]> {
  const url = new URL(
    `https://api.worldbank.org/v2/country/ETH/indicator/${indicatorCode}`
  );
  url.searchParams.set('format', 'json');
  url.searchParams.set('date', `${startYear}:${endYear}`);
  url.searchParams.set('per_page', '100');

  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: {
      'User-Agent': 'KAKU-Ethiopia-Intelligence/1.0',
      Accept: 'application/json',
    },
  });
  if (!response.ok) throw new Error(`World Bank WDI returned HTTP ${response.status}`);

  const payload = (await response.json()) as [
    unknown,
    Array<{ date?: string; value?: number | null }>?
  ];
  const rows = Array.isArray(payload) && Array.isArray(payload[1]) ? payload[1] : [];
  return rows
    .filter((row) => row.date && /^\d{4}$/.test(row.date) && typeof row.value === 'number' && Number.isFinite(row.value))
    .map((row) => ({ year: Number(row.date), value: row.value as number }))
    .sort((a, b) => a.year - b.year);
}

export async function getEthiopiaEconomicOutlook(options?: {
  horizon?: number;
  endYear?: number;
}): Promise<{
  country: 'Ethiopia';
  generatedAt: string;
  source: string;
  outlookType: 'historical_scenario_analysis';
  horizonYears: number;
  indicators: EconomicOutlookIndicator[];
  methodology: string[];
  limitations: string[];
}> {
  const currentYear = new Date().getUTCFullYear();
  const endYear = Math.min(options?.endYear || currentYear - 1, currentYear - 1);
  const startYear = endYear - 19;
  const horizon = Math.max(1, Math.min(5, Math.floor(options?.horizon || 3)));

  const indicators = await Promise.all(
    WDI_SERIES.map(async (spec): Promise<EconomicOutlookIndicator> => {
      try {
        const history = await fetchWdiHistory(spec.code, startYear, endYear);
        return {
          ...spec,
          sourceName: 'World Bank — World Development Indicators',
          sourceUrl: `https://data.worldbank.org/indicator/${spec.code}?locations=ET`,
          latestActual: history.length ? history[history.length - 1] : null,
          history,
          scenarios: buildEconomicScenarios(history, horizon),
          caveats: history.length < 6
            ? ['Insufficient annual observations for a scenario range; no projection is shown.']
            : [
                'Scenario paths extrapolate recent historical behaviour; they are not official forecasts.',
                'The model does not explicitly estimate policy shocks, conflict, weather, commodity prices, FX reforms or global demand.',
              ],
        };
      } catch (error) {
        return {
          ...spec,
          sourceName: 'World Bank — World Development Indicators',
          sourceUrl: `https://data.worldbank.org/indicator/${spec.code}?locations=ET`,
          latestActual: null,
          history: [],
          scenarios: [],
          caveats: [error instanceof Error ? error.message : 'Historical series could not be retrieved.'],
        };
      }
    })
  );

  return {
    country: 'Ethiopia',
    generatedAt: new Date().toISOString(),
    source: 'World Bank — World Development Indicators API',
    outlookType: 'historical_scenario_analysis',
    horizonYears: horizon,
    indicators,
    methodology: [
      'Use annual historical WDI observations for Ethiopia, with up to 20 years retrieved.',
      'Calculate annualized changes between the latest five valid observations using their actual reporting-year gaps.',
      'Extend the mean annualized change from the latest actual observation to form the baseline scenario.',
      'Construct downside/upside sensitivity paths using the standard deviation of annualized changes and a square-root horizon adjustment. Missing years are not interpolated.',
    ],
    limitations: [
      'This is an exploratory statistical scenario tool, not a structural macroeconomic model or a professional consensus forecast.',
      'Historical relationships may break after policy changes, conflict, drought, commodity shocks, external financing changes or statistical rebasing.',
      'World Bank observations can be revised; the latest available observation may lag the current year.',
      'The scenario range is not a probability interval and should not be interpreted as a confidence interval.',
      'Use current official Ethiopian Statistics Service, National Bank of Ethiopia, Ministry of Finance and IMF publications alongside this analysis.',
    ],
  };
}
