export type VerificationStatus =
  | 'VERIFIED'
  | 'CORROBORATED'
  | 'PUBLISHED'
  | 'PENDING'
  | 'DISPUTED'
  | 'OUTDATED'
  | 'UNVERIFIED';

export type KnowledgeDomain =
  | 'discovery'
  | 'economy'
  | 'business'
  | 'investment'
  | 'tourism'
  | 'education'
  | 'health'
  | 'living'
  | 'news'
  | 'infrastructure'
  | 'government'
  | 'agriculture';

export interface KnowledgeRecordItem {
  id: number;
  slug: string;
  title: string;
  summary: string;
  content?: string;
  domain: KnowledgeDomain | string;
  recordType: string;
  verificationStatus: VerificationStatus | string;
  reviewStatus?: string;
  dataOrigin?: string;
  isSeedData?: boolean;
  language?: string;
  region: string | null;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  reportingPeriod: string | null;
  geographicCoverage?: string | null;
  entities?: {
    organizations?: string[];
    locations?: string[];
    projects?: string[];
    topics?: string[];
  } | null;
}

export interface ClaimEvidenceItem {
  id: number;
  knowledgeRecordId: number;
  claim: string;
  stance: string;
  sourcePublisher: string;
  sourceUrl: string;
  excerpt: string;
  publishedDate: string;
  verifiedDate: string | null;
  confidenceStatus: string;
}

export interface EconomicIndicatorItem {
  id: number;
  code: string;
  label: string;
  value: string;
  unit: string;
  reportingPeriod: string;
  sourceName: string;
  sourceUrl: string;
  updatedDate: string;
  verificationStatus: string;
  dataOrigin?: string;
  category: string;
  notes: string | null;
}

export interface NationalProjectItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  sector: string;
  region: string;
  locationName: string;
  latitude: number;
  longitude: number;
  responsibleOrg: string;
  announcedDate: string;
  estimatedInvestment: string | null;
  fundingInfo: string | null;
  status: string;
  completionSummary: string | null;
  expectedBenefits: string;
  verificationStatus: string;
  dataOrigin?: string;
  disputeNotes: string | null;
  milestones: Array<{ date: string; title: string; status: string; sourceUrl?: string }> | null;
  supportingSources: Array<{ name: string; url: string; publishedDate: string }> | null;
  lastVerifiedAt: string;
  targets?: string | null;
  reportedOutcomes?: string | null;
  verifiedResults?: string | null;
  policyAlignment?: string | null;
  changeSummary?: string | null;
  historyCount?: number;
}

export interface MapMarkerItem {
  id: string;
  name: string;
  category: string;
  sector: string;
  status: string;
  region: string;
  latitude: number;
  longitude: number;
  summary: string;
  sourceName: string;
  sourceUrl: string | null;
  verificationStatus: string;
}

export interface SourceRegistryItem {
  id: number;
  name: string;
  domain: string;
  feedUrl: string;
  category: string;
  country: string;
  language: string;
  publisher: string;
  sourceType: string;
  reliabilityScore: number;
  reliabilityTier: string;
  integrationMethod: string;
  accessNotes: string;
  collectionFrequencyMinutes: number;
  isActive: boolean;
  healthStatus: string;
  requiresAuth: boolean;
  consecutiveFailures: number;
  totalRecordsCollected: number;
  lastSuccessfulCollection: string | null;
  lastFailureAt: string | null;
  nextRunAt: string | null;
  lastError: string | null;
}

export interface SourceHealthSummary {
  active_collecting: number;
  temporarily_failing: number;
  registered_unintegrated: number;
  awaiting_credentials: number;
  disabled: number;
  total: number;
}

