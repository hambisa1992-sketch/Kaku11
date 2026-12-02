import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('public'),
  tier: text('tier').notNull().default('KAKU_PUBLIC'),
  dailyQueryLimit: integer('daily_query_limit').notNull().default(25),
  queriesUsedToday: integer('queries_used_today').notNull().default(0),
  lastQueryDate: text('last_query_date'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const sources = pgTable('sources', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  domain: text('domain').notNull().unique(),
  feedUrl: text('feed_url').notNull(),
  category: text('category').notNull(),
  country: text('country').notNull(),
  language: text('language').notNull().default('en'),
  publisher: text('publisher').notNull(),
  sourceType: text('source_type').notNull(),
  reliabilityScore: integer('reliability_score'),
  reliabilityTier: text('reliability_tier').notNull().default('not_assessed'),
  integrationMethod: text('integration_method').notNull(),
  accessNotes: text('access_notes').notNull(),
  collectionFrequencyMinutes: integer('collection_frequency_minutes').notNull().default(360),
  isActive: boolean('is_active').notNull().default(true),
  healthStatus: text('health_status').notNull().default('registered_unintegrated'),
  requiresAuth: boolean('requires_auth').notNull().default(false),
  consecutiveFailures: integer('consecutive_failures').notNull().default(0),
  totalRecordsCollected: integer('total_records_collected').notNull().default(0),
  lastSuccessfulCollection: timestamp('last_successful_collection'),
  lastFailureAt: timestamp('last_failure_at'),
  nextRunAt: timestamp('next_run_at'),
  lastError: text('last_error'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const ingestionJobs = pgTable('ingestion_jobs', {
  id: serial('id').primaryKey(),
  sourceId: integer('source_id').references(() => sources.id, { onDelete: 'cascade' }),
  jobType: text('job_type').notNull(),
  status: text('status').notNull(),
  retryCount: integer('retry_count').notNull().default(0),
  itemsFetched: integer('items_fetched').notNull().default(0),
  itemsInserted: integer('items_inserted').notNull().default(0),
  duplicatesSkipped: integer('duplicates_skipped').notNull().default(0),
  errorMessage: text('error_message'),
  details: jsonb('details').$type<Record<string, unknown>>(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

export const knowledgeRecords = pgTable('knowledge_records', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  content: text('content').notNull(),
  domain: text('domain').notNull(),
  recordType: text('record_type').notNull().default('briefing'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  reviewStatus: text('review_status').notNull().default('pending_review'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  isSeedData: boolean('is_seed_data').notNull().default(false),
  language: text('language').notNull().default('en'),
  region: text('region'),
  sourceId: integer('source_id').references(() => sources.id, { onDelete: 'set null' }),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  contentHash: text('content_hash').notNull(),
  publishedAt: text('published_at').notNull(),
  collectedAt: timestamp('collected_at').defaultNow().notNull(),
  verifiedAt: timestamp('verified_at'),
  reportingPeriod: text('reporting_period'),
  eventDate: text('event_date'),
  issuingInstitution: text('issuing_institution'),
  evidenceClassification: text('evidence_classification').notNull().default('unverified_claim'),
  implementationStatus: text('implementation_status'),
  geographicCoverage: text('geographic_coverage'),
  sourceReliabilityScore: integer('source_reliability_score'),
  retentionPolicy: text('retention_policy').notNull().default('permanent_national_archive'),
  accessScope: text('access_scope').notNull().default('editorial_review'),
  versionNumber: integer('version_number').notNull().default(1),
  entities: jsonb('entities').$type<{
    organizations?: string[];
    locations?: string[];
    projects?: string[];
    topics?: string[];
  }>(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  embedding: jsonb('embedding').$type<number[]>(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const knowledgeRecordVersions = pgTable('knowledge_record_versions', {
  id: serial('id').primaryKey(),
  knowledgeRecordId: integer('knowledge_record_id')
    .references(() => knowledgeRecords.id, { onDelete: 'cascade' })
    .notNull(),
  versionNumber: integer('version_number').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  content: text('content').notNull(),
  verificationStatus: text('verification_status').notNull(),
  evidenceClassification: text('evidence_classification').notNull(),
  implementationStatus: text('implementation_status'),
  publishedAt: text('published_at').notNull(),
  eventDate: text('event_date'),
  changeType: text('change_type').notNull().default('initial_capture'),
  changeReason: text('change_reason').notNull(),
  changedBy: text('changed_by').notNull().default('system'),
  sourceUrl: text('source_url').notNull(),
  sourcePublisher: text('source_publisher'),
  geographicCoverage: text('geographic_coverage'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const claimEvidence = pgTable('claim_evidence', {
  id: serial('id').primaryKey(),
  knowledgeRecordId: integer('knowledge_record_id')
    .references(() => knowledgeRecords.id, { onDelete: 'cascade' })
    .notNull(),
  claimKey: text('claim_key'),
  claim: text('claim').notNull(),
  stance: text('stance').notNull().default('supports'),
  sourcePublisher: text('source_publisher').notNull(),
  sourceCategory: text('source_category').notNull().default('independent_ethiopian'),
  originEventSignature: text('origin_event_signature'),
  sourceUrl: text('source_url').notNull(),
  excerpt: text('excerpt').notNull(),
  publishedDate: text('published_date').notNull(),
  collectedAt: timestamp('collected_at').defaultNow(),
  verifiedDate: text('verified_date'),
  confidenceStatus: text('confidence_status').notNull().default('UNVERIFIED'),
  requiresHumanReview: boolean('requires_human_review').notNull().default(true),
  humanReviewedBy: text('human_reviewed_by'),
  reviewNotes: text('review_notes'),
  verificationHistory: jsonb('verification_history').$type<
    Array<{ status: string; reviewedBy: string; note: string; date: string }>
  >(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const entities = pgTable('entities', {
  id: serial('id').primaryKey(),
  canonicalId: text('canonical_id').notNull().unique(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  entityType: text('entity_type').notNull(),
  primaryDomain: text('primary_domain').notNull(),
  domains: jsonb('domains').$type<string[]>().notNull().default([]),
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  country: text('country').notNull().default('Ethiopia'),
  region: text('region'),
  officialUrl: text('official_url'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const entityAliases = pgTable('entity_aliases', {
  id: serial('id').primaryKey(),
  entityId: integer('entity_id')
    .references(() => entities.id, { onDelete: 'cascade' })
    .notNull(),
  alias: text('alias').notNull(),
  normalizedAlias: text('normalized_alias').notNull().unique(),
  language: text('language').notNull().default('en'),
  aliasType: text('alias_type').notNull().default('official'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const entityLinks = pgTable('entity_links', {
  id: serial('id').primaryKey(),
  fromEntityId: integer('from_entity_id')
    .references(() => entities.id, { onDelete: 'cascade' })
    .notNull(),
  toEntityId: integer('to_entity_id')
    .references(() => entities.id, { onDelete: 'cascade' })
    .notNull(),
  relationType: text('relation_type').notNull(),
  weight: integer('weight'),
  evidenceSummary: text('evidence_summary').notNull(),
  sourceUrl: text('source_url'),
  sourcePublisher: text('source_publisher'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const entityLocations = pgTable('entity_locations', {
  id: serial('id').primaryKey(),
  entityId: integer('entity_id')
    .references(() => entities.id, { onDelete: 'cascade' })
    .notNull(),
  region: text('region').notNull(),
  zone: text('zone'),
  woreda: text('woreda'),
  cityTown: text('city_town'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  locationRole: text('location_role').notNull().default('primary'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const entitySourceEvidence = pgTable('entity_source_evidence', {
  id: serial('id').primaryKey(),
  entityId: integer('entity_id')
    .references(() => entities.id, { onDelete: 'cascade' })
    .notNull(),
  knowledgeRecordId: integer('knowledge_record_id').references(() => knowledgeRecords.id, {
    onDelete: 'cascade',
  }),
  nationalProjectId: integer('national_project_id').references(() => nationalProjects.id, {
    onDelete: 'cascade',
  }),
  economicIndicatorId: integer('economic_indicator_id').references(() => economicIndicators.id, {
    onDelete: 'cascade',
  }),
  sourceId: integer('source_id').references(() => sources.id, { onDelete: 'set null' }),
  roleInRecord: text('role_in_record').notNull().default('subject'),
  confidence: integer('confidence'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const commercialListings = pgTable('commercial_listings', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  listingType: text('listing_type').notNull(),
  tierRequired: text('tier_required').notNull().default('KAKU_PUBLIC'),
  sector: text('sector').notNull(),
  region: text('region').notNull(),
  summary: text('summary').notNull(),
  websiteUrl: text('website_url'),
  contactEmail: text('contact_email'),
  isSponsored: boolean('is_sponsored').notNull().default(false),
  disclosureLabel: text('disclosure_label'),
  sourceName: text('source_name'),
  sourceUrl: text('source_url'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  status: text('status').notNull().default('pending_review'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  linkedEntityId: integer('linked_entity_id').references(() => entities.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const nationalProjects = pgTable('national_projects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  sector: text('sector').notNull(),
  region: text('region').notNull(),
  locationName: text('location_name').notNull(),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  responsibleOrg: text('responsible_org').notNull(),
  announcedDate: text('announced_date').notNull(),
  estimatedInvestment: text('estimated_investment'),
  fundingInfo: text('funding_info'),
  status: text('status').notNull(),
  completionSummary: text('completion_summary'),
  expectedBenefits: text('expected_benefits').notNull(),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  disputeNotes: text('dispute_notes'),
  targets: text('targets'),
  reportedOutcomes: text('reported_outcomes'),
  verifiedResults: text('verified_results'),
  policyAlignment: text('policy_alignment'),
  changeSummary: text('change_summary'),
  milestones: jsonb('milestones').$type<
    Array<{ date: string; title: string; status: string; sourceUrl?: string }>
  >(),
  supportingSources: jsonb('supporting_sources').$type<
    Array<{ name: string; url: string; publishedDate: string }>
  >(),
  sourcePublisher: text('source_publisher'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  lastVerifiedAt: text('last_verified_at').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const nationalProjectHistory = pgTable('national_project_history', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => nationalProjects.id, { onDelete: 'cascade' })
    .notNull(),
  previousStatus: text('previous_status'),
  newStatus: text('new_status').notNull(),
  verificationStatus: text('verification_status').notNull(),
  completionSummary: text('completion_summary'),
  reportedOutcomes: text('reported_outcomes'),
  verifiedResults: text('verified_results'),
  changeReason: text('change_reason').notNull(),
  previousState: jsonb('previous_state').$type<Record<string, unknown>>(),
  newState: jsonb('new_state').$type<Record<string, unknown>>(),
  changedBy: text('changed_by').notNull().default('system'),
  sourceUrl: text('source_url'),
  sourcePublisher: text('source_publisher'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
});

export const mapLocations = pgTable('map_locations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  region: text('region').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  summary: text('summary').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
});

export const economicIndicators = pgTable('economic_indicators', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  label: text('label').notNull(),
  value: text('value').notNull(),
  unit: text('unit').notNull(),
  reportingPeriod: text('reporting_period').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  updatedDate: text('updated_date').notNull(),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  category: text('category').notNull(),
  notes: text('notes'),
});

export const economicIndicatorHistory = pgTable('economic_indicator_history', {
  id: serial('id').primaryKey(),
  indicatorCode: text('indicator_code').notNull(),
  snapshot: jsonb('snapshot').$type<Record<string, unknown>>().notNull(),
  sourcePublisher: text('source_publisher'),
  sourceUrl: text('source_url'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  changeReason: text('change_reason').notNull(),
  capturedAt: timestamp('captured_at').defaultNow().notNull(),
});

export const aiQueries = pgTable('ai_queries', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid'),
  language: text('language').notNull().default('en'),
  question: text('question').notNull(),
  domainDetected: text('domain_detected'),
  citationsCount: integer('citations_count').notNull().default(0),
  usedWebGrounding: boolean('used_web_grounding').notNull().default(false),
  latencyMs: integer('latency_ms').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  details: jsonb('details').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const ethiopiaRegions = pgTable('ethiopia_regions', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  localNames: jsonb('local_names').$type<{ am?: string; om?: string; other?: string }>(),
  capital: text('capital').notNull(),
  status: text('status').notNull().default('regional_state'), // 'regional_state' | 'chartered_city'
  majorZones: jsonb('major_zones').$type<string[]>().notNull().default([]),
  majorTowns: jsonb('major_towns').$type<string[]>().notNull().default([]),
  languagesSpoken: jsonb('languages_spoken').$type<string[]>().notNull().default([]),
  communities: jsonb('communities').$type<string[]>().notNull().default([]),
  geographySummary: text('geography_summary').notNull(),
  economyHighlights: text('economy_highlights').notNull(),
  agricultureHighlights: text('agriculture_highlights').notNull(),
  tourismHighlights: text('tourism_highlights').notNull(),
  educationHighlights: text('education_highlights').notNull(),
  coverageStatus: text('coverage_status').notNull().default('partial'), // 'well_covered' | 'partial' | 'limited'
  dataGapsNote: text('data_gaps_note').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  lastVerifiedAt: text('last_verified_at').notNull(),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const domainProfiles = pgTable('domain_profiles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  domain: text('domain').notNull(),
  category: text('category').notNull(),
  subcategory: text('subcategory').notNull(),
  title: text('title').notNull(),
  alternativeNames: jsonb('alternative_names').$type<string[]>().notNull().default([]),
  region: text('region').notNull(),
  zoneOrCity: text('zone_or_city'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  summary: text('summary').notNull(),
  details: jsonb('details').$type<{
    historicalSignificance?: string;
    culturalSignificance?: string;
    naturalAttractions?: string[];
    thingsToDo?: string[];
    nearbyDestinations?: string[];
    transportAccess?: string;
    accommodationNote?: string;
    bestSeason?: string;
    travelAdvisory?: string;
    woreda?: string;
    locality?: string;
    kebele?: string;
    village?: string;
    settlementType?: 'urban' | 'rural' | 'mixed';
    photos?: Array<{ url: string; caption?: string; alt?: string; photographer?: string; sourceName?: string; sourceUrl?: string; license?: string; licenseUrl?: string; verifiedAt?: string }>;
    localServices?: {
      transport?: Array<{ name: string; serviceType?: string; address?: string; phone?: string; website?: string; bookingUrl?: string; priceNote?: string; hoursNote?: string; description?: string; sourceName?: string; sourceUrl?: string; verificationStatus?: string; lastVerifiedAt?: string }>;
      accommodation?: Array<{ name: string; serviceType?: string; address?: string; phone?: string; website?: string; bookingUrl?: string; priceNote?: string; hoursNote?: string; description?: string; sourceName?: string; sourceUrl?: string; verificationStatus?: string; lastVerifiedAt?: string }>;
      guides?: Array<{ name: string; serviceType?: string; address?: string; phone?: string; website?: string; bookingUrl?: string; priceNote?: string; hoursNote?: string; description?: string; sourceName?: string; sourceUrl?: string; verificationStatus?: string; lastVerifiedAt?: string }>;
      visitorSupport?: Array<{ name: string; serviceType?: string; address?: string; phone?: string; website?: string; bookingUrl?: string; priceNote?: string; hoursNote?: string; description?: string; sourceName?: string; sourceUrl?: string; verificationStatus?: string; lastVerifiedAt?: string }>;
    };
    languageFamily?: string;
    writingSystem?: string;
    regionalUse?: string;
    officialWebsite?: string;
    keyPrograms?: string[];
    sectorScope?: string;
    regulatoryBasis?: string;
    dataAvailabilityNote?: string;
  }>(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  linkedEntityId: integer('linked_entity_id').references(() => entities.id, {
    onDelete: 'set null',
  }),
  lastVerifiedAt: text('last_verified_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const tourismDestinationIntake = pgTable('tourism_destination_intake', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  normalizedName: text('normalized_name').notNull(),
  category: text('category').notNull(),
  region: text('region').notNull(),
  normalizedRegion: text('normalized_region').notNull(),
  zone: text('zone'),
  woreda: text('woreda'),
  locality: text('locality'),
  kebele: text('kebele'),
  village: text('village'),
  settlementType: text('settlement_type').notNull().default('unknown'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  coordinateSourceUrl: text('coordinate_source_url'),
  summary: text('summary').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  evidenceNotes: text('evidence_notes'),
  submitterName: text('submitter_name').notNull(),
  submitterEmail: text('submitter_email').notNull(),
  status: text('status').notNull().default('pending_review'),
  duplicateCandidateId: integer('duplicate_candidate_id'),
  duplicateCandidateType: text('duplicate_candidate_type'),
  reviewerNotes: text('reviewer_notes'),
  reviewedBy: text('reviewed_by'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const communitySubmissions = pgTable('community_submissions', {
  id: serial('id').primaryKey(),
  submissionType: text('submission_type').notNull(),
  domain: text('domain').notNull(),
  region: text('region').notNull(),
  title: text('title').notNull(),
  organizationName: text('organization_name'),
  summary: text('summary').notNull(),
  sourceUrl: text('source_url'),
  sourcePublisher: text('source_publisher'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  submitterName: text('submitter_name').notNull(),
  submitterEmail: text('submitter_email').notNull(),
  status: text('status').notNull().default('pending_review'),
  reviewerNotes: text('reviewer_notes'),
  reviewedBy: text('reviewed_by'),
  createdAt: timestamp('created_at').defaultNow(),
  reviewedAt: timestamp('reviewed_at'),
});

export const businessDirectory = pgTable('business_directory', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(), // one of 17 marketplace categories
  region: text('region').notNull(),
  zone: text('zone'),
  woreda: text('woreda'),
  cityTown: text('city_town').notNull(),
  address: text('address').notNull(),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  servicesOffered: jsonb('services_offered').$type<string[]>().notNull().default([]),
  contactPhone: text('contact_phone').notNull(),
  contactEmail: text('contact_email'),
  websiteUrl: text('website_url'),
  socialLinks: jsonb('social_links').$type<{ telegram?: string; facebook?: string; linkedin?: string; whatsapp?: string }>(),
  operatingHours: jsonb('operating_hours').$type<{ days?: string; hours?: string }>(),
  pricingNote: text('pricing_note'),
  verificationTier: text('verification_tier').notNull().default('self_submitted'), // provider claims are never self-verified
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'), // human review is required before publication
  licenseInfo: jsonb('license_info').$type<{ issuedBy?: string; licenseNumber?: string; validityDate?: string }>(),
  ratingProvenance: jsonb('rating_provenance').$type<{ score?: number; reviewCount?: number; sampleNote?: string }>(),
  bookingOptions: jsonb('booking_options').$type<{ directBookingUrl?: string; supportsInquiry?: boolean; whatsappNumber?: string; confirmationType?: string }>(),
  isSponsored: boolean('is_sponsored').notNull().default(false),
  tierRequired: text('tier_required').notNull().default('KAKU_PUBLIC'),
  ownerUid: text('owner_uid'),
  status: text('status').notNull().default('pending_review'),
  sourceName: text('source_name'),
  sourceUrl: text('source_url'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  lastVerifiedAt: text('last_verified_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const businessBookings = pgTable('business_bookings', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businessDirectory.id, { onDelete: 'cascade' })
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  customerPhone: text('customer_phone').notNull(),
  serviceRequested: text('service_requested').notNull(),
  datesOrTimeline: text('dates_or_timeline').notNull(),
  partySizeOrDetails: text('party_size_or_details'),
  specialRequests: text('special_requests'),
  status: text('status').notNull().default('inquiry_sent'), // 'inquiry_sent' | 'confirmed_by_business' | 'completed' | 'cancelled'
  confirmationSource: text('confirmation_source').notNull().default('business_direct'), // 'kaku_verified' | 'partner' | 'business_direct'
  createdAt: timestamp('created_at').defaultNow(),
});

export const businessRfqs = pgTable('business_rfqs', {
  id: serial('id').primaryKey(),
  buyerName: text('buyer_name').notNull(),
  buyerEmail: text('buyer_email').notNull(),
  buyerPhone: text('buyer_phone').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  requirements: text('requirements').notNull(),
  specifications: jsonb('specifications').$type<Record<string, unknown>>(),
  budget: text('budget'),
  deliveryLocation: text('delivery_location').notNull(),
  deadline: text('deadline').notNull(),
  status: text('status').notNull().default('open'), // 'open' | 'matched' | 'awarded' | 'closed'
  quotations: jsonb('quotations').$type<
    Array<{
      supplierId: number;
      supplierName: string;
      price: string;
      quantity: string;
      specifications: string;
      deliveryTerms: string;
      warranty: string;
      validityPeriod: string;
      verificationStatus: string;
      submittedAt: string;
    }>
  >(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const marketIntelligencePrices = pgTable('market_intelligence_prices', {
  id: serial('id').primaryKey(),
  itemName: text('item_name').notNull(),
  category: text('category').notNull(),
  region: text('region').notNull(),
  priceValue: doublePrecision('price_value').notNull(),
  currency: text('currency').notNull(),
  unit: text('unit').notNull(),
  sourceType: text('source_type').notNull(), // 'official_stats' | 'historical' | 'supplier_submitted' | 'verified_quotation' | 'estimated' | 'forecast' | 'unverified_observation'
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  observedDate: text('observed_date').notNull(),
  evidenceNotes: text('evidence_notes').notNull(),
  collectionMethod: text('collection_method'),
  sampleSize: text('sample_size'),
  priceScope: text('price_scope'),
  isRepresentativeNationalAverage: boolean('is_representative_national_average').notNull().default(false),
  regionalComparisonNote: text('regional_comparison_note'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const opportunityRadarLeads = pgTable('opportunity_radar_leads', {
  id: serial('id').primaryKey(),
  sector: text('sector').notNull(),
  region: text('region').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  sourcePublisher: text('source_publisher'),
  sourceUrl: text('source_url'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  evidence: jsonb('evidence').$type<string[]>().notNull().default([]),
  assumptions: jsonb('assumptions').$type<string[]>().notNull().default([]),
  risks: jsonb('risks').$type<string[]>().notNull().default([]),
  confidenceScore: integer('confidence_score'),
  recommendedVerificationSteps: jsonb('recommended_verification_steps').$type<string[]>().notNull().default([]),
  lastUpdated: text('last_updated').notNull(),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const businessDirectoryHistory = pgTable('business_directory_history', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id').references(() => businessDirectory.id, { onDelete: 'cascade' }).notNull(),
  snapshot: jsonb('snapshot').$type<Record<string, unknown>>().notNull(),
  sourcePublisher: text('source_publisher'),
  sourceUrl: text('source_url'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  changeReason: text('change_reason').notNull(),
  changedBy: text('changed_by'),
  capturedAt: timestamp('captured_at').defaultNow().notNull(),
});

export const businessVerifications = pgTable('business_verifications', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businessDirectory.id, { onDelete: 'cascade' })
    .notNull(),
  identityVerified: boolean('identity_verified').notNull().default(false),
  registrationVerified: boolean('registration_verified').notNull().default(false),
  addressVerified: boolean('address_verified').notNull().default(false),
  contactVerified: boolean('contact_verified').notNull().default(false),
  licenseVerified: boolean('license_verified').notNull().default(false),
  verificationMethod: text('verification_method').notNull(),
  verificationDate: text('verification_date').notNull(),
  revalidationRequiredBy: text('revalidation_required_by').notNull(),
  auditorNotes: text('auditor_notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const businessVerificationItems = pgTable('business_verification_items', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businessDirectory.id, { onDelete: 'cascade' })
    .notNull(),
  dimension: text('dimension').notNull(), // 'business_identity' | 'business_registration' | 'physical_address' | 'contact_information' | 'product_evidence' | 'service_capability' | 'licenses' | 'booking_capability' | 'transaction_history' | 'customer_feedback'
  evidenceType: text('evidence_type').notNull(),
  evidenceReference: text('evidence_reference').notNull(),
  sourcePublisher: text('source_publisher'),
  sourceUrl: text('source_url'),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  verificationMethod: text('verification_method').notNull(),
  status: text('status').notNull().default('submitted'), // 'not_submitted' | 'submitted' | 'under_review' | 'verified' | 'rejected' | 'expired' | 'suspended' | 'requires_revalidation'
  reviewedBy: text('reviewed_by'),
  verificationDate: text('verification_date'),
  expirationDate: text('expiration_date'),
  reviewNotes: text('review_notes'),
  auditHistory: jsonb('audit_history').$type<
    Array<{ status: string; changedBy: string; timestamp: string; note: string }>
  >(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const fraudReports = pgTable('fraud_reports', {
  id: serial('id').primaryKey(),
  targetType: text('target_type').notNull(), // 'business' | 'review' | 'quotation' | 'claim'
  targetId: text('target_id').notNull(),
  reportType: text('report_type').notNull(), // 'duplicate_listing' | 'suspicious_listing' | 'fake_review' | 'impersonation' | 'customer_complaint'
  reporterEmail: text('reporter_email').notNull(),
  reporterPhone: text('reporter_phone'),
  description: text('description').notNull(),
  evidenceUrl: text('evidence_url'),
  status: text('status').notNull().default('pending_moderation'), // 'pending_moderation' | 'under_investigation' | 'action_taken' | 'dismissed'
  moderatorNotes: text('moderator_notes'),
  reviewedBy: text('reviewed_by'),
  createdAt: timestamp('created_at').defaultNow(),
  resolvedAt: timestamp('resolved_at'),
});

export const businessAppeals = pgTable('business_appeals', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businessDirectory.id, { onDelete: 'cascade' })
    .notNull(),
  appealReason: text('appeal_reason').notNull(),
  justification: text('justification').notNull(),
  evidenceFiles: jsonb('evidence_files').$type<string[]>(),
  status: text('status').notNull().default('submitted'), // 'submitted' | 'under_review' | 'approved' | 'rejected'
  reviewerNotes: text('reviewer_notes'),
  reviewedBy: text('reviewed_by'),
  createdAt: timestamp('created_at').defaultNow(),
  resolvedAt: timestamp('resolved_at'),
});

export const businessLeads = pgTable('business_leads', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businessDirectory.id, { onDelete: 'cascade' })
    .notNull(),
  contactName: text('contact_name').notNull(),
  contactEmail: text('contact_email').notNull(),
  contactPhone: text('contact_phone').notNull(),
  serviceRequested: text('service_requested').notNull(),
  stage: text('stage').notNull().default('new_lead'), // 'new_lead' | 'contacted' | 'negotiation' | 'won' | 'lost'
  estimatedValue: text('estimated_value'),
  notes: text('notes'),
  activityHistory: jsonb('activity_history').$type<
    Array<{ action: string; note: string; timestamp: string; actor: string }>
  >(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const businessTeamMembers = pgTable('business_team_members', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businessDirectory.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').notNull(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  role: text('role').notNull().default('sales_staff'), // 'business_owner' | 'business_manager' | 'sales_staff' | 'support_staff'
  createdAt: timestamp('created_at').defaultNow(),
});

export const travelItineraries = pgTable('travel_itineraries', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  targetRegions: jsonb('target_regions').$type<string[]>().notNull().default([]),
  durationDays: integer('duration_days').notNull(),
  travelerProfile: text('traveler_profile').notNull(), // 'culture_nature' | 'adventure' | 'heritage' | 'business_leisure'
  summary: text('summary').notNull(),
  routeDetails: jsonb('route_details').$type<
    Array<{ day: number; location: string; activities: string[]; travelDistanceNote?: string }>
  >(),
  connectedBusinesses: jsonb('connected_businesses').$type<
    Array<{ name: string; category: string; region: string; bookingUrl?: string; directInquiryAvailable: boolean }>
  >(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const cityProfiles = pgTable('city_profiles', {
  id: serial('id').primaryKey(),
  entityId: integer('entity_id')
    .references(() => entities.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  regionName: text('region_name').notNull(),
  cityTier: text('city_tier').notNull().default('regional_hub'),
  elevationMeters: integer('elevation_meters'),
  populationCensus2007: integer('population_census_2007'),
  populationReferenceNote: text('population_reference_note').notNull(),
  economicBase: text('economic_base').notNull(),
  infrastructureProfile: text('infrastructure_profile').notNull(),
  educationHealthProfile: text('education_health_profile').notNull(),
  tourismProfile: text('tourism_profile').notNull(),
  dataCoverageStatus: text('data_coverage_status').notNull().default('partial'),
  missingDataNote: text('missing_data_note').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  lastVerifiedAt: text('last_verified_at').notNull(),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const cityTransformationMilestones = pgTable('city_transformation_milestones', {
  id: serial('id').primaryKey(),
  entityId: integer('entity_id')
    .references(() => entities.id, { onDelete: 'cascade' })
    .notNull(),
  sector: text('sector').notNull(),
  title: text('title').notNull(),
  historicalBaseline: text('historical_baseline').notNull(),
  baselineDate: text('baseline_date').notNull(),
  currentState: text('current_state').notNull(),
  currentDate: text('current_date').notNull(),
  changeStatus: text('change_status').notNull().default('completed'),
  comparisonNote: text('comparison_note').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const nationalAssets = pgTable('national_assets', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  assetCategory: text('asset_category').notNull(),
  operationalStatus: text('operational_status').notNull(),
  region: text('region').notNull(),
  locationName: text('location_name').notNull(),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  capacityOrScale: text('capacity_or_scale').notNull(),
  responsibleInstitution: text('responsible_institution').notNull(),
  linkedEntityId: integer('linked_entity_id').references(() => entities.id, { onDelete: 'set null' }),
  linkedProjectId: integer('linked_project_id').references(() => nationalProjects.id, { onDelete: 'set null' }),
  summary: text('summary').notNull(),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  lastVerifiedAt: text('last_verified_at').notNull(),
  dataGapsNote: text('data_gaps_note').notNull(),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const benchmarkIndicators = pgTable('benchmark_indicators', {
  id: serial('id').primaryKey(),
  topic: text('topic').notNull(),
  indicatorCode: text('indicator_code').notNull(),
  indicatorName: text('indicator_name').notNull(),
  countryCode: text('country_code').notNull(),
  countryName: text('country_name').notNull(),
  isEthiopia: boolean('is_ethiopia').notNull().default(false),
  numericValue: doublePrecision('numeric_value'),
  displayValue: text('display_value').notNull(),
  unit: text('unit').notNull(),
  referenceYear: integer('reference_year').notNull(),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  methodologyNote: text('methodology_note').notNull(),
  compatibilityGroup: text('compatibility_group').notNull(),
  missingReason: text('missing_reason'),
  lastSyncedAt: text('last_synced_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const jobsSkillsIntelligence = pgTable('jobs_skills_intelligence', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  sector: text('sector').notNull(),
  region: text('region').notNull(),
  recordKind: text('record_kind').notNull().default('skills_signal'),
  employerDemandLevel: text('employer_demand_level').notNull(),
  skillsRequired: jsonb('skills_required').$type<string[]>().notNull().default([]),
  trainingProvider: text('training_provider').notNull(),
  credentialLevel: text('credential_level').notNull().default('Mixed'),
  summary: text('summary').notNull(),
  regionalEmploymentNote: text('regional_employment_note').notNull(),
  missingVacancyDataNote: text('missing_vacancy_data_note').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  linkedEntityId: integer('linked_entity_id').references(() => entities.id, { onDelete: 'set null' }),
  lastVerifiedAt: text('last_verified_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const publicServices = pgTable('public_services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  responsibleInstitution: text('responsible_institution').notNull(),
  officialChannel: text('official_channel').notNull(),
  officialUrl: text('official_url').notNull(),
  eligibility: text('eligibility').notNull(),
  requiredDocuments: jsonb('required_documents').$type<string[]>().notNull().default([]),
  processSteps: jsonb('process_steps').$type<string[]>().notNull().default([]),
  applicableFees: text('applicable_fees').notNull(),
  geographicAvailability: text('geographic_availability').notNull(),
  onlineAvailability: text('online_availability').notNull(),
  mesobDisclaimer: text('mesob_disclaimer').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  lastVerifiedAt: text('last_verified_at').notNull(),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const climateResilienceIntel = pgTable('climate_resilience_intel', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  hazardOrDomain: text('hazard_or_domain').notNull(),
  region: text('region').notNull(),
  severityOrTrend: text('severity_or_trend').notNull(),
  observationPeriod: text('observation_period').notNull(),
  summary: text('summary').notNull(),
  agriculturalImpact: text('agricultural_impact').notNull(),
  resilienceProjectStatus: text('resilience_project_status').notNull(),
  responsibleInstitution: text('responsible_institution').notNull(),
  emergencyDisclaimer: text('emergency_disclaimer').notNull(),
  sourceName: text('source_name').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourcePublishedAt: text('source_published_at'),
  geographicScope: text('geographic_scope'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'),
  missingDataNote: text('missing_data_note').notNull(),
  linkedEntityId: integer('linked_entity_id').references(() => entities.id, { onDelete: 'set null' }),
  lastVerifiedAt: text('last_verified_at').notNull(),
  dataOrigin: text('data_origin').notNull().default('unknown'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const sourcesRelations = relations(sources, ({ many }) => ({
  ingestionJobs: many(ingestionJobs),
  knowledgeRecords: many(knowledgeRecords),
  entityEvidence: many(entitySourceEvidence),
}));

export const ingestionJobsRelations = relations(ingestionJobs, ({ one }) => ({
  source: one(sources, {
    fields: [ingestionJobs.sourceId],
    references: [sources.id],
  }),
}));

export const knowledgeRecordsRelations = relations(knowledgeRecords, ({ one, many }) => ({
  source: one(sources, {
    fields: [knowledgeRecords.sourceId],
    references: [sources.id],
  }),
  claims: many(claimEvidence),
  versions: many(knowledgeRecordVersions),
  entityEvidence: many(entitySourceEvidence),
}));

export const knowledgeRecordVersionsRelations = relations(knowledgeRecordVersions, ({ one }) => ({
  knowledgeRecord: one(knowledgeRecords, {
    fields: [knowledgeRecordVersions.knowledgeRecordId],
    references: [knowledgeRecords.id],
  }),
}));

export const claimEvidenceRelations = relations(claimEvidence, ({ one }) => ({
  knowledgeRecord: one(knowledgeRecords, {
    fields: [claimEvidence.knowledgeRecordId],
    references: [knowledgeRecords.id],
  }),
}));

export const entitiesRelations = relations(entities, ({ many }) => ({
  aliases: many(entityAliases),
  locations: many(entityLocations),
  outgoingLinks: many(entityLinks, { relationName: 'fromEntity' }),
  incomingLinks: many(entityLinks, { relationName: 'toEntity' }),
  sourceEvidence: many(entitySourceEvidence),
}));

export const entityAliasesRelations = relations(entityAliases, ({ one }) => ({
  entity: one(entities, {
    fields: [entityAliases.entityId],
    references: [entities.id],
  }),
}));

export const entityLocationsRelations = relations(entityLocations, ({ one }) => ({
  entity: one(entities, {
    fields: [entityLocations.entityId],
    references: [entities.id],
  }),
}));

export const entityLinksRelations = relations(entityLinks, ({ one }) => ({
  fromEntity: one(entities, {
    fields: [entityLinks.fromEntityId],
    references: [entities.id],
    relationName: 'fromEntity',
  }),
  toEntity: one(entities, {
    fields: [entityLinks.toEntityId],
    references: [entities.id],
    relationName: 'toEntity',
  }),
}));

export const entitySourceEvidenceRelations = relations(entitySourceEvidence, ({ one }) => ({
  entity: one(entities, {
    fields: [entitySourceEvidence.entityId],
    references: [entities.id],
  }),
  knowledgeRecord: one(knowledgeRecords, {
    fields: [entitySourceEvidence.knowledgeRecordId],
    references: [knowledgeRecords.id],
  }),
  nationalProject: one(nationalProjects, {
    fields: [entitySourceEvidence.nationalProjectId],
    references: [nationalProjects.id],
  }),
  economicIndicator: one(economicIndicators, {
    fields: [entitySourceEvidence.economicIndicatorId],
    references: [economicIndicators.id],
  }),
  source: one(sources, {
    fields: [entitySourceEvidence.sourceId],
    references: [sources.id],
  }),
}));
