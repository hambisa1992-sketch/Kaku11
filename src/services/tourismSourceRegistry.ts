/**
 * KAKU Ethiopia — national tourism source registry.
 *
 * Registry entries are source-discovery metadata only. A registered portal is
 * not considered integrated, monitored, licensed for republication, or
 * independently verified. Promote an entry only after a documented connector,
 * access/rights review, successful collection, provenance checks and editorial
 * approval are in place.
 */
export type TourismSourceRecord = {
  id: string;
  group: string;
  name: string;
  publisher: string;
  jurisdiction: string;
  description: string;
  url: string;
  sourceType: 'national_tourism_portal' | 'regional_tourism_portal' | 'city_tourism_portal' | 'government_information' | 'protected_area_authority' | 'heritage_register';
  integrationStatus: 'discovery_only' | 'connector_configured' | 'collecting' | 'editorially_reviewed';
  contentRightsStatus: 'not_assessed';
  languages: string[];
};

export const NATIONAL_TOURISM_SOURCES: readonly TourismSourceRecord[] = [
  { id: 'visit-ethiopia', group: 'National tourism', name: 'Visit Ethiopia', publisher: 'Ethiopian national tourism portal', jurisdiction: 'National', description: 'National destination discovery, heritage, culture and visitor information.', url: 'https://www.visitethiopia.et/', sourceType: 'national_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'addis-ababa-tourism', group: 'City tourism', name: 'Addis Ababa Tourism', publisher: 'Addis Ababa Tourism Commission', jurisdiction: 'Addis Ababa', description: 'City attractions, museums, parks and visitor information.', url: 'https://aatc.gov.et/', sourceType: 'city_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'oromia-tourism-commission', group: 'Regional tourism', name: 'Oromia Tourism Commission', publisher: 'Oromia Tourism Commission', jurisdiction: 'Oromia', description: 'Regional destinations, nature, heritage and rural tourism discovery.', url: 'https://oromiatourismcommission.et/destinations/', sourceType: 'regional_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'south-ethiopia-tourism', group: 'Regional tourism', name: 'South Ethiopia Tourism Bureau', publisher: 'South Ethiopia Tourism Bureau', jurisdiction: 'South Ethiopia', description: 'Regional tourism information and destination leads.', url: 'https://setourismbureau.gov.et/', sourceType: 'regional_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'central-ethiopia-tourism', group: 'Regional tourism', name: 'Central Ethiopia Culture & Tourism Bureau', publisher: 'Central Ethiopia Culture & Tourism Bureau', jurisdiction: 'Central Ethiopia', description: 'Regional culture, heritage and destination information.', url: 'https://www.cerboct.gov.et/', sourceType: 'regional_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'bahir-dar-tourism', group: 'City tourism', name: 'Bahir Dar Tourism', publisher: 'Bahir Dar City Culture, Tourism and Sport', jurisdiction: 'Bahir Dar, Amhara', description: 'Local visitor information and attractions around Bahir Dar.', url: 'https://visitbahirdartourism.et/', sourceType: 'city_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'east-hararghe-tourism', group: 'Regional tourism', name: 'East Hararghe Culture & Tourism', publisher: 'East Hararghe Zone Culture & Tourism Office', jurisdiction: 'East Hararghe, Oromia', description: 'Local heritage and tourism information for East Hararghe.', url: 'https://www.ehzculture.gov.et/', sourceType: 'regional_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'southwest-ethiopia-regional-information', group: 'Regional information', name: 'Southwest Ethiopia Regional Communications', publisher: 'Southwest Ethiopia regional government communications', jurisdiction: 'Southwest Ethiopia', description: 'Regional government information and source leads for local destinations.', url: 'https://southwestcommunications.gov.et/', sourceType: 'government_information', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'visit-afar', group: 'Regional tourism', name: 'Visit Afar', publisher: 'Visit Afar portal', jurisdiction: 'Afar', description: 'Afar destinations, Danakil landscapes, heritage and regional visitor guidance.', url: 'https://visit-afar.com/', sourceType: 'regional_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'somali-region-tourism', group: 'Regional tourism', name: 'Somali Regional State Culture & Tourism Bureau', publisher: 'Somali Regional State Culture & Tourism Bureau', jurisdiction: 'Somali Region', description: 'Somali Region heritage, culture, tourism research and destination information.', url: 'https://srsboct.gov.et/', sourceType: 'regional_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'ethiopian-ministry-tourism', group: 'National institutions', name: 'Ethiopian Ministry of Tourism', publisher: 'Ministry of Tourism, Ethiopia', jurisdiction: 'National', description: 'National tourism policy, reports, institutions and official information.', url: 'https://mot.gov.et/', sourceType: 'government_information', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'regional-states-directory', group: 'Regional discovery', name: 'Government Communication Service · Regional States', publisher: 'Government Communication Service', jurisdiction: 'National / regional directory', description: 'Directory of regional government portals to discover additional local source publishers.', url: 'https://www.gcs.gov.et/en/regional-states/', sourceType: 'government_information', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'visit-oromia', group: 'Regional tourism', name: 'Visit Oromia', publisher: 'Visit Oromia', jurisdiction: 'Oromia', description: 'Oromia destination discovery and regional tourism information.', url: 'https://visitoromia.org/destinations', sourceType: 'regional_tourism_portal', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'ethiopian-wildlife-conservation-authority', group: 'Nature & protected areas', name: 'Ethiopian Wildlife Conservation Authority', publisher: 'Ethiopian Wildlife Conservation Authority', jurisdiction: 'National', description: 'Protected areas and wildlife conservation information.', url: 'https://ewca.gov.et/', sourceType: 'protected_area_authority', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
  { id: 'unesco-ethiopia-world-heritage', group: 'World heritage', name: 'UNESCO World Heritage Centre · Ethiopia', publisher: 'UNESCO World Heritage Centre', jurisdiction: 'International / Ethiopia', description: 'Internationally documented World Heritage properties and state-party records.', url: 'https://whc.unesco.org/en/statesparties/et', sourceType: 'heritage_register', integrationStatus: 'discovery_only', contentRightsStatus: 'not_assessed', languages: ['en'] },
] as const;

export function getTourismSourceRegistry() {
  const sources = NATIONAL_TOURISM_SOURCES.map((source) => ({ ...source }));
  return {
    sources,
    summary: {
      registered: sources.length,
      discoveryOnly: sources.filter((source) => source.integrationStatus === 'discovery_only').length,
      connectorConfigured: sources.filter((source) => source.integrationStatus === 'connector_configured').length,
      collecting: sources.filter((source) => source.integrationStatus === 'collecting').length,
      editoriallyReviewed: sources.filter((source) => source.integrationStatus === 'editorially_reviewed').length,
    },
    notice: 'Registry entries are discovery leads only. They do not confirm current reachability, automated ingestion, permission to republish content, partnership, endorsement or editorial verification.',
  };
}
