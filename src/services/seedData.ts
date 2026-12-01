/**
 * National factual content is never seeded from application code.
 *
 * Sources and factual records must enter through authorized source collection,
 * approved contributions, APIs, or reviewed imports. Existing database records
 * are intentionally preserved; this module no longer inserts or overwrites
 * national facts, indicators, projects, destinations, entities, or businesses.
 *
 * Empty databases therefore remain empty until real evidence is ingested.
 */
export async function ensureInitialSeed(): Promise<void> {
  // Deliberately no-op. Empty/unknown states are valid product states.
}

export async function upsertSourceRegistry(): Promise<Map<string, number>> {
  // Source registrations are operational data and must be managed dynamically.
  return new Map<string, number>();
}
