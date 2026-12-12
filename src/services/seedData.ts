/**
 * National factual content is never seeded from application code.
 *
 * Sources and factual records must enter through authorized source collection,
 * approved contributions, APIs, or reviewed imports. Existing database records
 * are intentionally preserved; this module no longer inserts or overwrites
 * national facts, indicators, projects, destinations, entities, or businesses.
 *
 * Empty factual stores remain empty until real evidence is ingested; source endpoints are registered separately.
 */
import { ensureNationalSourceRegistry } from './nationalSourceRegistry.ts';

let sourceRegistryInitialization: Promise<number> | null = null;

export async function ensureInitialSeed(): Promise<void> {
  // Do not seed national facts. Register only the source endpoints and adapters
  // needed to begin evidence collection; all collected records remain unverified.
  if (!sourceRegistryInitialization) {
    sourceRegistryInitialization = ensureNationalSourceRegistry().catch((error) => {
      sourceRegistryInitialization = null;
      throw error;
    });
  }
  await sourceRegistryInitialization;
}

export async function upsertSourceRegistry(): Promise<Map<string, number>> {
  // Source registrations are operational data and must be managed dynamically.
  return new Map<string, number>();
}
