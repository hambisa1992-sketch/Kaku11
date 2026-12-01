import { and, eq, ne } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { businessDirectory, domainProfiles, travelItineraries } from '../db/schema.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export interface TravelRecommendationRequest {
  days: number;
  profile: 'culture_nature' | 'adventure' | 'heritage' | 'business_leisure';
  regionsOfInterest?: string[];
  preferredActivities?: string[];
}

export async function generateTravelItinerary(req: TravelRecommendationRequest) {
  const allDestinations = (await db.select().from(domainProfiles).where(
    and(eq(domainProfiles.domain, 'tourism'), eq(domainProfiles.verificationStatus, 'VERIFIED'), ne(domainProfiles.dataOrigin, 'seed_reference'))
  )).filter(hasPublicFactualProvenance);

  const requestedRegions = new Set((req.regionsOfInterest || []).map((value) => value.trim().toLowerCase()).filter(Boolean));
  const eligible = allDestinations.filter((destination) =>
    requestedRegions.size === 0 || requestedRegions.has(destination.region.toLowerCase())
  );

  if (eligible.length === 0) {
    throw new Error('No evidence-reviewed destination records are currently available for the requested itinerary. KAKU will not invent destinations or routes.');
  }

  const selected = eligible.slice(0, Math.min(req.days, eligible.length));
  const businesses = await db.select().from(businessDirectory).where(
    and(eq(businessDirectory.status, 'active'), eq(businessDirectory.verificationStatus, 'VERIFIED'))
  );

  const tourismBusinesses = businesses.filter(hasPublicFactualProvenance).filter((business) =>
    /hotel|lodge|tour|restaurant|car_rental|transport|guide/i.test(business.category)
  );

  const routeDetails = selected.map((destination, index) => {
    const activities = [destination.summary];
    const details = destination.details || {};
    if (req.preferredActivities?.length) {
      const knownActivities = details.thingsToDo || [];
      activities.push(...knownActivities.filter((activity) =>
        req.preferredActivities!.some((preferred) => activity.toLowerCase().includes(preferred.toLowerCase()))
      ));
    }
    return {
      day: index + 1,
      location: destination.title,
      activities: Array.from(new Set(activities)),
      ...(details.transportAccess ? { travelDistanceNote: details.transportAccess } : {}),
    };
  });

  const targetRegions = Array.from(new Set(selected.map((destination) => destination.region)));
  const title = `${selected.length}-day itinerary from evidence-reviewed KAKU destination records`;
  const connectedBusinesses = tourismBusinesses
    .filter((business) => targetRegions.some((region) => business.region.toLowerCase() === region.toLowerCase()))
    .map((business) => ({
      name: business.name,
      category: business.category,
      region: business.region,
      bookingUrl: business.bookingOptions?.directBookingUrl || undefined,
      directInquiryAvailable: true,
    }));

  const [saved] = await db.insert(travelItineraries).values({
    title,
    targetRegions,
    durationDays: selected.length,
    travelerProfile: req.profile,
    summary: 'Generated only from evidence-reviewed destination and business records. Travel distances, opening hours, prices, safety conditions and real-time availability are not inferred.',
    routeDetails,
    connectedBusinesses: connectedBusinesses.slice(0, 8),
  }).returning();

  return {
    itinerary: saved,
    routeDetails,
    connectedBusinesses,
    integrityNotice: 'Only evidence-reviewed KAKU records are included. Confirm transport, access, safety, opening hours, prices and availability with current authoritative sources before travel.',
  };
}

export async function getTravelDestinationsWithBusinesses() {
  const [destinations, businesses] = await Promise.all([
    db.select().from(domainProfiles).where(
      and(eq(domainProfiles.domain, 'tourism'), eq(domainProfiles.verificationStatus, 'VERIFIED'), ne(domainProfiles.dataOrigin, 'seed_reference'))
    ),
    db.select().from(businessDirectory).where(
      and(eq(businessDirectory.status, 'active'), eq(businessDirectory.verificationStatus, 'VERIFIED'))
    ),
  ]);

  const tourismBusinesses = businesses.filter((business) =>
    /hotel|lodge|tour|restaurant|car_rental|transport|guide/i.test(business.category)
  );

  const reviewedDestinations = destinations.filter(hasPublicFactualProvenance);
  const reviewedBusinesses = businesses.filter(hasPublicFactualProvenance);
  const tourismReviewedBusinesses = reviewedBusinesses.filter((business) =>
    /hotel|lodge|tour|restaurant|car_rental|transport|guide/i.test(business.category)
  );

  return {
    destinations: reviewedDestinations.map((destination) => ({
      name: destination.title,
      region: destination.region,
      type: destination.subcategory,
      ...(destination.details?.bestSeason ? { bestSeason: destination.details.bestSeason } : {}),
      summary: destination.summary,
      sourcePublisher: destination.sourceName,
      sourceUrl: destination.sourceUrl,
      sourcePublishedAt: destination.sourcePublishedAt,
      geographicScope: destination.geographicScope,
      verificationStatus: destination.verificationStatus,
      dataOrigin: destination.dataOrigin,
    })),
    servicesCount: tourismReviewedBusinesses.length,
    businesses: tourismReviewedBusinesses.map((business) => ({
      name: business.name,
      category: business.category,
      region: business.region,
      cityTown: business.cityTown,
      websiteUrl: business.websiteUrl,
      bookingOptions: business.bookingOptions,
      sourcePublisher: business.sourceName,
      sourceUrl: business.sourceUrl,
      sourcePublishedAt: business.sourcePublishedAt,
      geographicScope: business.geographicScope,
      verificationStatus: business.verificationStatus,
    })),
    coverageNotice: reviewedDestinations.length === 0
      ? 'No evidence-reviewed destination records have been collected yet. Destination coverage is not yet collected.'
      : 'Only evidence-reviewed destination records are shown. Missing locations are not inferred.',
  };
}
