/**
 * Maps database-registered source rows into the Tourism Explorer contract.
 * No institution names, source URLs, or factual records are embedded here.
 */
type RegisteredSource = {
  id: number; name: string; publisher: string; country: string; category: string;
  feedUrl: string; sourceType: string; language: string; accessNotes: string; healthStatus: string;
};

export function getTourismSourceRegistry(records: RegisteredSource[]) {
  const sources = records.map((record) => ({
    id: String(record.id),
    group: record.category,
    name: record.name,
    publisher: record.publisher,
    jurisdiction: record.country,
    description: record.accessNotes,
    url: record.feedUrl,
    sourceType: record.sourceType,
    integrationStatus: record.healthStatus === 'active_collecting' ? 'collecting'
      : record.healthStatus === 'awaiting_credentials' ? 'awaiting_credentials'
      : record.healthStatus === 'temporarily_failing' ? 'temporarily_failing'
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
    notice: 'Source registration does not establish content reuse rights, endorsement or independent verification.',
  };
}
