/**
 * Converts database-registered source records into the Tourism Explorer contract.
 * The database is the only source of registry entries; this module contains no
 * institution names, URLs, geographic claims or synthetic registry records.
 */
export type TourismSourceRecord = {
  id: string;
  group: string;
  name: string;
  publisher: string;
  jurisdiction: string;
  description: string;
  url: string;
  sourceType: string;
  integrationStatus: string;
  contentRightsStatus: 'not_assessed';
  languages: string[];
};

type RegisteredSource = {
  id: number;
  name: string;
  publisher: string;
  country: string;
  category: string;
  feedUrl: string;
  sourceType: string;
  language: string;
  accessNotes: string;
  healthStatus: string;
};

export function getTourismSourceRegistry(records: RegisteredSource[]) {
  const sources: TourismSourceRecord[] = records.map((record) => ({
    id: String(record.id),
    group: record.category,
    name: record.name,
    publisher: record.publisher,
    jurisdiction: record.country,
    description: record.accessNotes,
    url: record.feedUrl,
    sourceType: record.sourceType,
    integrationStatus: record.healthStatus === 'active_collecting'
      ? 'collecting'
      : record.healthStatus === 'awaiting_credentials'
        ? 'awaiting_credentials'
        : record.healthStatus === 'temporarily_failing'
          ? 'temporarily_failing'
          : 'discovery_only',
    contentRightsStatus: 'not_assessed',
    languages: [record.language],
  }));
  return {
    sources,
    summary: {
      registered: sources.length,
      discoveryOnly: sources.filter((source) => source.integrationStatus === 'discovery_only').length,
      connectorConfigured: sources.filter((source) => source.integrationStatus === 'connector_configured').length,
      collecting: sources.filter((source) => source.integrationStatus === 'collecting').length,
      editoriallyReviewed: 0,
    },
    notice: 'Sources are database-registered discovery and collection records. Content rights remain unassessed unless separately documented; registration does not imply endorsement or editorial verification.',
  };
}