export interface IngestionJobItem {
  id: number;
  sourceId: number | null;
  jobType: string;
  status: string;
  retryCount: number;
  itemsFetched: number;
  itemsInserted: number;
  duplicatesSkipped: number;
  errorMessage: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface CommercialTierItem {
  code: string;
  name: string;
  audience: string;
  status: string;
  monthlyLimit: string;
  features: string[];
}

export interface AiGraphRelationship {
  fromName: string;
  fromDomain: string;
  relationType: string;
  toName: string;
  toDomain: string;
  evidenceSummary: string;
}

export interface AiResearchResult {
  answer: string;
  language: 'en' | 'am' | 'om';
  domainDetected: string;
  confidenceLabel: VerificationStatus;
  answerClassification?:
    | 'verified_fact'
    | 'official_announcement'
    | 'reported_information'
    | 'mixed_evidence'
    | 'disputed'
    | 'insufficient_data';
  missingInformationNote?: string | null;
  responsibleInstitutions?: string[];
  evidenceTypeBreakdown?: Record<string, number>;
  contradictionsOrGaps: string | null;
  nextSteps: string[];
  clarifyingQuestion: string | null;
  citations: Array<{
    title: string;
    sourceName: string;
    url: string;
    publishedAt: string;
    verificationStatus: string;
  }>;
  matchedEntities?: Array<{
    name: string;
    slug: string;
    entityType: string;
    primaryDomain: string;
  }>;
  graphRelationships?: AiGraphRelationship[];
  usedWebGrounding: boolean;
  providerModel: string;
  latencyMs: number;
  evidenceMatchedCount: number;
  epistemicBreakdown?: {
    documentedFacts: string[];
    evidenceBasedInferences: string[];
    aiHypotheses: string[];
    missingInformation: string[];
  };
  governanceNotice?: string;
}

export interface EntityAliasItem {
  id: number;
  alias: string;
  language: string;
  aliasType: string;
}

export interface EntitySummaryItem {
  id: number;
  canonicalId: string;
  slug: string;
  name: string;
  entityType: string;
  primaryDomain: string;
  domains: string[];
  summary: string;
  region: string | null;
  officialUrl: string | null;
  verificationStatus: string;
  aliases: EntityAliasItem[];
  connectionsCount: number;
  evidenceCount: number;
}

export interface EntityDetailPayload {
  entity: EntitySummaryItem & { description: string };
  aliases: EntityAliasItem[];
  locations: Array<{
    id: number;
    region: string;
    zone: string | null;
    cityTown: string | null;
    latitude: number | null;
    longitude: number | null;
    locationRole: string;
  }>;
  connections: Array<{
    id: number;
    direction: 'outgoing' | 'incoming';
    relationType: string;
    evidenceSummary: string;
    sourceUrl: string | null;
    verificationStatus: string;
    peerEntity: {
      id: number;
      slug: string;
      name: string;
      entityType: string;
      primaryDomain: string;
    } | null;
  }>;
  linkedRecords: KnowledgeRecordItem[];
  linkedProjects: NationalProjectItem[];
  linkedIndicators: EconomicIndicatorItem[];
}

export interface CorroborationClusterItem {
  claimKey: string;
  claim: string;
  verdict: VerificationStatus;
  totalArticles: number;
  independentOriginCount: number;
  echoDuplicatesDetected: number;
  officialSourcesCount: number;
  independentSourcesCount: number;
  hasConflict: boolean;
  isOutdated: boolean;
  requiresHumanReview: boolean;
  humanReviewed: boolean;
  latestPublishedDate: string;
  oldestPublishedDate: string;
  explanation: string;
  evidenceItems: Array<{
    claim: string;
    stance: string;
    sourcePublisher: string;
    sourceCategory: string;
    sourceUrl: string;
    excerpt: string;
    publishedDate: string;
    humanReviewedBy?: string | null;
  }>;
}

export interface CommercialListingItem {
  id: number;
  slug: string;
  name: string;
  listingType: string;
  tierRequired: string;
  sector: string;
  region: string;
  summary: string;
  websiteUrl: string | null;
  isSponsored: boolean;
  disclosureLabel: string | null;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  tier: string;
  dailyQueryLimit: number;
  queriesUsedToday: number;
}

export interface DomainDefinitionItem {
  id: string;
  label: string;
  subtitle: string;
  overview: string;
  highlights: string[];
  categories: Array<{ id: string; label: string }>;
  suggestedPrompts: string[];
  disclaimer?: string;
}

export interface EthiopiaRegionItem {
  id: number;
  slug: string;
  name: string;
  localNames: { am?: string; om?: string; other?: string } | null;
  capital: string;
  status: 'regional_state' | 'chartered_city' | string;
  majorZones: string[];
  majorTowns: string[];
  languagesSpoken: string[];
  communities: string[];
  geographySummary: string;
  economyHighlights: string;
  agricultureHighlights: string;
  tourismHighlights: string;
  educationHighlights: string;
  coverageStatus: 'well_covered' | 'partial' | 'limited' | string;
  dataGapsNote: string;
  latitude: number;
  longitude: number;
  sourceName: string;
  sourceUrl: string;
  sourcePublishedAt?: string | null;
  geographicScope?: string | null;
  lastVerifiedAt: string;
}

export interface DomainProfileDetails {
  historicalSignificance?: string;
  culturalSignificance?: string;
  naturalAttractions?: string[];
  thingsToDo?: string[];
  nearbyDestinations?: string[];
  transportAccess?: string;
  accommodationNote?: string;
  bestSeason?: string;
  travelAdvisory?: string;
  languageFamily?: string;
  writingSystem?: string;
  regionalUse?: string;
  officialWebsite?: string;
  keyPrograms?: string[];
  sectorScope?: string;
  regulatoryBasis?: string;
  dataAvailabilityNote?: string;
}

export interface DomainProfileItem {
  id: number;
  slug: string;
  domain: string;
  category: string;
  subcategory: string;
  title: string;
  alternativeNames: string[];
  region: string;
  zoneOrCity: string | null;
  latitude: number | null;
  longitude: number | null;
  summary: string;
  details: DomainProfileDetails | null;
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
  dataOrigin: string;
  linkedEntityId: number | null;
  lastVerifiedAt: string;
}

export interface DomainIntelligenceBundle {
  definition: DomainDefinitionItem;
  profiles: DomainProfileItem[];
  records: KnowledgeRecordItem[];
  entities: Array<{
    id: number;
    canonicalId: string;
    slug: string;
    name: string;
    entityType: string;
    primaryDomain: string;
    domains: string[];
    summary: string;
    region: string | null;
    officialUrl: string | null;
    verificationStatus: string;
  }>;
  indicators: EconomicIndicatorItem[];
  projects: NationalProjectItem[];
  mapMarkers: MapMarkerItem[];
  regions: EthiopiaRegionItem[];
  commercialListings: CommercialListingItem[];
  sourcesCount: number;
  liveRecordsCount: number;
}

export interface CommunitySubmissionItem {
  id: number;
  submissionType: string;
  domain: string;
  region: string;
  title: string;
  organizationName: string | null;
  summary: string;
  sourceUrl: string | null;
  sourcePublisher: string | null;
  sourcePublishedAt: string | null;
  geographicScope: string | null;
  submitterName: string;
  submitterEmail: string;
  status: string;
  reviewerNotes: string | null;
  reviewedBy: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface NationalMemoryRecordItem {
  id: number;
  slug: string;
  title: string;
  summary: string;
  domain: string;
  recordType: string;
  verificationStatus: string;
  evidenceClassification: string;
  implementationStatus: string | null;
  dataOrigin: string;
  region: string | null;
  geographicCoverage: string | null;
  issuingInstitution: string | null;
  sourceName: string;
  sourceUrl: string;
  sourceReliabilityScore: number;
  publishedAt: string;
  eventDate: string | null;
  versionNumber: number;
  retentionPolicy: string;
  accessScope: string;
}

export interface NationalMemoryVersionItem {
  id: number;
  knowledgeRecordId: number;
  versionNumber: number;
  title: string;
  summary: string;
  verificationStatus: string;
  evidenceClassification: string;
  implementationStatus: string | null;
  publishedAt: string;
  eventDate: string | null;
  changeType: string;
  changeReason: string;
  changedBy: string;
  createdAt: string;
}

export interface NationalCoverageReport {
  generatedAt: string;
  nonExistencePrinciple: string;
  summary: {
    regionsTracked: number;
    regionsNotAssessed: number | null;
    sectorsTracked: number;
    federalInstitutionsTracked: number;
    totalPublishedRecords: number;
    totalDisputedRecords: number;
    totalAssetsTracked: number;
    totalCitiesStructured: number;
  };
  regionCoverage: Array<{
    slug: string;
    name: string;
    capital: string;
    status: string;
    computedConfidence: 'not_assessed';
    counts: {
      knowledgeRecords: number;
      domainProfiles: number;
      nationalProjects: number;
      nationalAssets: number;
      cityProfiles: number;
      businesses: number;
      verifiedOrCorroborated: number;
      disputed: number;
      outdatedOrOlderThan1Yr: number;
    };
    lastUpdatedAt: string;
    missingDataSignals: string[];
  }>;
  sectorCoverage: Array<{
    sectorId: string;
    label: string;
    confidence: 'high' | 'moderate' | 'partial' | 'sparse';
    counts: {
      knowledgeRecords: number;
      domainProfiles: number;
      entities: number;
      nationalProjects: number;
      nationalAssets: number;
      verifiedOrCorroborated: number;
      disputed: number;
    };
    lastUpdatedAt: string | null;
    missingSignals: string[];
  }>;
  federalInstitutions: Array<{
    slug: string;
    name: string;
    primaryDomain: string;
    verificationStatus: string;
    officialUrl: string | null;
    linkedRecordsCount: number;
    coverageConfidence: string;
  }>;
}

export interface CityMilestoneItem {
  id: number;
  entityId: number;
  sector: string;
  title: string;
  historicalBaseline: string;
  baselineDate: string;
  currentState: string;
  currentDate: string;
  changeStatus: string;
  comparisonNote: string;
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
}

export interface CityDirectoryItem {
  id: number;
  entityId: number;
  canonicalId: string;
  slug: string;
  name: string;
  regionName: string;
  cityTier: string;
  elevationMeters: number | null;
  populationCensus2007: number | null;
  populationReferenceNote: string;
  economicBase: string;
  infrastructureProfile: string;
  educationHealthProfile: string;
  tourismProfile: string;
  dataCoverageStatus: string;
  missingDataNote: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
  aliases: string[];
  latitude: number | null;
  longitude: number | null;
  milestonesCount: number;
  milestones: CityMilestoneItem[];
}

export interface NationalAssetItem {
  id: number;
  slug: string;
  name: string;
  assetCategory: string;
  operationalStatus: 'operational' | 'under_construction' | 'planned' | 'proposed' | 'potential_opportunity';
  region: string;
  locationName: string;
  latitude: number | null;
  longitude: number | null;
  capacityOrScale: string;
  responsibleInstitution: string;
  summary: string;
  verificationStatus: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
  dataGapsNote: string;
}

export interface BenchmarkComparisonGroup {
  indicatorCode: string;
  indicatorName: string;
  topic: string;
  unit: string;
  compatibilityGroup: string;
  methodologyNote: string;
  sourceName: string;
  warnings: string[];
  comparableCount: number;
  lessonsForEthiopia?: string;
  institutionalContextDifferences?: string;
  adoptionPrerequisites?: string[];
  rows: Array<{
    id: number;
    countryCode: string;
    countryName: string;
    isEthiopia: boolean;
    numericValue: number | null;
    displayValue: string;
    unit: string;
    referenceYear: number;
    dataOrigin: string;
    sourceUrl: string;
    missingReason: string | null;
    lastSyncedAt: string;
  }>;
}

export interface NationalProjectHistoryItem {
  id: number;
  projectId: number;
  previousStatus: string | null;
  newStatus: string;
  verificationStatus: string;
  completionSummary: string | null;
  reportedOutcomes: string | null;
  verifiedResults: string | null;
  changeReason: string;
  changedBy: string;
  sourceUrl: string | null;
  recordedAt: string;
}

export interface ObservatoryProjectItem extends NationalProjectItem {
  historyCount: number;
  recentHistory?: NationalProjectHistoryItem[];
}

export interface JobsSkillsItem {
  id: number;
  slug: string;
  title: string;
  sector: string;
  region: string;
  recordKind: string;
  employerDemandLevel: string;
  skillsRequired: string[];
  trainingProvider: string;
  credentialLevel: string;
  summary: string;
  regionalEmploymentNote: string;
  missingVacancyDataNote: string;
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
  dataOrigin: string;
  lastVerifiedAt: string;
}

export interface PublicServiceItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  responsibleInstitution: string;
  officialChannel: string;
  officialUrl: string;
  eligibility: string;
  requiredDocuments: string[];
  processSteps: string[];
  applicableFees: string;
  geographicAvailability: string;
  onlineAvailability: string;
  mesobDisclaimer: string;
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
  lastVerifiedAt: string;
}

export interface ClimateResilienceItem {
  id: number;
  slug: string;
  title: string;
  hazardOrDomain: string;
  region: string;
  severityOrTrend: string;
  observationPeriod: string;
  summary: string;
  agriculturalImpact: string;
  resilienceProjectStatus: string;
  responsibleInstitution: string;
  emergencyDisclaimer: string;
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
  missingDataNote: string;
  lastVerifiedAt: string;
}

export interface MarketPriceItem {
  id: number;
  itemName: string;
  category: string;
  region: string;
  priceValue: number;
  currency: string;
  unit: string;
  sourceType: string;
  sourceName: string;
  sourceUrl: string;
  observedDate: string;
  evidenceNotes: string;
  collectionMethod?: string | null;
  sampleSize?: string | null;
  priceScope?: string | null;
  isRepresentativeNationalAverage?: boolean;
  regionalComparisonNote?: string | null;
}

export interface OpportunityGraphPayload {
  summary: {
    totalNodes: number;
    totalEdges: number;
    challengesCount: number;
    assetsCount: number;
    skillsCount: number;
    opportunitiesCount: number;
  };
  nodes: Array<{
    id: number;
    canonicalId: string;
    slug: string;
    name: string;
    entityType: string;
    primaryDomain: string;
    region: string | null;
    summary: string;
    verificationStatus: string;
  }>;
  edges: Array<{
    id: number;
    fromId: number;
    fromName: string;
    fromType: string;
    relationType: string;
    toId: number;
    toName: string;
    toType: string;
    evidenceSummary: string;
    verificationStatus: string;
  }>;
  epistemicSynthesis: {
    documentedFacts: string[];
    evidenceBasedInferences: string[];
    aiHypotheses: string[];
    missingInformation: string[];
  };
  governanceGuardrail: string;
}


