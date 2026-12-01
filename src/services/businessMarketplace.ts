import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { businessDirectory, businessBookings } from '../db/schema.ts';
import { sanitizeUntrustedText } from '../lib/security.ts';
import { hasPublicFactualProvenance } from '../lib/evidencePolicy.ts';

export const BUSINESS_CATEGORIES = [
  { id: 'hotels_lodges', label: 'Hotels, Guesthouses, Lodges & Resorts' },
  { id: 'restaurants_cafes', label: 'Restaurants, Cafes & Food Businesses' },
  { id: 'tour_operators', label: 'Tourism Operators, Travel Agencies & Local Guides' },
  { id: 'car_rentals', label: 'Car Rentals, Transport & Logistics Providers' },
  { id: 'retail_supermarkets', label: 'Retail Shops, Supermarkets & Online Sellers' },
  { id: 'hospitals_clinics', label: 'Hospitals, Clinics, Laboratories & Pharmacies' },
  { id: 'construction_engineering', label: 'Construction & Engineering Companies' },
  { id: 'it_software', label: 'IT, Software & Digital Service Providers' },
  { id: 'education_training', label: 'Education & Training Providers' },
  { id: 'real_estate', label: 'Real Estate, Housing & Property Services' },
  { id: 'manufacturers_exporters', label: 'Manufacturers, Wholesalers, Importers & Exporters' },
  { id: 'professional_consulting', label: 'Professional & Consulting Services' },
  { id: 'financial_insurance', label: 'Financial & Insurance Services' },
  { id: 'event_venues', label: 'Event Venues & Event Service Providers' },
  { id: 'repair_maintenance', label: 'Repair, Maintenance & Household Services' },
  { id: 'agricultural_suppliers', label: 'Agricultural Suppliers & Service Providers' },
  { id: 'other_services', label: 'Other Locally Relevant Businesses' },
];

// No synthetic business records are seeded. Directory entries must come from sourced
// submissions and pass editorial/provider verification before publication.
export async function ensureBusinessMarketplaceSeed() {
  return;
}


export async function searchBusinessesWithAI(promptText: string) {
  await ensureBusinessMarketplaceSeed();
  const lower = promptText.toLowerCase();

  // Extract category or region intent if present
  let matchedCategory: string | null = null;
  if (/hotel|resort|lodge|accommodation|stay|room/i.test(lower)) matchedCategory = 'hotels_lodges';
  else if (/restaurant|cafe|food|eat|dinner|lunch|coffee/i.test(lower)) matchedCategory = 'restaurants_cafes';
  else if (/tour|guide|travel|agency|trip|safari/i.test(lower)) matchedCategory = 'tour_operators';
  else if (/car|rent|transport|bus|logistics|drive|4x4/i.test(lower)) matchedCategory = 'car_rentals';
  else if (/supermarket|retail|shop|buy|store|grocery/i.test(lower)) matchedCategory = 'retail_supermarkets';
  else if (/hospital|clinic|pharmacy|doctor|medical|health/i.test(lower)) matchedCategory = 'hospitals_clinics';
  else if (/construction|engineer|build|contractor/i.test(lower)) matchedCategory = 'construction_engineering';
  else if (/software|it|internet|tech|digital/i.test(lower)) matchedCategory = 'it_software';
  else if (/university|school|education|training|study/i.test(lower)) matchedCategory = 'education_training';
  else if (/real estate|housing|apartment|property|rent house/i.test(lower)) matchedCategory = 'real_estate';
  else if (/manufacturer|export|wholesale|factory|supplier/i.test(lower)) matchedCategory = 'manufacturers_exporters';
  else if (/consult|legal|tax|advisory|audit|professional/i.test(lower)) matchedCategory = 'professional_consulting';
  else if (/bank|finance|insurance|loan|credit/i.test(lower)) matchedCategory = 'financial_insurance';
  else if (/event|venue|hall|wedding|conference/i.test(lower)) matchedCategory = 'event_venues';
  else if (/repair|maintenance|hvac|electric|plumb/i.test(lower)) matchedCategory = 'repair_maintenance';
  else if (/agriculture|farmer|coffee cooperative|seed/i.test(lower)) matchedCategory = 'agricultural_suppliers';

  const knownBusinessLocations = (await db
    .select()
    .from(businessDirectory)
    .where(and(eq(businessDirectory.status, 'active'), eq(businessDirectory.verificationStatus, 'VERIFIED'))))
    .filter(hasPublicFactualProvenance);

  const matchedLocation = knownBusinessLocations.find((location) =>
    lower.includes(location.cityTown.toLowerCase()) || lower.includes(location.region.toLowerCase())
  );
  const locationKeyword = matchedLocation?.cityTown || matchedLocation?.region || '';

  const conditions = [
    eq(businessDirectory.status, 'active'),
    eq(businessDirectory.verificationStatus, 'VERIFIED'),
  ];
  if (matchedCategory) {
    conditions.push(eq(businessDirectory.category, matchedCategory));
  }
  if (matchedLocation) {
    conditions.push(or(
      ilike(businessDirectory.cityTown, `%${matchedLocation.cityTown}%`),
      ilike(businessDirectory.region, `%${matchedLocation.region}%`)
    )!);
  }

  let businesses = await db
    .select()
    .from(businessDirectory)
    .where(and(...conditions))
    .limit(8);
  businesses = businesses.filter(hasPublicFactualProvenance);

  if (businesses.length === 0) {
    // Broader text matching must still exclude inactive directory entries.
    const pattern = `%${promptText.split(' ').slice(0, 3).join('%')}%`;
    businesses = await db
      .select()
      .from(businessDirectory)
      .where(and(
        eq(businessDirectory.status, 'active'),
        eq(businessDirectory.verificationStatus, 'VERIFIED'),
        or(
          ilike(businessDirectory.name, pattern),
          ilike(businessDirectory.summary, pattern),
          ilike(businessDirectory.description, pattern)
        )
      ))
      .limit(6);
    businesses = businesses.filter(hasPublicFactualProvenance);
  }

  if (businesses.length === 0) {
    businesses = (await db.select().from(businessDirectory).where(and(eq(businessDirectory.status, 'active'), eq(businessDirectory.verificationStatus, 'VERIFIED'))).limit(5)).filter(hasPublicFactualProvenance);
  }

  const recommendations = businesses.map((b) => {
    let matchReason = `Matches your request for ${b.category.replace('_', ' ')} in ${b.cityTown}, ${b.region}.`;
    if (matchedCategory && b.category === matchedCategory) {
      matchReason = `Matches your category search for ${BUSINESS_CATEGORIES.find((c) => c.id === b.category)?.label || b.category}. Review the listing's source evidence and verification details before relying on provider claims.`;
    }
    if (locationKeyword && b.cityTown.toLowerCase().includes(locationKeyword.toLowerCase())) {
      matchReason += ` Located directly in ${b.cityTown} (${b.address}).`;
    }
    return {
      business: b,
      matchExplanation: matchReason,
      provenanceNote: `Directory record status: ${b.status}. Verification information recorded: ${b.verificationStatus || 'not provided'}. Last recorded check: ${b.lastVerifiedAt || 'not recorded'}. Directory presence is not an endorsement.`,
    };
  });

  return {
    query: promptText,
    matchedCategory,
    locationKeyword: locationKeyword || 'All Regions',
    recommendations,
    editorialNeutralityNotice:
      'KAKU AI business discovery presents active directory entries matching the stated criteria. Provider verification status and source evidence must be checked on each listing; directory presence is not an endorsement.',
  };
}
