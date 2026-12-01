import { and, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  commercialListings,
  domainProfiles,
  economicIndicators,
  entities,
  ethiopiaRegions,
  knowledgeRecords,
  mapLocations,
  nationalProjects,
  sources,
} from '../db/schema.ts';

export interface DomainDefinition {
  id: string;
  label: string;
  subtitle: string;
  overview: string;
  highlights: string[];
  categories: Array<{ id: string; label: string }>;
  suggestedPrompts: string[];
  disclaimer?: string;
}

export const DOMAIN_DEFINITIONS: DomainDefinition[] = [
  {
    id: 'discovery',
    label: 'Discovery & Culture',
    subtitle: 'Ethiopian Peoples, Languages, History, Religions, Culture & Geography Encyclopedia',
    overview:
      'Authoritative national discovery encyclopedia connecting Ethiopia’s diverse communities (80+ constitutionally recognized nations, nationalities, and peoples), Afroasiatic and Nilo-Saharan languages, ancient civilizations, religious traditions, living culture, physical geography, and all 12 regional states and 2 chartered cities.',
    highlights: [
      '12 Regional States & 2 Chartered Cities structured with administrative hierarchy',
      'Preserves distinction between ethnic communities, linguistic families, and federal regions',
      'Never treats historical census counts as current population figures or stereotypes',
    ],
    categories: [
      { id: 'all', label: 'All Encyclopedia Sections' },
      { id: 'peoples_communities', label: 'Peoples & Communities' },
      { id: 'languages', label: 'Languages & Scripts' },
      { id: 'history', label: 'History & Archaeology' },
      { id: 'religion_beliefs', label: 'Religions & Beliefs' },
      { id: 'culture_arts', label: 'Culture, Food & Arts' },
      { id: 'geography_nature', label: 'Geography & Nature' },
    ],
    suggestedPrompts: [
      'Explain Ethiopia’s major language families, Ge’ez script, and Qubee orthography.',
      'Summarize Ethiopia’s historical periods from D’mt and Aksum to Lalibela, Gondar, and Adwa.',
      'How do coffee ceremonies, regional cuisines, and UNESCO-listed cultural traditions connect across Ethiopia?',
    ],
  },
  {
    id: 'tourism',
    label: 'Tourism',
    subtitle: 'National Destination Discovery, Heritage Circuits, Nature & Travel Advisories',
    overview:
      'Comprehensive regional and thematic travel discovery across Ethiopia—covering UNESCO cultural and natural heritage, highland national parks, Rift Valley crater lakes, rock-hewn sanctuaries, adventure circuits, and official access corridors.',
    highlights: [
      'Multi-destination regional directories (Oromia, Amhara, Tigray, Sidama, South Ethiopia, Afar, Harari, Addis Ababa)',
      'Verified geographic coordinates paired with the interactive Ethiopia Intelligence Map',
      'Zero fabricated hotels, tour prices, or unverified opening hours',
    ],
    categories: [
      { id: 'all', label: 'All Destinations' },
      { id: 'historical_cultural', label: 'Historical & Cultural' },
      { id: 'nature_wildlife', label: 'Nature & Wildlife' },
      { id: 'religious_heritage', label: 'Religious Heritage' },
      { id: 'ecotourism', label: 'Ecotourism & Adventure' },
      { id: 'travel_routes', label: 'Routes & Itineraries' },
      { id: 'travel_advisory', label: 'Advisories & Services' },
    ],
    suggestedPrompts: [
      'What are the top documented destinations in Oromia including Bale Mountains, Sof Omar, Bishoftu, and Jimma?',
      'Compare Ethiopia’s Northern Historical Route and Southern Rift Valley & Coffee Circuit.',
      'Which Ethiopian sites are inscribed on the UNESCO World Heritage List?',
    ],
    disclaimer:
      'Visitor Advisory Notice: Private hotel rates, local guide fees, and regional road security conditions change frequently and are never invented on KAKU. Always verify current travel advisories and book through licensed Ethiopian operators.',
  },
  {
    id: 'economy',
    label: 'Economy',
    subtitle: 'Macroeconomic Indicators, Sector Structure, FX Reform, Trade & Inflation Intelligence',
    overview:
      'Tracks Ethiopia’s macroeconomic fundamentals—GDP growth, nominal GDP, GDP per capita, agriculture/industry/services shares, exports vs imports, monetary & exchange-rate reform, IMF ECF milestones, and explicit separation of actual vs forecast vs pending official data.',
    highlights: [
      'Live World Bank Open Data & IMF DataMapper API indicators clearly separated from baseline notes',
      'Explicit distinction between historical actuals, WEO forecasts, and pending ESS domestic portal feeds',
      'Connected directly to NBE July 2024 FX reform directives and cross-source corroboration',
    ],
    categories: [
      { id: 'all', label: 'All Economic Pillars' },
      { id: 'macro_structure', label: 'Macro & Sector Structure' },
      { id: 'monetary_fx', label: 'Currency, FX & Inflation' },
      { id: 'external_trade', label: 'Exports, Imports & Trade' },
      { id: 'digital_finance', label: 'Financial & Digital Economy' },
    ],
    suggestedPrompts: [
      'Compare official and independent perspectives on Ethiopia’s July 2024 exchange rate reform.',
      'What are Ethiopia’s agriculture, industry, and services shares of GDP according to World Bank data?',
      'Explain Ethiopia’s IMF Extended Credit Facility ($3.4B) and inflation outlook.',
    ],
  },
  {
    id: 'business',
    label: 'Business & Trade',
    subtitle: 'Enterprises, Commodity Exchange, Export Corridors, Logistics & Market Intelligence',
    overview:
      'Connects Ethiopian export value chains, the Ethiopia Commodity Exchange (ECX), multimodal dry-port logistics (Modjo & Dire Dawa), customs procedures, and major domestic enterprises—while strictly isolating paid commercial listings from factual AI answers.',
    highlights: [
      'Links agricultural & industrial suppliers with customs, NBE FX retention, and rail/dry-port corridors',
      'Commercial directory entries are strictly separated from editorial verification and RAG ranking',
    ],
    categories: [
      { id: 'all', label: 'All Business Pillars' },
      { id: 'commodities_trade', label: 'Commodities & ECX' },
      { id: 'logistics_customs', label: 'Logistics, Dry Ports & Customs' },
      { id: 'enterprises', label: 'Major Enterprises & Banking' },
      { id: 'regulations', label: 'Licensing & Trade Rules' },
    ],
    suggestedPrompts: [
      'How do Ethiopian coffee exporters operate between ECX, ECTA traceability, and direct export?',
      'Explain how Modjo Dry Port and the Addis–Djibouti railway serve Ethiopian importers and exporters.',
    ],
  },
  {
    id: 'investment',
    label: 'Investment',
    subtitle: 'Investment Proclamation 1180/2020, EIC Licensing, Industrial Parks, SEZs & Risks',
    overview:
      'Investment intelligence hub covering Ethiopia’s negative-list market access framework under Proclamation No. 1180/2020 and Regulation No. 474/2020, Ethiopian Investment Commission (EIC) licensing, Special Economic Zones (SEZs), priority growth sectors, and risk factors.',
    highlights: [
      'Distinguishes official government statutory rules from KAKU analytical context',
      'Covers Hawassa, Bole Lemi, Adama, and Dire Dawa Free Trade Zone frameworks',
    ],
    categories: [
      { id: 'all', label: 'All Investment Topics' },
      { id: 'legal_procedures', label: 'Laws & EIC Procedures' },
      { id: 'industrial_parks_sez', label: 'Industrial Parks & SEZs' },
      { id: 'priority_sectors', label: 'Priority Sectors' },
      { id: 'risks_compliance', label: 'FX, Risks & Compliance' },
    ],
    suggestedPrompts: [
      'How can a foreign investor establish a company in Ethiopia under Proclamation No. 1180/2020?',
      'Explain Hawassa Industrial Park and Ethiopia’s Special Economic Zone framework.',
    ],
    disclaimer:
      'Investment Informational Notice: Regulatory summaries on KAKU provide research context only and do not constitute legal counsel or investment advice. Always verify active directives with EIC and NBE.',
  },
  {
    id: 'education',
    label: 'Education & Careers',
    subtitle: 'Public Universities, TVET System, Research Institutes, Scholarships & Skills',
    overview:
      'Directory and analysis of Ethiopia’s higher education ecosystem (45+ public universities led by Addis Ababa University, Jimma, Hawassa, Bahir Dar, Mekelle, Haramaya, ASTU), TVET workforce training, agricultural & health research centers, and verified admission/scholarship channels.',
    highlights: [
      'Tracks autonomous university governance reforms and Crossref scholarly research outputs',
      'Advises verifying active scholarship windows directly with host institutions and ETA',
    ],
    categories: [
      { id: 'all', label: 'All Education Topics' },
      { id: 'universities', label: 'Public Universities' },
      { id: 'tvet_careers', label: 'TVET & Workforce Skills' },
      { id: 'research_institutes', label: 'Research Institutes' },
      { id: 'admissions_scholarships', label: 'Admissions & Scholarships' },
    ],
    suggestedPrompts: [
      'Profile Ethiopia’s flagship public research universities and autonomous governance at AAU.',
      'How do TVET programs and agricultural research institutes like EIAR support Ethiopia’s workforce?',
    ],
  },
  {
    id: 'health',
    label: 'Health & Society',
    subtitle: 'Healthcare Tiers, Referral Hospitals, EPHI, Public Health & WASH Intelligence',
    overview:
      'Institutional health intelligence covering Ethiopia’s three-tier healthcare delivery architecture, the Health Extension Program, major federal & regional referral hospitals, EPHI public health programs, and water/sanitation indicators.',
    highlights: [
      'Connected to live WHO RSS monitoring and peer-reviewed Ethiopian medical research via Crossref',
      'Strictly institutional & educational public health data — never medical advice',
    ],
    categories: [
      { id: 'all', label: 'All Health Topics' },
      { id: 'health_system', label: 'Healthcare System & HEP' },
      { id: 'hospitals_facilities', label: 'Referral Hospitals & Centers' },
      { id: 'public_health_wash', label: 'Public Health & WASH' },
    ],
    suggestedPrompts: [
      'How is Ethiopia’s three-tier healthcare system structured across health posts, general hospitals, and referral hospitals?',
      'What roles do the Ethiopian Public Health Institute (EPHI) and WHO play in Ethiopia?',
    ],
    disclaimer:
      'Medical & Public Health Disclaimer: KAKU Ethiopia publishes institutional, policy, and statistical health information only. It never provides clinical diagnosis, medical treatment, or individual health advice.',
  },
  {
    id: 'living',
    label: 'Living & Working',
    subtitle: 'Relocation, Work Permits, Cities, Housing Districts, Banking & Mobile Services',
    overview:
      'Practical, dated, source-linked intelligence for citizens, researchers, international professionals, and the Ethiopian diaspora navigating residency/work permits, Ethiopian Origin ID (Yellow Card), banking, Telebirr/M-Pesa digital services, urban transit, and utilities.',
    highlights: [
      'Explicitly separates verified official procedures from variable private market costs',
      'Covers Addis Ababa, Hawassa, Adama, Bahir Dar, and Dire Dawa urban living fundamentals',
    ],
    categories: [
      { id: 'all', label: 'All Living Guides' },
      { id: 'permits_diaspora', label: 'Permits & Diaspora ID' },
      { id: 'cities_housing_transit', label: 'Cities, Housing & Transit' },
      { id: 'banking_digital', label: 'Banking, Mobile & Utilities' },
    ],
    suggestedPrompts: [
      'What practical steps apply to work permits, residency, and digital payments when living in Addis Ababa?',
      'How do Telebirr, M-Pesa Ethiopia, and commercial banks support everyday payments in Ethiopia?',
    ],
  },
  {
    id: 'news',
    label: 'News & Developments',
    subtitle: 'Multi-Source National, Regional, Economic, Infrastructure & Policy Monitoring',
    overview:
      'Real-time news and institutional development monitoring across Ethiopian official agencies (ENA, NBE), independent business press (Addis Fortune, Capital Ethiopia, Ethiopian Monitor, AllAfrica), and international media (BBC, DW, Al Jazeera, UN News, WHO)—strictly attributing summaries and highlighting disputes.',
    highlights: [
      'Metadata & brief summary storage respecting copyright and publisher attribution',
      'Cross-source wire-echo deduplication and conflicting claim flags',
    ],
    categories: [
      { id: 'all', label: 'All News Feeds' },
      { id: 'source_ecosystem', label: 'Media & Attribution Policy' },
    ],
    suggestedPrompts: [
      'Summarize recent verified economic, energy, and regional news developments in Ethiopia.',
      'How does KAKU separate official announcements from independent Ethiopian and international reporting?',
    ],
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure & Projects',
    subtitle: 'Energy Dams, Standard Gauge Rail, Expressways, Aviation Hubs, Dry Ports & Telecom',
    overview:
      'Dedicated infrastructure intelligence combining tracked national mega-projects (GERD, Koysha, Addis–Djibouti Railway, Modjo–Hawassa Expressway, Hawassa Industrial Park, Bishoftu Greenfield Airport) with energy, dry-port, water, and 5G telecom backbone profiles.',
    highlights: [
      'Controlled lifecycle statuses separating Announced/Procurement from Under Construction and Operational',
      'Integrated directly with verified project coordinates on the Ethiopia Intelligence Map',
    ],
    categories: [
      { id: 'all', label: 'All Infrastructure' },
      { id: 'energy_dams', label: 'Hydropower & Grid' },
      { id: 'transport_corridors', label: 'Rail, Roads & Dry Ports' },
      { id: 'aviation_telecom_urban', label: 'Aviation, Telecom & Urban' },
    ],
    suggestedPrompts: [
      'What is the verified status and regional grid role of GERD and Koysha hydroelectric projects?',
      'Explain Ethiopia’s transport backbone across the Addis–Djibouti railway, Modjo–Hawassa expressway, and Bishoftu airport.',
    ],
  },
  {
    id: 'government',
    label: 'Government & Policy',
    subtitle: 'Federal Institutions, Ministries, Proclamations, Policies & Portal Reachability',
    overview:
      'Institutional and public policy guide mapping Ethiopia’s constitutional federal-regional structure, regulatory mandates (NBE, EIC, MoF, ESS, ECTA, MoTRI), landmark economic and investment laws, and transparent portal reachability diagnostics.',
    highlights: [
      'Maps statutory mandates without partisan commentary',
      'Transparently documents which government portals expose live feeds vs cloud-unreachable domains',
    ],
    categories: [
      { id: 'all', label: 'All Governance Topics' },
      { id: 'institutions', label: 'Federal & Regional Bodies' },
      { id: 'laws_policies', label: 'Proclamations & Reforms' },
      { id: 'portal_audit', label: 'Official Portal Audit' },
    ],
    suggestedPrompts: [
      'Explain the institutional roles of NBE, EIC, Ministry of Finance, and Ethiopian Statistical Service.',
      'What key proclamations govern foreign investment, SEZs, and capital markets in Ethiopia?',
    ],
  },
  {
    id: 'agriculture',
    label: 'Agriculture & Resources',
    subtitle: 'Arabica Coffee, Oilseeds, Horticulture, Cereals, Livestock, Forestry, Mining & Water',
    overview:
      'Connects Ethiopia’s agricultural backbone (employing the majority of citizens and generating leading goods exports) with natural resources, river basins, mineral reserves, climate-resilient agronomy research (EIAR), and export corridors.',
    highlights: [
      'Links regional highland coffee (Oromia, Sidama, Gedeo, Jimma) to ECTA, ECX, Modjo Dry Port, and World Bank trade data',
      'Covers irrigated wheat, teff, sesame/oilseeds, livestock, floriculture, mining, and biodiversity',
    ],
    categories: [
      { id: 'all', label: 'All Resource Pillars' },
      { id: 'export_crops', label: 'Coffee & Export Crops' },
      { id: 'food_crops_livestock', label: 'Cereals & Livestock' },
      { id: 'forestry_biodiversity', label: 'Forestry & Water' },
      { id: 'mining_minerals', label: 'Mining & Minerals' },
    ],
    suggestedPrompts: [
      'Connect Ethiopian Arabica coffee across growing regions, EIAR research, ECX/ECTA regulation, and export logistics.',
      'What are Ethiopia’s major non-coffee agricultural exports, livestock resources, and mining sectors?',
    ],
  },
];

export const ETHIOPIA_REGIONS_DATA = [
  {
    slug: 'addis-ababa',
    name: 'Addis Ababa',
    localNames: { am: 'አዲስ አበባ', om: 'Finfinne' },
    capital: 'Addis Ababa (Federal Capital)',
    status: 'chartered_city',
    majorZones: ['11 Sub-Cities (Bole, Kirkos, Yeka, Arada, Lideta, Nifas Silk-Lafto, Kolfe Keranio, Gullele, Akaky Kaliti, Addis Ketema, Lemi Kura)'],
    majorTowns: ['Bole', 'Piassa / Arada', 'Kazanchis', 'Akaki Kality'],
    languagesSpoken: ['Amharic', 'Afaan Oromoo', 'Tigrigna', 'Guragigna', 'English (diplomatic/working)'],
    communities: ['Cosmopolitan national & international diplomatic hub representing communities from across Ethiopia'],
    geographySummary: 'Highland plateau city situated around 2,355m elevation at the foothills of Mount Entoto within the central Ethiopian highlands.',
    economyHighlights: 'Services, financial headquarters (NBE, CBE, private banks), Ethiopian Airlines global hub, Bole Lemi Industrial Park, real estate, and African Union / UNECA diplomacy.',
    agricultureHighlights: 'Peri-urban vegetable/dairy belts and national agricultural commodity clearinghouse (ECX headquarters).',
    tourismHighlights: 'National Museum (Lucy/Dinkinesh), Entoto Park, Holy Trinity Cathedral, Unity Park, Ethnological Museum (AAU), Merkato.',
    educationHighlights: 'Addis Ababa University (flagship autonomous public university), Addis Ababa Science & Technology University (AASTU), St. Paul’s Millennium Medical College.',
    coverageStatus: 'well_covered',
    dataGapsNote: 'Municipal-level utility tariffs and sub-city administrative forms vary frequently; verify directly with city bureaus.',
    latitude: 8.9806,
    longitude: 38.7578,
    sourceName: 'Ethiopian Statistical Service & Federal Charter Reference',
    sourceUrl: 'https://ess.gov.et/',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'oromia',
    name: 'Oromia Regional State',
    localNames: { am: 'ኦሮሚያ', om: 'Oromiyaa' },
    capital: 'Addis Ababa / Adama (Administrative & Regional Hubs)',
    status: 'regional_state',
    majorZones: ['Jimma', 'Bale', 'East Shewa', 'West Shewa', 'Arsi', 'Guji', 'East Wollega', 'West Arsi', 'East Hararghe'],
    majorTowns: ['Adama', 'Bishoftu', 'Jimma', 'Shashamane', 'Nekemte', 'Robe (Bale)', 'Ambo', 'Modjo'],
    languagesSpoken: ['Afaan Oromoo (Official Regional Working Language)', 'Amharic'],
    communities: ['Oromo (diverse cultural subgroups including Borana, Guji, Arsi, Bale, Shewa, Wollega, Jimma, Hararghe)', 'urban multi-ethnic towns'],
    geographySummary: 'Ethiopia’s largest region by area and population, stretching from western rainforests across the Rift Valley and Bale Mountains to eastern Hararghe highlands.',
    economyHighlights: 'Modjo Dry Port, Adama Industrial Park, Bishoftu Greenfield Mega-Airport site, Rift Valley floriculture, and Modjo–Hawassa Expressway.',
    agricultureHighlights: 'Leading producer of Arabica coffee (Jimma, Guji, Wollega, Hararghe), wheat/teff/barley (Arsi-Bale), horticulture (Ziway/Bishoftu), and livestock.',
    tourismHighlights: 'Bale Mountains National Park (UNESCO), Sof Omar Caves, Bishoftu Crater Lakes, Lake Langano, Wenchi Crater Lake, King Aba Jifar Palace.',
    educationHighlights: 'Jimma University, Haramaya University, Adama Science & Technology University (ASTU), Ambo University, Madda Walabu University.',
    coverageStatus: 'well_covered',
    dataGapsNote: 'Regional woreda-level business registries and rural road status require local verification.',
    latitude: 8.54,
    longitude: 39.27,
    sourceName: 'Oromia Regional & UNESCO / World Bank Reference',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'amhara',
    name: 'Amhara Regional State',
    localNames: { am: 'አማራ', om: 'Amaaraa' },
    capital: 'Bahir Dar',
    status: 'regional_state',
    majorZones: ['North Gondar', 'South Gondar', 'West Gojjam', 'East Gojjam', 'North Wollo', 'South Wollo', 'North Shewa', 'Awi', 'Wag Hemra'],
    majorTowns: ['Bahir Dar', 'Gondar', 'Dessie', 'Debre Berhan', 'Lalibela', 'Kombolcha', 'Debre Markos'],
    languagesSpoken: ['Amharic', 'Awingi (Agew)', 'Himtigna', 'Afaan Oromoo (Oromia Special Zone)'],
    communities: ['Amhara', 'Agew (Awi & Himra)', 'Argobba', 'Oromo (Kemise/Special Zone)'],
    geographySummary: 'Northern and central highlands encompassing Lake Tana (source of the Blue Nile / Abay), Simien Mountains massif (Ras Dashen 4,550m), and Rift escarpments.',
    economyHighlights: 'Kombolcha & Debre Berhan industrial corridors, agro-processing, tourism services, and northwest agricultural trade.',
    agricultureHighlights: 'Major teff, sesame (Metema corridor), sorghum, chickpea, highland barley, and livestock production.',
    tourismHighlights: 'Lalibela Rock-Hewn Churches (UNESCO), Simien Mountains National Park (UNESCO), Fasil Ghebbi Gondar (UNESCO), Lake Tana Monasteries & Blue Nile Falls.',
    educationHighlights: 'Bahir Dar University, University of Gondar, Wollo University, Debre Berhan University, Debre Markos University.',
    coverageStatus: 'partial',
    dataGapsNote: 'Intercity road access and visitor conditions in parts of Amhara require verifying current travel advisories before travel.',
    latitude: 11.5742,
    longitude: 37.3614,
    sourceName: 'UNESCO World Heritage & Ethiopian Regional Baseline',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tigray',
    name: 'Tigray Regional State',
    localNames: { am: 'ትግራይ' },
    capital: 'Mekelle',
    status: 'regional_state',
    majorZones: ['Central Tigray', 'Eastern Tigray', 'Southern Tigray', 'North Western Tigray', 'Western Tigray', 'Mekelle Special Zone'],
    majorTowns: ['Mekelle', 'Axum', 'Adigrat', 'Shire', 'Adwa', 'Wukro'],
    languagesSpoken: ['Tigrigna', 'Kunama', 'Saho (Irob)'],
    communities: ['Tigray', 'Irob', 'Kunama'],
    geographySummary: 'Northern highland plateau featuring sandstone massifs (Gheralta), Tekeze gorge, and ancient Aksumite agricultural terraces.',
    economyHighlights: 'Post-conflict reconstruction, Mekelle cement & manufacturing clusters, sesame trade, and heritage tourism recovery.',
    agricultureHighlights: 'Humera white sesame lowlands, sorghum, teff, honey, and dryland soil-water conservation.',
    tourismHighlights: 'Axum Archaeological Site (UNESCO), Gheralta rock-hewn cliff churches, Al-Nejashi Mosque, Yeha Temple.',
    educationHighlights: 'Mekelle University, Axum University, Adigrat University.',
    coverageStatus: 'partial',
    dataGapsNote: 'Post-conflict economic statistics, transport schedules, and regional portal feeds remain incomplete.',
    latitude: 13.4967,
    longitude: 39.4753,
    sourceName: 'UNESCO & Regional Reconstruction Reporting',
    sourceUrl: 'https://whc.unesco.org/en/list/15',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'sidama',
    name: 'Sidama Regional State',
    localNames: { am: 'ሲዳማ', om: 'Sidaama' },
    capital: 'Hawassa',
    status: 'regional_state',
    majorZones: ['Central Sidama', 'Eastern Sidama', 'Northern Sidama', 'Southern Sidama'],
    majorTowns: ['Hawassa', 'Yirgalem', 'Aleta Wondo', 'Bensa (Daye)'],
    languagesSpoken: ['Sidamu Afoo (Sidaamu Afoo)', 'Amharic'],
    communities: ['Sidama'],
    geographySummary: 'Rift Valley lakefront around Lake Hawassa rising steeply into fertile Afro-montane coffee highlands above 2,200m.',
    economyHighlights: 'Hawassa Industrial Park (SEZ textile & apparel exports), Yirgalem Agro-Industrial Park, hospitality, and washed specialty coffee exports.',
    agricultureHighlights: 'World-renowned Sidama washed Arabica coffee, enset (false banana) food security systems, avocado, and horticulture.',
    tourismHighlights: 'Lake Hawassa, Fichee-Chambalaalla New Year (UNESCO Intangible Heritage), coffee-forest highland tours.',
    educationHighlights: 'Hawassa University, Wondo Genet College of Forestry & Natural Resources.',
    coverageStatus: 'well_covered',
    dataGapsNote: 'Sub-regional cooperative export volumes require direct ECTA/regional bureau reporting.',
    latitude: 7.0621,
    longitude: 38.4763,
    sourceName: 'EIC & UNESCO Intangible Heritage Reference',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'south-ethiopia',
    name: 'South Ethiopia Regional State',
    localNames: { am: 'ደቡብ ኢትዮጵያ' },
    capital: 'Wolaita Sodo / Arba Minch (Regional Administrative Centers)',
    status: 'regional_state',
    majorZones: ['Wolayta', 'Gamo', 'Gofa', 'Gedeo', 'South Omo', 'Konso', 'Alle', 'Basketo', 'Burji', 'Derashe', 'Ari'],
    majorTowns: ['Arba Minch', 'Wolaita Sodo', 'Dilla', 'Yirgacheffe', 'Jinka', 'Karat (Konso)'],
    languagesSpoken: ['Wolayttatto', 'Gamo', 'Gedeoffa', 'Konso', 'Aari', 'Hamar', 'Amharic'],
    communities: ['Wolayta', 'Gamo', 'Gedeo', 'Konso', 'Hamar', 'Mursi', 'Karo', 'Dassanech', 'Ari', 'Gofa'],
    geographySummary: 'Encompasses Rift Valley lakes Abaya & Chamo, Gedeo agroforestry highlands, Konso dry-stone terraced hills, and the Lower Omo River basin.',
    economyHighlights: 'Specialty Arabica coffee exports (Yirgacheffe), banana/fruit agriculture, cultural & eco-tourism, and cross-border trade toward Kenya.',
    agricultureHighlights: 'Yirgacheffe washed Arabica coffee, Gedeo enset-coffee agroforestry, lowland tropical fruits, and pastoral livestock.',
    tourismHighlights: 'Gedeo Cultural Landscape (UNESCO), Konso Cultural Landscape (UNESCO), Lower Valley of the Omo (UNESCO), Nechisar National Park.',
    educationHighlights: 'Arba Minch University, Wolaita Sodo University, Dilla University, Jinka University.',
    coverageStatus: 'partial',
    dataGapsNote: 'Newly restructured regional administrative data (formed 2023) is still being consolidated across official portals.',
    latitude: 6.0333,
    longitude: 37.55,
    sourceName: 'UNESCO & Ethiopian Federal Structure Reference',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'central-ethiopia',
    name: 'Central Ethiopia Regional State',
    localNames: { am: 'ማዕከላዊ ኢትዮጵያ' },
    capital: 'Hosaena',
    status: 'regional_state',
    majorZones: ['Hadiya', 'Gurage', 'East Gurage', 'Kembata', 'Siltie', 'Halaba', 'Yem Special Woreda'],
    majorTowns: ['Hosaena', 'Wolkite', 'Butajira', 'Worabe', 'Durame'],
    languagesSpoken: ['Hadiyyisa', 'Guragigna varieties', 'Kembatissa', 'Siltigna', 'Amharic'],
    communities: ['Hadiya', 'Gurage', 'Siltie', 'Kembata', 'Halaba', 'Yem', 'Mareqo'],
    geographySummary: 'Densely populated central-southern highlands west of the Rift Valley between the Omo-Gibe watershed and Rift lakes.',
    economyHighlights: 'Strong domestic entrepreneurship, trade networks, agro-processing, and remittance-supported urban centers.',
    agricultureHighlights: 'Enset cultivation, teff, wheat, red pepper (Halaba/Mareqo), coffee, and dairy.',
    tourismHighlights: 'Tiya Megalithic Stele Field (UNESCO, nearby/corridor), Gurage cultural settlements, cultural culinary heritage.',
    educationHighlights: 'Wachemo University (Hosaena), Wolkite University, Werabe University.',
    coverageStatus: 'limited',
    dataGapsNote: 'Established in 2023 from the former SNNPR; dedicated regional digital datasets and live feeds are not yet published online.',
    latitude: 7.55,
    longitude: 37.85,
    sourceName: 'Federal Regional Structure Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'south-west-ethiopia',
    name: 'South West Ethiopia Peoples’ Region',
    localNames: { am: 'ደቡብ ምዕራብ ኢትዮጵያ' },
    capital: 'Bonga / Tepi / Mizan Aman (Regional Administrative Centers)',
    status: 'regional_state',
    majorZones: ['Kaffa', 'Sheka', 'Bench Sheko', 'Dawro', 'West Omo', 'Konta'],
    majorTowns: ['Bonga', 'Mizan Aman', 'Tepi', 'Tercha'],
    languagesSpoken: ['Kafi Noonoo', 'Shekinono', 'Benchnon', 'Dawrotsuwa', 'Me’en', 'Amharic'],
    communities: ['Kaffa', 'Sheka', 'Bench', 'Dawro', 'Me’en', 'Suri', 'Konta', 'Dizi'],
    geographySummary: 'Lush southwestern Afromontane biosphere reserves and Kaffa wild forest coffee cradle bordered by the Omo and Baro-Akobo basins.',
    economyHighlights: 'Wild forest coffee, spices (cardamom/korarima, turmeric, black pepper), honey, tea plantations, and Koysha hydropower corridor.',
    agricultureHighlights: 'UNESCO Kaffa Biosphere Reserve forest Arabica coffee, Tepi spices & tea, apiculture.',
    tourismHighlights: 'Kaffa Coffee Biosphere Reserve, Bonga forest trails, Chebera Churchura National Park, Koysha Eco-Tourism corridor.',
    educationHighlights: 'Mizan-Tepi University, Bonga University.',
    coverageStatus: 'limited',
    dataGapsNote: 'Formed via 2021 referendum; granular zone/woreda enterprise and climate series remain sparsely digitized.',
    latitude: 7.267,
    longitude: 36.233,
    sourceName: 'UNESCO Biosphere & Regional Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'somali',
    name: 'Somali Regional State',
    localNames: { am: 'ሶማሌ', om: 'Soomaalii' },
    capital: 'Jigjiga',
    status: 'regional_state',
    majorZones: ['Fafan', 'Sitti', 'Jarar', 'Korahe', 'Shabelle', 'Afder', 'Liban', 'Dollo', 'Erer', 'Nogob', 'Daawa'],
    majorTowns: ['Jigjiga', 'Gode', 'Kebri Dehar', 'Degehabur', 'Shinile'],
    languagesSpoken: ['Af-Somali (Official Regional Working Language)', 'Amharic'],
    communities: ['Somali'],
    geographySummary: 'Eastern and southeastern semi-arid lowlands and plains crossed by the Wabe Shebelle, Genale, and Dawa river valleys.',
    economyHighlights: 'Livestock trade, Ogaden Basin natural gas exploration, cross-border commercial corridors toward Somaliland/Berbera and Djibouti.',
    agricultureHighlights: 'Pastoral & agro-pastoral camel, cattle, sheep and goat husbandry, frankincense/myrrh resins, and irrigated riverine farming near Gode.',
    tourismHighlights: 'Cultural heritage of Jigjiga, Karanle / Karamara highlands, Wabe Shebelle river landscapes.',
    educationHighlights: 'Jigjiga University, Kebri Dehar University.',
    coverageStatus: 'limited',
    dataGapsNote: 'Sub-regional pastoral market prices and cross-border trade volumes are not available via automated APIs.',
    latitude: 9.35,
    longitude: 42.8,
    sourceName: 'Ethiopian Federal & Pastoral Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'afar',
    name: 'Afar Regional State',
    localNames: { am: 'አፋር', om: 'Afaar' },
    capital: 'Semera',
    status: 'regional_state',
    majorZones: ['Awsi Rasu (Zone 1)', 'Kilbet Rasu (Zone 2)', 'Gabi Rasu (Zone 3)', 'Fanti Rasu (Zone 4)', 'Hari Rasu (Zone 5)'],
    majorTowns: ['Semera', 'Asaita', 'Awash Sebat Kilo', 'Logiya', 'Gewane'],
    languagesSpoken: ['Qafaraf (Afar)', 'Amharic'],
    communities: ['Afar', 'Argobba'],
    geographySummary: 'Northeastern Afar Triple Junction containing the Danakil Depression (below sea level), active Erta Ale volcano, and the Lower Awash Valley.',
    economyHighlights: 'Djibouti–Semera–Mille road freight corridor, salt extraction, potash & geothermal exploration, Awash irrigated sugar/cotton.',
    agricultureHighlights: 'Pastoral livestock mobility along the Awash River floodplain and date-palm/irrigated farming.',
    tourismHighlights: 'Danakil Depression (Dallol & Erta Ale), Lower Valley of the Awash (UNESCO — Lucy/Dinkinesh), Awash National Park.',
    educationHighlights: 'Samara University.',
    coverageStatus: 'partial',
    dataGapsNote: 'Extreme heat & remote desert logistics require specialized licensed operators and regional security checks.',
    latitude: 11.792,
    longitude: 41.008,
    sourceName: 'UNESCO Lower Awash & Regional Reference',
    sourceUrl: 'https://whc.unesco.org/en/list/10',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'benishangul-gumuz',
    name: 'Benishangul-Gumuz Regional State',
    localNames: { am: 'ቤኒሻንጉል ጉሙዝ' },
    capital: 'Assosa',
    status: 'regional_state',
    majorZones: ['Assosa', 'Metekel', 'Kamashi', 'Mao-Komo Special Woreda'],
    majorTowns: ['Assosa', 'Gilgel Beles', 'Guba', 'Bambasi'],
    languagesSpoken: ['Berta', 'Gumuz', 'Shinasha', 'Mao', 'Komo', 'Amharic'],
    communities: ['Berta', 'Gumuz', 'Shinasha', 'Mao', 'Komo'],
    geographySummary: 'Northwestern lowlands along the Sudan border traversed by the Blue Nile (Abay) and Beles rivers.',
    economyHighlights: 'Host of the Grand Ethiopian Renaissance Dam (GERD) at Guba, alluvial gold mining, bamboo, and oilseed agriculture.',
    agricultureHighlights: 'Sesame, sorghum, bamboo forestry, mango, and lowland horticulture.',
    tourismHighlights: 'Blue Nile / GERD valley landscapes, cultural music traditions of Berta and Gumuz communities.',
    educationHighlights: 'Assosa University.',
    coverageStatus: 'limited',
    dataGapsNote: 'Regional mineral production and local infrastructure data outside GERD have limited public digital reporting.',
    latitude: 10.0667,
    longitude: 34.5333,
    sourceName: 'Ethiopian Federal & GERD Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'gambela',
    name: 'Gambela Peoples’ Regional State',
    localNames: { am: 'ጋምቤላ' },
    capital: 'Gambela',
    status: 'regional_state',
    majorZones: ['Anywaa', 'Nuer', 'Majang', 'Itang Special Woreda'],
    majorTowns: ['Gambela', 'Itang', 'Meti', 'Jikawo'],
    languagesSpoken: ['Nuer (Thok Naath)', 'Anuak (Dha Anywaa)', 'Majang', 'Amharic'],
    communities: ['Anuak (Anywaa)', 'Nuer', 'Majang', 'Opo', 'Komo'],
    geographySummary: 'Western lowland floodplains along the Baro, Akobo, and Gilo rivers feeding the White Nile system, bordered by Majang highland forests.',
    economyHighlights: 'Cross-border trade toward South Sudan, alluvial gold, fishery, rice/maize agro-ecology, and conservation.',
    agricultureHighlights: 'Wetland rice, maize, sorghum, sesame, Majang forest coffee & honey.',
    tourismHighlights: 'Gambela National Park (white-eared kob wildlife migration) and Baro River boat corridor.',
    educationHighlights: 'Gambella University.',
    coverageStatus: 'limited',
    dataGapsNote: 'Wildlife counts, flood-season transport access, and commercial farm data have limited automated feeds.',
    latitude: 8.25,
    longitude: 34.5833,
    sourceName: 'Ethiopian Federal & Conservation Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'harari',
    name: 'Harari People’s Regional State',
    localNames: { am: 'ሐረሪ' },
    capital: 'Harar',
    status: 'regional_state',
    majorZones: ['9 Urban & Rural Woredas (Jegol / Aboker / Amir Nur / Sofi / Erer / Shenkor / Jin’ela / Hakim / Dire Teyara)'],
    majorTowns: ['Harar'],
    languagesSpoken: ['Harari (Gey Sinan)', 'Afaan Oromoo', 'Amharic'],
    communities: ['Harari', 'Oromo', 'Amhara'],
    geographySummary: 'Compact eastern highland region surrounding the 16th-century fortified walled town of Harar Jugol.',
    economyHighlights: 'Specialty Harar coffee trade, heritage tourism, artisanal crafts, and eastern commercial brokerage.',
    agricultureHighlights: 'Harar coffee corridors, khat, mangoes, and sorghum in surrounding woredas.',
    tourismHighlights: 'Harar Jugol Fortified Historic Town (UNESCO), Rimbaud House, Sherif Harar City Museum, hyena-feeding cultural tradition.',
    educationHighlights: 'Haramaya University (adjacent Harar/Haramaya campus network) and Harar Health Science College.',
    coverageStatus: 'well_covered',
    dataGapsNote: 'Conservation and visitor arrival counts are reported intermittently by heritage offices.',
    latitude: 9.3139,
    longitude: 42.1181,
    sourceName: 'UNESCO Harar Jugol Register',
    sourceUrl: 'https://whc.unesco.org/en/list/1189',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'dire-dawa',
    name: 'Dire Dawa City Administration',
    localNames: { am: 'ድሬዳዋ', om: 'Dirre Dhawaa' },
    capital: 'Dire Dawa',
    status: 'chartered_city',
    majorZones: ['9 Urban Kebeles & 38 Rural Kebeles'],
    majorTowns: ['Dire Dawa (Kezira & Megala)'],
    languagesSpoken: ['Afaan Oromoo', 'Af-Somali', 'Amharic', 'Harari'],
    communities: ['Oromo', 'Somali', 'Amhara', 'Harari', 'Gurage'],
    geographySummary: 'Semi-arid eastern valley gateway situated at the foot of the Hararghe escarpment on the historic 1902 Addis–Djibouti railway line.',
    economyHighlights: 'Dire Dawa Free Trade Zone, industrial park, dry port, cement & food manufacturing, and rail logistics toward Djibouti.',
    agricultureHighlights: 'Citrus fruits, coffee grading/transit, and eastern livestock trade.',
    tourismHighlights: 'Historic Ethio-Djibouti Railway Quarter (Kezira), Legoda Rock Art Caves, Kafira Market.',
    educationHighlights: 'Dire Dawa University.',
    coverageStatus: 'well_covered',
    dataGapsNote: 'Free Trade Zone tenant occupancy updates require direct IPDC/FTZ release tracking.',
    latitude: 9.5931,
    longitude: 41.8661,
    sourceName: 'Ethiopian Investment & Logistics Reference',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2026-11-20',
  },
];

export interface DomainProfileSeed {
  slug: string;
  domain: string;
  category: string;
  subcategory: string;
  title: string;
  alternativeNames?: string[];
  region: string;
  zoneOrCity?: string;
  latitude?: number;
  longitude?: number;
  summary: string;
  details: {
    historicalSignificance?: string;
    culturalSignificance?: string;
    naturalAttractions?: string[];
    thingsToDo?: string[];
    nearbyDestinations?: string[];
    transportAccess?: string;
    accommodationNote?: string;
    bestSeason?: string;
    travelAdvisory?: string;
    photos?: Array<{ url: string; caption?: string; alt?: string; photographer?: string; sourceName?: string; sourceUrl?: string; license?: string; licenseUrl?: string; verifiedAt?: string }>;
    languageFamily?: string;
    writingSystem?: string;
    regionalUse?: string;
    officialWebsite?: string;
    keyPrograms?: string[];
    sectorScope?: string;
    regulatoryBasis?: string;
    dataAvailabilityNote?: string;
    woreda?: string;
    locality?: string;
    kebele?: string;
    village?: string;
    settlementType?: 'urban' | 'rural' | 'mixed';
    localServices?: {
      transport?: Array<{ name: string; serviceType?: string; address?: string; phone?: string; website?: string; bookingUrl?: string; priceNote?: string; hoursNote?: string; description?: string; sourceName?: string; sourceUrl?: string; verificationStatus?: string; lastVerifiedAt?: string }>;
      accommodation?: Array<{ name: string; serviceType?: string; address?: string; phone?: string; website?: string; bookingUrl?: string; priceNote?: string; hoursNote?: string; description?: string; sourceName?: string; sourceUrl?: string; verificationStatus?: string; lastVerifiedAt?: string }>;
      guides?: Array<{ name: string; serviceType?: string; address?: string; phone?: string; website?: string; bookingUrl?: string; priceNote?: string; hoursNote?: string; description?: string; sourceName?: string; sourceUrl?: string; verificationStatus?: string; lastVerifiedAt?: string }>;
      visitorSupport?: Array<{ name: string; serviceType?: string; address?: string; phone?: string; website?: string; bookingUrl?: string; priceNote?: string; hoursNote?: string; description?: string; sourceName?: string; sourceUrl?: string; verificationStatus?: string; lastVerifiedAt?: string }>;
    };
  };
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
  lastVerifiedAt: string;
}

export const DOMAIN_PROFILES_DATA: DomainProfileSeed[] = [
  // =========================================================
  // 1. DISCOVERY & CULTURE — ETHIOPIAN ENCYCLOPEDIA
  // =========================================================
  {
    slug: 'discovery-peoples-mosaic-80-plus-nations',
    domain: 'discovery',
    category: 'peoples_communities',
    subcategory: 'National Overview',
    title: 'Peoples & Ethnic Communities of Ethiopia (80+ Recognized Groups)',
    alternativeNames: ['Nations, Nationalities, and Peoples of Ethiopia'],
    region: 'National',
    summary:
      'Ethiopia is constitutionally structured around more than 80 recognized ethnic and linguistic communities spanning Afroasiatic (Cushitic, Semitic, Omotic) and Nilo-Saharan traditions. KAKU preserves strict distinction between ethnic identity, spoken languages, and regional boundaries without extrapolating outdated census percentages.',
    details: {
      historicalSignificance:
        'Millennia of highland agrarian civilizations, Rift Valley pastoralism, Red Sea maritime contact, and Nilotic riverine exchange shaped Ethiopia’s deeply interconnected communities.',
      culturalSignificance:
        'Shared institutions include coffee hospitality, indigenous governance systems (such as Gadaa and Luwa), reciprocal labor traditions, and diverse musical/culinary heritage—with wide local variation inside every community.',
      dataAvailabilityNote:
        'Ethiopia’s last published national Population and Housing Census was conducted in 2007; KAKU never presents 2007 shares as current 2026 demographic figures.',
    },
    sourceName: 'Ethiopian Statistical Service & Constitutional Baseline',
    sourceUrl: 'https://ess.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-community-oromo-cultural-traditions',
    domain: 'discovery',
    category: 'peoples_communities',
    subcategory: 'Cushitic Heritage',
    title: 'Oromo Communities, Afaan Oromoo & Gadaa Heritage',
    alternativeNames: ['Oromoo'],
    region: 'Oromia (and parts of Harari, Dire Dawa, Amhara Special Zone)',
    summary:
      'Speakers of Afaan Oromoo (Cushitic family) across highland farming zones, western coffee forests, and southern pastoral rangelands, renowned for the UNESCO-inscribed Gadaa socio-political system and Irreechaa thanksgiving.',
    details: {
      historicalSignificance:
        'Developed the generational Gadaa assembly system, age-grade governance, and regional monarchies such as the 19th-century Gibe states (including the Kingdom of Jimma).',
      culturalSignificance:
        'Traditions vary across Borana, Guji, Arsi, Bale, Wollega, Jimma, Shewa, and Hararghe—spanning chumbo/marqaa cuisine, colorful regional weaving, dhichisa/ragada dances, and horse-riding festivals.',
      languageFamily: 'Afroasiatic — Cushitic',
      writingSystem: 'Qubee (Latin-based alphabet)',
    },
    sourceName: 'UNESCO Intangible Cultural Heritage (Gadaa System)',
    sourceUrl: 'https://ich.unesco.org/en/RL/gadaa-system-an-indigenous-democratic-socio-political-system-of-the-oromo-01164',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-community-amhara-highland-heritage',
    domain: 'discovery',
    category: 'peoples_communities',
    subcategory: 'Semitic Heritage',
    title: 'Amhara Highland Communities, Literature & Cultural Arts',
    alternativeNames: ['Amhara', 'አማራ'],
    region: 'Amhara (and urban hubs nationwide)',
    summary:
      'Highland agricultural and urban communities across Gojjam, Gondar, Wollo, and North Shewa whose Semitic language (Amharic) serves as Ethiopia’s federal working language alongside rich liturgical manuscripts, azmari poetry, and stone church architecture.',
    details: {
      historicalSignificance:
        'Closely intertwined with Gondarine Solomonic art, classical Ge’ez manuscript illumination, and agricultural innovations in teff cultivation.',
      culturalSignificance:
        'Iconic expressions include white hand-woven cotton shemma with tibeb borders, masinko/krar azmari verse ("wax and gold" qene double-meaning poetry), shoulder-rhythm eskista dance, and doro wat / fasting cuisine.',
      languageFamily: 'Afroasiatic — Ethio-Semitic',
      writingSystem: 'Ge’ez (Fidel abugida)',
    },
    sourceName: 'UNESCO World Heritage & Cultural Archive',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-community-tigray-northern-heritage',
    domain: 'discovery',
    category: 'peoples_communities',
    subcategory: 'Semitic Heritage',
    title: 'Tigray & Northern Aksumite Heritage Communities',
    alternativeNames: ['Tigrawot', 'ትግራይ'],
    region: 'Tigray',
    summary:
      'Tigrigna-speaking highland communities across Axum, Adwa, Gheralta, and Mekelle, custodians of Aksumite archaeological monuments, cliff-hewn churches, and early Islamic sanctuary heritage at Al-Nejashi.',
    details: {
      historicalSignificance:
        'Heartland of the ancient Aksumite Empire and the historic 1896 Battle of Adwa preserving Ethiopian sovereignty.',
      culturalSignificance:
        'Distinguished by braided hair and embroidery traditions, Meskel & Ashenda celebrations, krar & kebero rhythms, tihlo barley dishes, and stone-terraced highlands.',
      languageFamily: 'Afroasiatic — Ethio-Semitic',
      writingSystem: 'Ge’ez (Fidel)',
    },
    sourceName: 'UNESCO Axum Register & Cultural Heritage Baseline',
    sourceUrl: 'https://whc.unesco.org/en/list/15',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-community-somali-and-afar-pastoral',
    domain: 'discovery',
    category: 'peoples_communities',
    subcategory: 'Eastern & Lowland Cushitic Heritage',
    title: 'Somali & Afar Pastoral, Oral Poetry & Trade Communities',
    alternativeNames: ['Soomaali', 'Qafar'],
    region: 'Somali & Afar',
    summary:
      'Eastern and northeastern Cushitic-speaking communities bridging Ethiopia’s lowland plains with Red Sea and Gulf of Aden trade corridors—celebrated for oral poetry, camel/livestock stewardship, and woven mobile architecture.',
    details: {
      historicalSignificance:
        'Historic salt-caravan routes linking the Afar Danakil basin to the highlands and medieval sultanate trade networks connecting eastern Ethiopia to Zeila and Berbera.',
      culturalSignificance:
        'Renowned for Somali classical oral poetry (gabay), Afar Dinkara/kassow dances and curved gile craftsmanship, spiced tea, and camel/goat pastoral hospitality.',
      languageFamily: 'Afroasiatic — Lowland East Cushitic',
      writingSystem: 'Latin-based Af-Somali & Qafaraf orthographies',
    },
    sourceName: 'Ethiopian Cultural & Regional Heritage Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-community-sidama-southern-central-southwest',
    domain: 'discovery',
    category: 'peoples_communities',
    subcategory: 'Highland East Cushitic, Omotic & Nilo-Saharan Mosaic',
    title: 'Sidama, Wolayta, Gurage, Konso, Kaffa & Omo/Gambela Communities',
    region: 'Sidama, South Ethiopia, Central Ethiopia, South West Ethiopia & Gambela',
    summary:
      'Rich tapestry of Highland East Cushitic (Sidama, Hadiya, Kembata), Semitic (Gurage, Siltie), Omotic (Wolayta, Gamo, Kaffa), and Nilo-Saharan (Anuak, Nuer, Mursi, Berta, Gumuz) communities uniting enset agroforestry, stone terracing, and musical traditions.',
    details: {
      historicalSignificance:
        'Includes the historic Kingdom of Kaffa (birthplace of wild Arabica coffee heritage), Wolayta statehood, Konso 400-year stone-terraced fortifications, and Sidama Luwa/Fichee-Chambalaalla New Year.',
      culturalSignificance:
        'Famous for Sidama burisame and Fichee-Chambalaalla (UNESCO), Gurage kitfo and enterprise traditions, Wolayta/Gamo handwoven dunguza textiles and trumpet music, and Omo pastoral body arts.',
    },
    sourceName: 'UNESCO Fichee-Chambalaalla & Konso Registers',
    sourceUrl: 'https://ich.unesco.org/en/RL/fichee-chambalaalla-new-year-festival-of-the-sidama-people-01054',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-languages-families-ethiopia',
    domain: 'discovery',
    category: 'languages',
    subcategory: 'Linguistic Classification',
    title: 'Languages of Ethiopia: Cushitic, Semitic, Omotic & Nilo-Saharan Families',
    alternativeNames: ['Ethio-Semitic', 'Afaan Oromoo', 'Amharic', 'Tigrigna', 'Af-Somali'],
    region: 'National',
    summary:
      'Over 80 living languages are spoken across Ethiopia, grouped across three Afroasiatic branches (Cushitic, Semitic, Omotic) and the Nilo-Saharan family along the western borderlands. In 2020 Ethiopia expanded federal working-language policy beyond Amharic to include Afaan Oromoo, Tigrigna, Af-Somali, and Qafaraf.',
    details: {
      languageFamily: 'Afroasiatic (Cushitic, Semitic, Omotic) + Nilo-Saharan',
      regionalUse:
        'Amharic & Afaan Oromoo carry the largest speaker populations nationwide; Tigrigna dominates Tigray; Af-Somali in Somali; Sidamu Afoo in Sidama; Wolayttatto & Gamo in South Ethiopia; English in secondary/higher education and international commerce.',
      culturalSignificance:
        'Linguists study Ethiopia as a primary global area for Semitic-Cushitic convergence and indigenous Omotic diversity.',
    },
    sourceName: 'Addis Ababa University Linguistics & Federal Policy Baseline',
    sourceUrl: 'https://www.aau.edu.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-scripts-geez-fidel-and-qubee',
    domain: 'discovery',
    category: 'languages',
    subcategory: 'Writing Systems',
    title: 'Writing Systems: Ge’ez (Fidel) Abugida & Qubee Latin Script',
    alternativeNames: ['Fidel', 'Ethiopic Script', 'Qubee Afaan Oromoo'],
    region: 'National',
    summary:
      'Ethiopia preserves Africa’s oldest continuous indigenous script still in daily official and literary use—the Ge’ez (Fidel) syllabic abugida—alongside standardized Latin orthographies such as Qubee for Afaan Oromoo, Af-Somali, and Sidamu Afoo.',
    details: {
      writingSystem: 'Ge’ez / Ethiopic Abugida (26+ base consonants × 7 vowel orders) & Latin Qubee',
      historicalSignificance:
        'Ge’ez script evolved from ancient Epigraphic South Arabian consonantal writing into a vocalized abugida during the 4th-century Aksumite era and today writes Amharic, Tigrigna, Ge’ez liturgy, and Harari.',
      regionalUse:
        'Qubee was formally adopted for Afaan Oromoo education and administration in the early 1990s because its vowel-length and gemination markings fit Cushitic phonology.',
    },
    sourceName: 'UNESCO & Ethiopian Language Studies Reference',
    sourceUrl: 'https://www.aau.edu.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-history-aksum-and-dmt',
    domain: 'discovery',
    category: 'history',
    subcategory: 'Ancient Civilizations',
    title: 'Ancient Ethiopia: D’mt, the Aksumite Empire & Yeha Heritage',
    alternativeNames: ['Axum', 'Aksum'],
    region: 'Tigray & Northern Highlands',
    summary:
      'From the pre-Aksumite polity of D’mt (1st millennium BCE) to the Aksumite Empire (1st–8th centuries CE), northern Ethiopia stood as one of the classical world’s major trading powers linking Rome, Nubia, South Arabia, and India.',
    details: {
      historicalSignificance:
        'Aksum minted its own gold, silver, and bronze coinage, erected monolithic granite stelae up to 33 meters high, adopted Christianity in the 4th century CE under King Ezana, and sheltered early Muslim refugees in the 7th century.',
      culturalSignificance:
        'Source of Ethiopia’s classical Ge’ez epigraphy, liturgical manuscript culture, and early church architecture.',
    },
    sourceName: 'UNESCO World Heritage — Aksum',
    sourceUrl: 'https://whc.unesco.org/en/list/15',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-history-zagwe-gondar-adwa',
    domain: 'discovery',
    category: 'history',
    subcategory: 'Medieval & Modern History',
    title: 'Zagwe Lalibela, Solomonic Gondar, Harar & the 1896 Battle of Adwa',
    region: 'Amhara, Harari & Tigray',
    summary:
      'Traces Ethiopia’s medieval and early modern transformations: the 12th–13th century Zagwe rock-hewn capital of Lalibela, 16th-century Harar scholarship, the 17th-century Gondarine castles, and the 1896 Battle of Adwa securing African independence.',
    details: {
      historicalSignificance:
        'At Adwa on March 1, 1896, forces led by Emperor Menelik II and Empress Taytu Betul defeated Italian colonial expansion, inspiring Pan-African movements globally.',
      culturalSignificance:
        'Produced distinct architectural styles across Lalibela, Gondar (Fasil Ghebbi), and Harar Jugol, as well as Ethiopia’s diplomatic standing as a founding League of Nations and UN member.',
    },
    sourceName: 'UNESCO & Ethiopian Historical Archive',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-history-paleoanthropology-awash-omo',
    domain: 'discovery',
    category: 'history',
    subcategory: 'Human Origins & Archaeology',
    title: 'Cradle of Humanity: Lower Awash (Lucy / Dinkinesh) & Lower Omo Valley',
    alternativeNames: ['Dinkinesh', 'Hadar', 'Omo Kibish'],
    region: 'Afar & South Ethiopia',
    summary:
      'Ethiopia’s Rift Valley sediments preserve some of the world’s most significant hominin fossils—including the 3.2-million-year-old Australopithecus afarensis skeleton ("Lucy" / Dinkinesh) from Hadar in Afar and early Homo sapiens sites in the Lower Omo Valley.',
    details: {
      historicalSignificance:
        'Both the Lower Valley of the Awash (inscribed 1980) and the Lower Valley of the Omo (inscribed 1980) are UNESCO World Heritage sites fundamental to evolutionary anthropology.',
      culturalSignificance:
        'Dinkinesh is displayed in Addis Ababa’s National Museum alongside fossil casts and stone-tool archives.',
    },
    sourceName: 'UNESCO World Heritage — Lower Valley of the Awash',
    sourceUrl: 'https://whc.unesco.org/en/list/10',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-religions-and-sacred-heritage',
    domain: 'discovery',
    category: 'religion_beliefs',
    subcategory: 'Religious Traditions',
    title: 'Religious Traditions: Ethiopian Orthodox, Islam, Protestant & Indigenous Faiths',
    region: 'National',
    summary:
      'Ethiopia holds deep, centuries-old roots across Ethiopian Orthodox Tewahedo Christianity, Sunni/Sufi Islamic heritage (including Al-Nejashi and Harar), Evangelical/Protestant communities, indigenous spiritual traditions such as Waaqeffanna, and historical Beta Israel heritage.',
    details: {
      historicalSignificance:
        'Fourth-century Christian adoption in Aksum, the 615 CE First Hijrah refuge granted to early followers of Prophet Muhammad, and centuries of coexistence across highland and lowland regions.',
      culturalSignificance:
        'Shared calendar rhythms around Meskel, Timket (Epiphany, UNESCO), Genna, Eid al-Fitr, Eid al-Adha, Mawlid, and Irreechaa shape community charity and cultural festivals.',
    },
    sourceName: 'UNESCO Intangible Heritage & Ethiopian Cultural Archive',
    sourceUrl: 'https://ich.unesco.org/en/RL/ethiopian-epiphany-01491',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-culture-coffee-ceremony-and-cuisine',
    domain: 'discovery',
    category: 'culture_arts',
    subcategory: 'Cuisine & Coffee Ceremony',
    title: 'Ethiopian Coffee Ceremony (Buna), Injera & Regional Cuisines',
    alternativeNames: ['Buna Tetu', 'Injera'],
    region: 'National',
    summary:
      'Culinary traditions centered on fermented teff flatbread (injera), richly spiced stews (wat), plant-based fasting platters, enset foods (kocho/bulla), kitfo, chechebsa, and the three-round Buna coffee ceremony (Abol, Tona, Baraka).',
    details: {
      culturalSignificance:
        'Roasting green Arabica beans over charcoal with frankincense, grinding by mortar, and brewing in a clay jebena symbolizes neighborhood reconciliation, hospitality, and community dialogue.',
    },
    sourceName: 'Ethiopian Cultural Heritage Baseline',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-culture-music-dance-textiles-festivals',
    domain: 'discovery',
    category: 'culture_arts',
    subcategory: 'Arts, Attire & Festivals',
    title: 'Traditional Music, Dances, Woven Textiles (Shemma) & UNESCO Festivals',
    region: 'National',
    summary:
      'Explores Ethiopia’s distinctive pentatonic modal music (tizita, bati, ambassel, anchihoye), instruments (krar, masinko, begena, washint, kebero), hand-loomed cotton textiles, and UNESCO-listed celebrations (Meskel, Timket, Fichee-Chambalaalla, Gadaa, Shuwalid).',
    details: {
      culturalSignificance:
        'Artisans in Dorze/Gamo, Addis Ababa (Shiromeda), Sidama, and Harar sustain natural cotton spinning, intricate tibeb weaving, basketry (mesob), pottery, and silver/brass filigree.',
    },
    sourceName: 'UNESCO Intangible Cultural Heritage Register — Ethiopia',
    sourceUrl: 'https://ich.unesco.org/en/state/ethiopia-ET',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-geography-highlands-rift-danakil',
    domain: 'discovery',
    category: 'geography_nature',
    subcategory: 'Topography & Climate Zones',
    title: 'Physical Geography: Afro-Alpine Highlands, Great Rift Valley & Danakil Depression',
    region: 'National',
    summary:
      'Spanning ~1.1 million sq km in the Horn of Africa, Ethiopia exhibits extreme topographic relief from Ras Dashen (4,550m) in the Simien Mountains down to the Danakil Depression (~125m below sea level), divided diagonally by the East African Rift Valley.',
    details: {
      naturalAttractions: [
        'Traditional agro-ecological belts: Wurch (>3,200m), Dega (2,300–3,200m), Weyna Dega (1,500–2,300m), Kolla (500–1,500m), Bereha (<500m)',
        'Rift Valley volcanic lakes: Ziway, Langano, Abiata, Shalla, Hawassa, Abaya, Chamo',
        'Simien & Bale Afro-alpine plateaus',
      ],
    },
    sourceName: 'Ethiopian Statistical Service & Geography Reference',
    sourceUrl: 'https://ess.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'discovery-geography-rivers-biodiversity-wildlife',
    domain: 'discovery',
    category: 'geography_nature',
    subcategory: 'Hydrology & Endemic Wildlife',
    title: 'River Basins ("Water Tower of East Africa") & Endemic Biodiversity',
    region: 'National',
    summary:
      'Ethiopia’s highlands originate the Blue Nile (Abay), Tekeze, Baro-Akobo, Omo-Gibe, Awash, and Wabe Shebelle basins—supporting extraordinary endemism including the Ethiopian wolf, Walia ibex, Gelada baboon, Mountain Nyala, and wild Arabica coffee forests.',
    details: {
      naturalAttractions: [
        'Blue Nile (Abay) originates near Lake Tana and contributes the majority of Nile mainstem flow',
        'Endemic mammals: Ethiopian wolf (Canis simensis), Walia ibex, Mountain Nyala, Gelada',
        'UNESCO Biosphere Reserves: Kaffa, Yayu, Lake Tana, Sheka, Majang',
      ],
    },
    sourceName: 'UNESCO Man and the Biosphere & Conservation Baseline',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 2. TOURISM — MULTIPLE DESTINATIONS PER REGION
  // =========================================================
  {
    slug: 'tourism-oromia-bale-mountains',
    domain: 'tourism',
    category: 'nature_wildlife',
    subcategory: 'UNESCO National Park',
    title: 'Bale Mountains National Park (Sanetti Plateau & Harenna Forest)',
    alternativeNames: ['BMNP', 'Gaarreen Baalee'],
    region: 'Oromia',
    zoneOrCity: 'Bale Zone (Dinsho / Robe / Goba)',
    latitude: 6.8333,
    longitude: 39.75,
    summary:
      'Inscribed on the UNESCO World Heritage List in 2023, Bale Mountains National Park protects Africa’s largest Afro-alpine plateau (Sanetti above 4,000m) alongside the cloud-draped Harenna wild coffee forest.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Harenna%20Forest%20and%20Bale%20Mountains.jpg?width=1200",caption:"Harenna Forest with Bale Mountains rising behind",alt:"Harenna Forest with Bale Mountains rising behind",photographer:"Sabine's Sunbird",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Harenna_Forest_and_Bale_Mountains.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      historicalSignificance: 'Protected since 1970 and formally inscribed by UNESCO in September 2023 for outstanding biodiversity conservation.',
      culturalSignificance: 'Surrounding Bale communities maintain highland horse-trekking traditions, wild forest honey harvesting, and indigenous agroforestry.',
      naturalAttractions: ['Tullu Dimtu peak (4,377m)', 'Sanetti Afro-alpine plateau', 'Harenna Forest', 'Ethiopian wolf & Mountain Nyala habitats'],
      thingsToDo: ['Guided Ethiopian wolf wildlife viewing', 'Highland trekking', 'Harenna forest birdwatching', 'Dinsho headquarters circuit'],
      nearbyDestinations: ['Sof Omar Caves', 'Goba & Robe highlands'],
      transportAccess: 'Ethiopian Airlines flights from Addis Ababa to Robe (Goba) Airport (~1 hour), or ~400 km road journey via Shashamane.',
      accommodationNote: 'Eco-lodges and local hotels exist around Dinsho, Robe, and Goba; verify current availability and rates directly with licensed operators.',
      bestSeason: 'November to March (dry highland visibility; nights on Sanetti drop near freezing).',
      travelAdvisory: 'Verify road conditions between Shashamane and Robe before overland travel; park entry permits are issued at Dinsho.',
    },
    sourceName: 'UNESCO World Heritage — Bale Mountains National Park',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-oromia-sof-omar-caves',
    domain: 'tourism',
    category: 'adventure',
    subcategory: 'Geological & Pilgrimage Site',
    title: 'Sof Omar Caves (Weyib River Karst Caverns)',
    alternativeNames: ['Holqa Soof Umar'],
    region: 'Oromia',
    zoneOrCity: 'East Bale Zone',
    latitude: 6.9069,
    longitude: 40.8444,
    summary:
      'One of Africa’s most extensive underground limestone cavern systems (~15 km of documented passages), carved by the Weyib River and revered historically as an Islamic pilgrimage and heritage site.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Sof%20Omar%20Cave%2C%20Ethiopia%20(10116690765).jpg?width=1200",caption:"Sof Omar Cave, Ethiopia",alt:"Sof Omar Cave, Ethiopia",photographer:"Rod Waddington",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Sof_Omar_Cave,_Ethiopia_(10116690765).jpg",license:"CC BY-SA 2.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/2.0/",verifiedAt:"2026-11-30"}
      ],
      
      historicalSignificance: 'Named after the 12th-century Muslim saint Sheikh Sof Omar Ahmed, serving as a historic sanctuary and regional heritage landmark.',
      culturalSignificance: 'Combines dramatic subterranean limestone pillars ("Chamber of Columns") with living local pilgrimage traditions.',
      naturalAttractions: ['Weyib River underground canyon', 'Limestone arches and vaulted chambers', 'Dry-season cavern crossings'],
      thingsToDo: ['Guided cavern traverse with local community guides', 'Geological photography', 'Combine with Bale highlands itinerary'],
      nearbyDestinations: ['Bale Mountains National Park', 'Goba / Robe'],
      transportAccess: 'Approximately 110–120 km east of Robe (Bale); requires high-clearance vehicle and local guide.',
      bestSeason: 'Dry season (December–March) when Weyib River water levels inside the caverns are lower.',
      travelAdvisory: 'Check local river levels and East Bale road status before departure; waterproof sandals and headlamps recommended.',
    },
    sourceName: 'Ethiopian Cultural & Geological Heritage Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-oromia-bishoftu-crater-lakes',
    domain: 'tourism',
    category: 'ecotourism',
    subcategory: 'Rift Valley Lakes',
    title: 'Bishoftu Volcanic Crater Lakes (Hora, Bishoftu & Babogaya)',
    alternativeNames: ['Debre Zeyit', 'Hora Arsadi'],
    region: 'Oromia',
    zoneOrCity: 'East Shewa Zone (Bishoftu)',
    latitude: 8.7523,
    longitude: 38.9785,
    summary:
      'Cluster of deep volcanic maar crater lakes ~45 km southeast of Addis Ababa, known for weekend lakefront relaxation, birdlife, and Lake Hora Arsadi—the annual site of the Oromo Irreechaa festival.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Bishoftu%20Lake%2C%20Ethiopia%20(51644767671).jpg?width=1200",caption:"Bishoftu Crater Lake, Debre Zeit, Ethiopia",alt:"Bishoftu Crater Lake, Debre Zeit, Ethiopia",photographer:"Ninara (Flickr username: Ninara31)",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Bishoftu_Lake,_Ethiopia_(51644767671).jpg",license:"CC BY 2.0",licenseUrl:"https://creativecommons.org/licenses/by/2.0/",verifiedAt:"2026-11-30"},
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Bishoftu%20Lake%2C%20Ethiopia%20(51645667400).jpg?width=1200",caption:"Bishoftu Lake, Ethiopia — second view",alt:"Bishoftu Lake, Ethiopia — second view",photographer:"Nina R from Africa (Flickr username: Ninara31)",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Bishoftu_Lake,_Ethiopia_(51645667400).jpg",license:"CC BY 2.0",licenseUrl:"https://creativecommons.org/licenses/by/2.0/",verifiedAt:"2026-11-30"}
      ],
      
      culturalSignificance: 'Lake Hora Arsadi hosts major Irreechaa Birraa gatherings each September/October celebrating renewal and thanksgiving.',
      naturalAttractions: ['Lake Hora Arsadi', 'Lake Babogaya', 'Lake Bishoftu', 'Lake Kuriftu', 'Crater-rim birdlife'],
      thingsToDo: ['Crater-rim walking & birdwatching', 'Lakeside kayaking/boating', 'Cultural festival observation'],
      nearbyDestinations: ['Addis Ababa', 'Modjo', 'Adama', 'Lake Ziway'],
      transportAccess: 'Connected directly via the Addis Ababa–Adama Expressway (~45–60 minutes from Addis Ababa).',
      accommodationNote: 'Numerous lakeside resorts operate around Babogaya and Kuriftu; check rates directly with establishments.',
      bestSeason: 'October to May (pleasant Rift highland climate year-round).',
    },
    sourceName: 'Oromia Tourism & Cultural Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-oromia-lake-langano',
    domain: 'tourism',
    category: 'nature_wildlife',
    subcategory: 'Rift Valley Lakes & Parks',
    title: 'Lake Langano & Abijatta-Shalla Rift Valley Corridor',
    alternativeNames: ['Haroo Langaanoo'],
    region: 'Oromia',
    zoneOrCity: 'West Arsi / East Shewa',
    latitude: 7.6,
    longitude: 38.75,
    summary:
      'Popular mineral-rich Rift Valley lake ~200 km south of Addis Ababa offering clear beaches and direct access to neighboring Abijatta-Shalla Lakes National Park and Rift escarpment birdlife.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Lake%20Langano%20in%20Ethiopia.jpg?width=1200",caption:"Lake Langano in Oromia, Ethiopia",alt:"Lake Langano in Oromia, Ethiopia",photographer:"Ninaras",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Lake_Langano_in_Ethiopia.jpg",license:"CC BY 4.0",licenseUrl:"https://creativecommons.org/licenses/by/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      naturalAttractions: ['Copper-hued Lake Langano', 'Shalla hot springs & crater rim', 'Flamingo & pelican wetlands (seasonal)'],
      thingsToDo: ['Swimming (commonly noted for low bilharzia risk due to water chemistry)', 'Birding at Abijatta-Shalla', 'Rift Valley sunset viewpoints'],
      nearbyDestinations: ['Lake Ziway', 'Hawassa', 'Bale Mountains corridor'],
      transportAccess: '3–4 hours south of Addis Ababa via Modjo–Ziway highway (or Modjo–Hawassa Expressway corridor).',
      bestSeason: 'October to April for dry roads and migratory birds.',
    },
    sourceName: 'Ethiopian Wildlife & Rift Valley Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-oromia-jimma-aba-jifar',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'Royal Heritage & Coffee Origins',
    title: 'Jimma Palace of King Aba Jifar & Forest Coffee Heritage',
    alternativeNames: ['Masaraa Abbaa Jifaar', 'Jima'],
    region: 'Oromia',
    zoneOrCity: 'Jimma Zone',
    latitude: 7.6734,
    longitude: 36.8344,
    summary:
      'Historic 19th-century hilltop wooden-and-masonry palace of King Aba Jifar II overlooking Jimma, paired with southwestern forest coffee cooperatives and agricultural heritage.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Aba%20Jifar%20Palace%2C%20Jimma%2C%20Ethiopia%20(17362840816).jpg?width=1200",caption:"Aba Jifar Palace, Jimma, Ethiopia",alt:"Aba Jifar Palace, Jimma, Ethiopia",photographer:"Rod Waddington",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Aba_Jifar_Palace,_Jimma,_Ethiopia_(17362840816).jpg",license:"CC BY-SA 2.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/2.0/",verifiedAt:"2026-11-30"}
      ],
      
      historicalSignificance: 'Center of the historic Kingdom of Jimma, a major 19th-century coffee, ivory, and regional caravan state in southwestern Ethiopia.',
      culturalSignificance: 'Preserves Jimma royal architecture, traditional coffee roasting heritage, and nearby Kaffa/Jimma coffee landscapes.',
      thingsToDo: ['Tour Aba Jifar Palace & museum artifacts', 'Visit Jimma coffee washing/cupping stations', 'Explore Jimma University Museum'],
      nearbyDestinations: ['Bonga (Kaffa Biosphere)', 'Wenchi Crater Lake corridor'],
      transportAccess: 'Daily Ethiopian Airlines domestic flights to Jimma Airport or ~350 km highway southwest from Addis Ababa.',
      bestSeason: 'November to February (coinciding with coffee harvest & dry travel).',
    },
    sourceName: 'Ethiopian Heritage Conservation Baseline',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-oromia-wenchi-crater-lake',
    domain: 'tourism',
    category: 'ecotourism',
    subcategory: 'Community Eco-Tourism',
    title: 'Wenchi Highland Crater Lake & Eco-Community Circuit',
    alternativeNames: ['Haroo Wancii'],
    region: 'Oromia',
    zoneOrCity: 'South West Shewa (near Ambo & Woliso)',
    latitude: 8.779,
    longitude: 37.896,
    summary:
      'High-altitude volcanic crater lake (~2,900m) ~155 km west of Addis Ababa featuring hot springs, terraced valleys, island monastery access, and community-managed horse/boat excursions.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Lake%20wenchi%20crater.jpg?width=1200",caption:"Lake view in the Wenchi Crater, Ethiopia",alt:"Lake view in the Wenchi Crater, Ethiopia",photographer:"DeDuijn",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Lake_wenchi_crater.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      culturalSignificance: 'Model community-based tourism enterprise where local Wenchi associations manage guiding, boat transfers, and horse rentals.',
      naturalAttractions: ['Caldera rim panoramas', 'Natural mineral hot springs', 'Cherkos island monastery'],
      thingsToDo: ['Caldera descent hike or horseback ride', 'Wooden boat crossing to Cherkos island', 'Hot spring valley walk'],
      nearbyDestinations: ['Ambo', 'Woliso', 'Addis Ababa'],
      transportAccess: 'Approximately 3 hours west of Addis Ababa via Ambo or Woliso.',
      bestSeason: 'October to May.',
    },
    sourceName: 'Ethiopian Ecotourism Baseline',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-amhara-lalibela',
    domain: 'tourism',
    category: 'religious_heritage',
    subcategory: 'UNESCO World Heritage',
    title: 'Rock-Hewn Churches of Lalibela',
    alternativeNames: ['Roha', 'ላሊበላ'],
    region: 'Amhara',
    zoneOrCity: 'North Wollo Zone (Lalibela)',
    latitude: 12.0317,
    longitude: 39.0411,
    summary:
      'Eleven medieval monolithic cave churches carved downward out of solid red volcanic tuff during the Zagwe Dynasty (12th–13th centuries), inscribed as one of UNESCO’s earliest World Heritage sites.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Rock-Hewn%20Churches%2C%20Lalibela%20Ethiopia%20(1).jpg?width=1200",caption:"Rock-Hewn Churches, Lalibela, Ethiopia",alt:"Rock-Hewn Churches, Lalibela, Ethiopia",photographer:"Radosław Botev",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Rock-Hewn_Churches,_Lalibela_Ethiopia_(1).jpg",license:"CC BY 3.0 Poland",licenseUrl:"https://creativecommons.org/licenses/by/3.0/pl/",verifiedAt:"2026-11-30"},
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Lalibela%20Rock-Hewn%20Churches.jpg?width=1200",caption:"Lalibela Rock-Hewn Churches — second view",alt:"Lalibela Rock-Hewn Churches — second view",photographer:"Philip Kromer",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Lalibela_Rock-Hewn_Churches.jpg",license:"CC BY-SA 2.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/2.0/",verifiedAt:"2026-11-30"}
      ],
      
      historicalSignificance: 'Commissioned under King Gebre Mesqel Lalibela as a sacred New Jerusalem pilgrimage complex.',
      culturalSignificance: 'Living center of Ethiopian Orthodox liturgy, particularly during Genna (Ethiopian Christmas, Jan 7) and Timket.',
      thingsToDo: ['Explore Bete Giyorgis (cross-shaped monolith)', 'Northern & Eastern church trench complexes', 'Asheten Maryam & Yemrehanna Kristos day excursions'],
      nearbyDestinations: ['Yemrehanna Kristos', 'Bahir Dar', 'Gondar'],
      transportAccess: 'Ethiopian Airlines flights from Addis Ababa to Lalibela Airport.',
      bestSeason: 'October to March.',
      travelAdvisory: 'Verify current regional security advisories and domestic flight status prior to travel.',
    },
    sourceName: 'UNESCO World Heritage — Rock-Hewn Churches, Lalibela',
    sourceUrl: 'https://whc.unesco.org/en/list/18',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-amhara-gondar-fasil-ghebbi',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'UNESCO World Heritage',
    title: 'Fasil Ghebbi Royal Enclosure & Debre Berhan Selassie, Gondar',
    alternativeNames: ['Gonder', 'ጎንደር'],
    region: 'Amhara',
    zoneOrCity: 'Central Gondar Zone',
    latitude: 12.603,
    longitude: 37.4661,
    summary:
      '17th- and 18th-century walled royal compound of castles, banquet halls, and Fasilides’ Bath—the heart of Gondar’s Solomonic imperial capital—alongside the painted ceiling of Debre Berhan Selassie Church.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/ET%20Gondar%20asv2018-02%20img02%20Fasil%20Ghebbi.jpg?width=1200",caption:"Fasil Ghebbi fortress in Gondar, Ethiopia",alt:"Fasil Ghebbi fortress in Gondar, Ethiopia",photographer:"A.Savin, Wikipedia",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:ET_Gondar_asv2018-02_img02_Fasil_Ghebbi.jpg",license:"Free Art License",licenseUrl:"https://artlibre.org/licence/lal/en/",verifiedAt:"2026-11-30"}
      ],
      
      historicalSignificance: 'Founded by Emperor Fasilides in 1636, fusing Nubian, Aksumite, Arab, and Baroque architectural influences.',
      culturalSignificance: 'Famous nationwide for elaborate Timket (Epiphany) celebrations centered around Fasilides’ Bath.',
      thingsToDo: ['Fasil Ghebbi castles', 'Fasilides’ Bath', 'Debre Berhan Selassie painted angel ceiling', 'Kuskuam complex'],
      nearbyDestinations: ['Simien Mountains National Park', 'Lake Tana / Bahir Dar'],
      transportAccess: 'Ethiopian Airlines flights from Addis Ababa to Gondar Airport.',
      bestSeason: 'October to March (Timket in January).',
      travelAdvisory: 'Confirm flight & highway advisories between Gondar and Simien Mountains before departure.',
    },
    sourceName: 'UNESCO World Heritage — Fasil Ghebbi, Gondar Region',
    sourceUrl: 'https://whc.unesco.org/en/list/19',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-amhara-simien-mountains',
    domain: 'tourism',
    category: 'nature_wildlife',
    subcategory: 'UNESCO World Heritage',
    title: 'Simien Mountains National Park & Ras Dashen',
    alternativeNames: ['SMNP'],
    region: 'Amhara',
    zoneOrCity: 'North Gondar Zone (Debark)',
    latitude: 13.1833,
    longitude: 38.0667,
    summary:
      'Dramatic jagged Afro-alpine escarpments carved over millions of years, protecting the endangered Walia ibex, Gelada monkeys, Ethiopian wolf, and Ethiopia’s highest peak Ras Dashen (4,550m).',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Simien%20Mountains%20National%20Park%2001.jpg?width=1200",caption:"Simien Mountains National Park, Ethiopia",alt:"Simien Mountains National Park, Ethiopia",photographer:"Bernard Gagnon",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Simien_Mountains_National_Park_01.jpg",license:"CC BY-SA 3.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/3.0/",verifiedAt:"2026-11-30"},
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/The%20Simien%20Mountains%2C%20Ethiopia.jpg?width=1200",caption:"Horses grazing in the lower hills of the Simien Mountains — second view",alt:"Horses grazing in the lower hills of the Simien Mountains — second view",photographer:"Barrowbob",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:The_Simien_Mountains,_Ethiopia.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      naturalAttractions: ['Sankaber, Geech & Chenek escarpments', 'Jinbar Waterfall', 'Ras Dashen (4,550m)', 'Endemic Walia ibex & Gelada troops'],
      thingsToDo: ['Escarpment day walks', 'Multi-day guided highland trekking', 'Wildlife photography'],
      nearbyDestinations: ['Gondar', 'Axum'],
      transportAccess: 'Fly to Gondar, then ~2-hour drive north to park headquarters in Debark.',
      bestSeason: 'October to April.',
      travelAdvisory: 'Verify park opening and Gondar–Debark corridor status with licensed operators prior to booking.',
    },
    sourceName: 'UNESCO World Heritage — Simien National Park',
    sourceUrl: 'https://whc.unesco.org/en/list/9',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-amhara-lake-tana-tis-abay',
    domain: 'tourism',
    category: 'religious_heritage',
    subcategory: 'Lake Biosphere & Waterfalls',
    title: 'Lake Tana Island Monasteries & Blue Nile Falls (Tis Abay)',
    alternativeNames: ['Tis Issat', 'Bahir Dar'],
    region: 'Amhara',
    zoneOrCity: 'Bahir Dar',
    latitude: 11.5742,
    longitude: 37.3614,
    summary:
      'Ethiopia’s largest lake and UNESCO Biosphere Reserve harboring 14th–17th century painted round island churches (Ura Kidane Mihret, Kebran Gabriel) and the source outlet of the Blue Nile at Tis Abay.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Lake%20Tana%2C%20Ethiopia.jpg?width=1200",caption:"Lake Tana, Ethiopia",alt:"Lake Tana, Ethiopia",photographer:"Giustino",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Lake_Tana,_Ethiopia.jpg",license:"CC BY 2.0",licenseUrl:"https://creativecommons.org/licenses/by/2.0/",verifiedAt:"2026-11-30"}
      ],
      
      naturalAttractions: ['Lake Tana wetlands & papyrus boats (tankwa)', 'Blue Nile (Abay) River outlet', 'Tis Abay waterfall gorge'],
      thingsToDo: ['Boat excursion to Zege Peninsula & Ura Kidane Mihret', 'Blue Nile Falls hike', 'Bezawit Hill viewpoint'],
      nearbyDestinations: ['Gondar', 'Lalibela'],
      transportAccess: 'Daily Ethiopian Airlines flights from Addis Ababa to Bahir Dar Airport.',
      bestSeason: 'August–October for highest waterfall flow; October–March for dry sightseeing.',
    },
    sourceName: 'UNESCO Biosphere — Lake Tana & Regional Baseline',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-tigray-axum-obelisk',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'UNESCO World Heritage',
    title: 'Axum Obelisks, St. Mary of Zion & Aksumite Ruins',
    alternativeNames: ['Aksum', 'አክሱም'],
    region: 'Tigray',
    zoneOrCity: 'Central Tigray (Axum)',
    latitude: 14.1297,
    longitude: 38.7208,
    summary:
      'Ancient capital of the Aksumite Empire featuring monumental carved granite stelae, royal tombs, Ezana’s trilingual inscriptions, and the historic sanctuary of Church of Our Lady Mary of Zion.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Aksum%20main%20stelae.jpg?width=1200",caption:"Aksum main stelae",alt:"Aksum main stelae",photographer:"Jnyssen",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Aksum_main_stelae.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"},
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Stelae%20in%20Main%20Stelae%20Field%20-%20Axum%20(Aksum)%20-%20Ethiopia%20-%2001%20(8701101193).jpg?width=1200",caption:"Stelae in the Main Stelae Field, Aksum — second view",alt:"Stelae in the Main Stelae Field, Aksum — second view",photographer:"Adam Jones",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Stelae_in_Main_Stelae_Field_-_Axum_(Aksum)_-_Ethiopia_-_01_(8701101193).jpg",license:"CC BY-SA 2.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/2.0/",verifiedAt:"2026-11-30"}
      ],
      
      historicalSignificance: 'UNESCO World Heritage site preserving 1st–13th century royal funerary stelae and monumental pre-medieval stone engineering.',
      thingsToDo: ['Northern Stelae Park', 'Axum Archaeological Museum', 'King Ezana Inscription & Dongur Palace ruins'],
      nearbyDestinations: ['Yeha Temple', 'Adwa', 'Gheralta'],
      transportAccess: 'Ethiopian Airlines flights to Axum or via Mekelle.',
      bestSeason: 'October to March (Hidar Tsion festival in late November).',
      travelAdvisory: 'Confirm flight schedules and regional permit/access conditions before departure.',
    },
    sourceName: 'UNESCO World Heritage — Aksum',
    sourceUrl: 'https://whc.unesco.org/en/list/15',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-tigray-gheralta-al-nejashi',
    domain: 'tourism',
    category: 'religious_heritage',
    subcategory: 'Rock-Hewn & Islamic Heritage',
    title: 'Gheralta Cliff Churches & Al-Nejashi Historic Mosque',
    alternativeNames: ['Abuna Yemata Guh', 'Negash'],
    region: 'Tigray',
    zoneOrCity: 'Eastern Tigray (Hawzien & Wukro)',
    latitude: 13.91,
    longitude: 39.42,
    summary:
      'Towering red sandstone pinnacles hiding ancient rock-hewn sanctuaries like Abuna Yemata Guh and Mariam Korkor, paired nearby with Al-Nejashi Mosque in Negash—honoring the 7th-century First Hijrah refuge.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Ethiopia%20Gheralta%20MonkStanding.JPG?width=1200",caption:"Monk at Abuna Yemata Guh rock-hewn church, Gheralta",alt:"Monk at Abuna Yemata Guh rock-hewn church, Gheralta",photographer:"Charliefleurene",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Ethiopia_Gheralta_MonkStanding.JPG",license:"CC BY 4.0",licenseUrl:"https://creativecommons.org/licenses/by/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      culturalSignificance: 'Together symbolize Ethiopia’s long-standing Christian and Islamic sacred architectural heritage within one regional corridor.',
      thingsToDo: ['Guided sandstone trek to Abuna Yemata Guh or Daniel Korkor', 'Visit Al-Nejashi Mosque & museum in Negash', 'Wukro Cherkos church'],
      nearbyDestinations: ['Mekelle', 'Axum'],
      transportAccess: 'Road transfer north from Mekelle via Wukro toward Hawzien.',
      travelAdvisory: 'Abuna Yemata Guh involves exposed cliff climbs requiring experienced local guides and dry footwear.',
    },
    sourceName: 'Ethiopian Heritage & Tigray Tourism Baseline',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-sidama-lake-hawassa',
    domain: 'tourism',
    category: 'ecotourism',
    subcategory: 'Rift Valley Lakefront',
    title: 'Lake Hawassa Promenade, Amora Gedel & Sidama Coffee Highlands',
    alternativeNames: ['Awassa'],
    region: 'Sidama',
    zoneOrCity: 'Hawassa',
    latitude: 7.0621,
    longitude: 38.4763,
    summary:
      'Scenic Rift Valley freshwater lakefront offering morning fish-market scenes at Amora Gedel, hippopotamus boat sightings, Tabor Hill panoramas, and easy access to Sidama highland coffee zones.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Hawassa%20lake%2C%20Ethiopia.jpg?width=1200",caption:"Lake Hawassa, Ethiopia",alt:"Lake Hawassa, Ethiopia",photographer:"Tamirat hussen",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Hawassa_lake,_Ethiopia.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      culturalSignificance: 'Hawassa hosts the Sidama Fichee-Chambalaalla New Year celebrations (UNESCO) and vibrant lakeside hospitality.',
      thingsToDo: ['Morning fish market & birding at Amora Gedel', 'Lake Hawassa boat trip', 'Tabor Hill hike', 'Day trip to Wondo Genet hot springs'],
      nearbyDestinations: ['Yirgacheffe', 'Lake Langano', 'Wondo Genet'],
      transportAccess: 'Ethiopian Airlines flights to Hawassa Airport or ~275 km via the Modjo–Hawassa Expressway.',
      bestSeason: 'Year-round; dry sunny weather peaks October–April.',
    },
    sourceName: 'Sidama & UNESCO Fichee-Chambalaalla Reference',
    sourceUrl: 'https://ich.unesco.org/en/RL/fichee-chambalaalla-new-year-festival-of-the-sidama-people-01054',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-south-yirgacheffe-gedeo',
    domain: 'tourism',
    category: 'ecotourism',
    subcategory: 'UNESCO Cultural Landscape',
    title: 'Yirgacheffe & Gedeo Cultural Agroforestry Landscape',
    alternativeNames: ['Gedeo Cultural Landscape'],
    region: 'South Ethiopia',
    zoneOrCity: 'Gedeo Zone (Dilla / Yirgacheffe)',
    latitude: 6.1619,
    longitude: 38.2056,
    summary:
      'Inscribed by UNESCO in 2023, Gedeo’s lush multi-layered indigenous agroforestry slopes combine shade-grown Yirgacheffe Arabica coffee, enset, sacred forests, and ancient megalithic stelae (Tuto Fela).',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Tutu%20Fela%20Phallic%20Stele%202.jpg?width=1200",caption:"Tutu Fela stelae tumulus, Gedeo Cultural Landscape",alt:"Tutu Fela stelae tumulus, Gedeo Cultural Landscape",photographer:"Arminius1000",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Tutu_Fela_Phallic_Stele_2.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      historicalSignificance: 'Contains thousands of carved anthropomorphic megalithic stelae sites alongside centuries-old sustainable highland cultivation.',
      thingsToDo: ['Specialty coffee washing-station & agroforestry walks', 'Tuto Fela megalithic stelae', 'Traditional Gedeo coffee ceremonies'],
      nearbyDestinations: ['Hawassa', 'Konso', 'Arba Minch'],
      transportAccess: 'Road south from Hawassa (~120 km via Dilla).',
      bestSeason: 'October–January for coffee harvest & dry hills.',
    },
    sourceName: 'UNESCO World Heritage — The Gedeo Cultural Landscape',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-south-konso-cultural-landscape',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'UNESCO World Heritage',
    title: 'Konso Dry-Stone Terraced Cultural Landscape',
    alternativeNames: ['Karat Konso'],
    region: 'South Ethiopia',
    zoneOrCity: 'Konso Zone',
    latitude: 5.3333,
    longitude: 37.4333,
    summary:
      'UNESCO-inscribed arid highlands featuring over 400 years of precision dry-stone retaining walls, fortified hilltop walled towns (paletas), and carved wooden waka memorial statues.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Konso%20village%20in%20the%20Cultural%20Landscape%20of%20Konso.jpg?width=1200",caption:"Traditional houses in a Konso village",alt:"Traditional houses in a Konso village",photographer:"JosepMGracia",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Konso_village_in_the_Cultural_Landscape_of_Konso.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      culturalSignificance: 'Showcases community water-harvesting ponds (harda), age-grade social organization, and living stone engineering.',
      thingsToDo: ['Guided walk through Mechelo or Dekatto walled village', 'Konso museum & waka carvings', 'Natural "New York" eroded canyon formations'],
      nearbyDestinations: ['Arba Minch / Nechisar', 'Lower Omo Valley (Jinka)'],
      transportAccess: 'Approximately 85 km south of Arba Minch along the southern highway.',
      bestSeason: 'September–March.',
    },
    sourceName: 'UNESCO World Heritage — Konso Cultural Landscape',
    sourceUrl: 'https://whc.unesco.org/en/list/1333',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-south-nechisar-and-lower-omo',
    domain: 'tourism',
    category: 'nature_wildlife',
    subcategory: 'Rift Lakes & Cultural Basin',
    title: 'Nechisar National Park (Arba Minch) & Lower Omo Cultural Basin',
    alternativeNames: ['Bridge of God', 'Omo Valley'],
    region: 'South Ethiopia',
    zoneOrCity: 'Arba Minch & South Omo (Jinka)',
    latitude: 6.0333,
    longitude: 37.55,
    summary:
      'Dramatic "Bridge of God" ridge separating Lakes Abaya and Chamo (crocodile & hippo boat routes) in Arba Minch, gateway to Dorze highland weavers and the UNESCO Lower Omo Basin.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Nechisar%20National%20Park%2C%20Ethiopia.jpg?width=1200",caption:"Amaro Mountains in Nechisar National Park between Lake Abaya and Lake Chamo",alt:"Amaro Mountains in Nechisar National Park between Lake Abaya and Lake Chamo",photographer:"Yin Myo Aung",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Nechisar_National_Park,_Ethiopia.jpg",license:"CC BY-SA 3.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/3.0/",verifiedAt:"2026-11-30"}
      ],
      
      naturalAttractions: ['Lake Chamo & Lake Abaya', 'Nechisar savannah plains', 'Forty Springs forest'],
      thingsToDo: ['Lake Chamo wildlife boat cruise', 'Dorze village bamboo-architecture & cotton weaving', 'Respectful community-led visits in South Omo'],
      nearbyDestinations: ['Konso', 'Yirgacheffe'],
      transportAccess: 'Ethiopian Airlines flights to Arba Minch Airport or Jinka Airport.',
      travelAdvisory: 'Engage respectful, community-compensated local guides in South Omo; verify seasonal road conditions.',
    },
    sourceName: 'UNESCO Lower Valley of the Omo & Conservation Baseline',
    sourceUrl: 'https://whc.unesco.org/en/list/17',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-addis-ababa-cultural-circuit',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'Capital Discovery',
    title: 'Addis Ababa Cultural Circuit: National Museum, Entoto & Unity Park',
    region: 'Addis Ababa',
    zoneOrCity: 'Arada / Entoto / Kirkos',
    latitude: 9.0383,
    longitude: 38.7619,
    summary:
      'Ethiopia’s diplomatic capital blends paleoanthropological heritage (Dinkinesh / Lucy at the National Museum), imperial palace archives at Unity Park, the Ethnological Museum at AAU, and forested Entoto Park ridges.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Abenezer%20shewag%20addis%20001.jpg?width=1800",caption:"Addis Ababa at night, with the CBE headquarters in the modern skyline",alt:"Wide night photograph of Addis Ababa and the Commercial Bank of Ethiopia headquarters",photographer:"Abshewaga",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Abenezer_shewag_addis_001.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"},
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/CBE%20Headquarters.jpg?width=1400",caption:"Commercial Bank of Ethiopia headquarters tower",alt:"The Commercial Bank of Ethiopia headquarters tower in Addis Ababa",photographer:"Varavour",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:CBE_Headquarters.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      thingsToDo: ['National Museum of Ethiopia', 'Unity Park (Menelik Palace)', 'Ethnological Museum at AAU', 'Entoto Park eucalyptus trails', 'Shiromeda weaving & Tomoca coffee'],
      nearbyDestinations: ['Bishoftu Crater Lakes', 'Wenchi Crater Lake', 'Tiya Stelae'],
      transportAccess: 'Served by Addis Ababa Bole International Airport (ADD), Africa’s leading aviation hub.',
      bestSeason: 'Year-round; dry sunny conditions peak October–May.',
    },
    sourceName: 'Addis Ababa Cultural Institutions Reference',
    sourceUrl: 'https://www.ethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-harari-harar-jugol',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'UNESCO World Heritage',
    title: 'Harar Jugol Fortified Historic Town',
    alternativeNames: ['Harar', 'Jugol', 'ሐረር'],
    region: 'Harari',
    zoneOrCity: 'Harar',
    latitude: 9.3139,
    longitude: 42.1181,
    summary:
      'UNESCO-listed 16th-century walled town of 368 narrow alleys, 82 mosques, vibrant Harari gey gar houses, spice markets, and centuries-old coffee culture in eastern Ethiopia.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Harar%20Jugol%2C.jpg?width=1600",caption:"Historic House of Amir Abdulahi in Harar Jugol",alt:"Historic Harari architecture in the fortified old town of Harar",photographer:"Naif Mohamed",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Harar_Jugol%2C.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"},
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Harar%2C%20Ethiopia%20-%2052016721525.jpg?width=1600",caption:"Bazaar life in Harar Jugol",alt:"Historic bazaar street in Harar Jugol",photographer:"Ninara31",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Harar,_Ethiopia_-_52016721525.jpg",license:"CC BY 2.0",licenseUrl:"https://creativecommons.org/licenses/by/2.0/",verifiedAt:"2026-11-30"}
      ],
      
      historicalSignificance: 'Considered a major historic center of Islamic scholarship in the Horn of Africa; walled in the 16th century under Emir Nur ibn Mujahid.',
      thingsToDo: ['Walk Jugol’s five historic gates', 'Arthur Rimbaud House & Sherif Harar Museum', 'Evening hyena-feeding tradition', 'Harar coffee roasteries'],
      nearbyDestinations: ['Dire Dawa', 'Babile Elephant Sanctuary (check local access)'],
      transportAccess: 'Fly to Dire Dawa Airport (DIR), followed by ~1-hour highland climb by road.',
      bestSeason: 'October to March.',
    },
    sourceName: 'UNESCO World Heritage — Harar Jugol, the Fortified Historic Town',
    sourceUrl: 'https://whc.unesco.org/en/list/1189',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-afar-danakil-erta-ale-awash',
    domain: 'tourism',
    category: 'adventure',
    subcategory: 'Geological Extremes & Wildlife',
    title: 'Afar Rift, Danakil Depression (Erta Ale & Dallol) & Awash National Park',
    region: 'Afar',
    zoneOrCity: 'Kilbet Rasu / Awash Sebat Kilo',
    latitude: 13.6061,
    longitude: 40.6625,
    summary:
      'Extraordinary geological landscapes spanning Dallol’s hydrothermal salt-mineral terraces, Erta Ale’s volcanic shield, Lake Afdera salt flats, and Awash National Park’s canyon waterfalls.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/The%20volcano%20Erta%20Ale%20at%20the%20Danakil%20depression%20in%20Ethiopia.jpg?width=1200",caption:"Erta Ale eruption in the Danakil Depression",alt:"Erta Ale eruption in the Danakil Depression",photographer:"Iany 1958",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:The_volcano_Erta_Ale_at_the_Danakil_depression_in_Ethiopia.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"},
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Dallol%2C%20Danakil%20Depression.jpg?width=1200",caption:"Sulfur pond in Dallol, Danakil Depression",alt:"Sulfur pond in Dallol, Danakil Depression",photographer:"Barrowbob",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Dallol,_Danakil_Depression.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      naturalAttractions: ['Dallol sulfur/potash springs', 'Erta Ale volcano', 'Awash River canyon falls & oryx/kudu wildlife'],
      thingsToDo: ['Licensed 4x4 geological expedition to Danakil', 'Awash National Park game drive & Filwoha hot springs'],
      nearbyDestinations: ['Semera', 'Dire Dawa', 'Harar'],
      transportAccess: 'Awash Park sits ~210 km east of Addis Ababa; Danakil expeditions depart from Semera or Mekelle via licensed 4x4 convoys.',
      bestSeason: 'November to February ONLY (extreme temperatures exceed 45°C May–September).',
      travelAdvisory: 'Mandatory to travel with licensed expedition operators, local Afar scouts, and verified regional permits.',
    },
    sourceName: 'Ethiopian Geological & Conservation Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-dire-dawa-heritage-rail',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'Railway & Architectural Heritage',
    title: 'Dire Dawa Historic Railway Quarter & Kafira Market',
    alternativeNames: ['Kezira', 'Dirre Dhawaa'],
    region: 'Dire Dawa',
    zoneOrCity: 'Dire Dawa',
    latitude: 9.5931,
    longitude: 41.8661,
    summary:
      'Planned early-20th-century railway town founded along the Chemin de Fer Franco-Éthiopien, blending tree-lined Kezira boulevards, historic train workshops, Megala spice markets, and nearby Legoda rock art.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Passenger%20Acces%20of%20Dire%20Dawa%20Train%20Station.jpg?width=1200",caption:"Passenger access at Dire Dawa Train Station",alt:"Passenger access at Dire Dawa Train Station",photographer:"Qchasserieau",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Passenger_Acces_of_Dire_Dawa_Train_Station.jpg",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",verifiedAt:"2026-11-30"}
      ],
      
      thingsToDo: ['1902 Historic Railway Station Museum', 'Kezira architectural walk', 'Kafira spice & textile market', 'Base for Harar day trips'],
      nearbyDestinations: ['Harar Jugol (1 hr)', 'Awash National Park'],
      transportAccess: 'Ethiopian Airlines flights to Dire Dawa Airport (DIR) or Addis–Djibouti passenger rail.',
      bestSeason: 'November to February.',
    },
    sourceName: 'Dire Dawa Heritage Baseline',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-gambela-wetland-wildlife',
    domain: 'tourism',
    category: 'nature_wildlife',
    subcategory: 'National Park & Wetlands',
    title: 'Gambela National Park & Baro River Basin',
    region: 'Gambela',
    zoneOrCity: 'Gambela / Baro River',
    latitude: 7.9,
    longitude: 34.15,
    summary:
      'Ethiopia’s largest lowland wetland-savannah park, famous for seasonal migrations of white-eared kob alongside shoebill stork habitats and Baro River floodplain ecology.',
    details: {
      photos: [
        {url:"https://commons.wikimedia.org/wiki/Special:FilePath/Baro%20river%20Gambela.jpg?width=1200",caption:"Baro River in Gambela, Ethiopia",alt:"Baro River in Gambela, Ethiopia",photographer:"T U R K A I R O",sourceName:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/File:Baro_river_Gambela.jpg",license:"CC BY 2.0",licenseUrl:"https://creativecommons.org/licenses/by/2.0/",verifiedAt:"2026-11-30"}
      ],
      

      
      naturalAttractions: ['Baro & Akobo river floodplains', 'White-eared kob wildlife corridor', 'Wetland birdlife'],
      thingsToDo: ['Dry-season wildlife expedition with park rangers', 'Baro river sunset views in Gambela town'],
      transportAccess: 'Ethiopian Airlines flights to Gambela Airport.',
      bestSeason: 'January to April (dry season; wet-season floodplains limit vehicle access).',
      travelAdvisory: 'Coordinate park visits directly with Ethiopian Wildlife Conservation Authority (EWCA) and regional authorities.',
    },
    sourceName: 'Ethiopian Wildlife Conservation Baseline',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-central-tiya-stelae',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'UNESCO World Heritage Archaeological Site',
    title: 'Tiya Stelae Archaeological Site',
    alternativeNames: ['Tiya', 'Tiya World Heritage Site', 'Tiya Standing Stones'],
    region: 'Central Ethiopia',
    zoneOrCity: 'Gurage Zone · Sodo area',
    latitude: 8.43491,
    longitude: 38.6121,
    summary: 'A rural archaeological landscape south of Addis Ababa, recognized by UNESCO for its carved stone monuments. UNESCO describes 36 monuments at the site, including 32 carved stelae bearing symbols whose meaning and chronology are not fully established.',
    details: {
      locality: "Tiya",
      settlementType: 'rural',
      photos: [
        { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tiya%20stelae.jpg?width=1200', caption: 'Carved stelae at Tiya', alt: 'Carved stone stelae at the Tiya archaeological site', photographer: 'Philip Kromer (mrflip)', sourceName: 'Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Tiya_stelae.jpg', license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/', verifiedAt: '2026-11-30' },
        { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tiya%20stele.jpg?width=1200', caption: 'Individual carved stele at Tiya · second view', alt: 'A single carved stele at Tiya', photographer: 'Philip Kromer (mrflip)', sourceName: 'Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Tiya_stele.jpg', license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/', verifiedAt: '2026-11-30' },
      ],
      historicalSignificance: 'UNESCO records 36 monuments at Tiya, including 32 carved stelae decorated with symbols. The age and precise meaning of this archaeological culture have not been conclusively established; KAKU preserves that uncertainty rather than presenting speculation as fact.',
      thingsToDo: ['Explore the carved-stelae field respectfully', 'Read the site interpretation and UNESCO description before visiting', 'Combine the visit with other documented places in the Gurage area after checking current access'],
      transportAccess: 'UNESCO places Tiya south of Addis Ababa. KAKU has not yet recorded a verified current road distance, route condition or public-transport timetable for this profile; use live navigation and confirm local access before departure.',
      bestSeason: 'No destination-specific seasonal recommendation is currently documented by the cited source.',
      travelAdvisory: 'Confirm local access, opening arrangements and any site rules before travel.',
    },
    sourceName: 'UNESCO World Heritage Centre · Tiya',
    sourceUrl: 'https://whc.unesco.org/en/list/12/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-30',
  },
  {
    slug: 'tourism-oromia-melka-kunture-balchit',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'UNESCO World Heritage Archaeology',
    title: 'Melka Kunture and Balchit Prehistoric Archaeological Sites',
    alternativeNames: ['Melka Kunture', 'Balchit', 'Melka Kunture Prehistoric Site'],
    region: 'Oromia',
    zoneOrCity: 'Upper Awash Valley · south of Addis Ababa',
    latitude: 8.7025,
    longitude: 38.60833,
    summary: 'A serial archaeological and palaeontological property in the Upper Awash Valley, inscribed on the UNESCO World Heritage List in 2024. The sites preserve evidence of human occupation from around two million years ago and a long sequence of stone-tool cultures.',
    details: {
      locality: "Melka Kunture",
      settlementType: 'rural',
      photos: [
        { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Melka%20Kunture%20Prehistoric%20Site%20%2829125411875%29.jpg?width=1200', caption: 'Melka Kunture prehistoric site', alt: 'Excavated prehistoric archaeological site at Melka Kunture', photographer: 'Richard Mortel', sourceName: 'Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Melka_Kunture_Prehistoric_Site_(29125411875).jpg', license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/', verifiedAt: '2026-11-30' },
        { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Excavation%20site%20at%20Melka%20Kunture%20Prehistoric%20Site%2C%20roughly%20800%2C000%20years%20before%20the%20present%20%281%29%20%2829125984985%29.jpg?width=1200', caption: 'Excavation area at Melka Kunture · second view', alt: 'Archaeological excavation at Melka Kunture', photographer: 'Richard Mortel', sourceName: 'Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Excavation_site_at_Melka_Kunture_Prehistoric_Site,_roughly_800,000_years_before_the_present_(1)_(29125984985).jpg', license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/', verifiedAt: '2026-11-30' },
      ],
      historicalSignificance: 'UNESCO describes a long archaeological sequence spanning the Oldowan, Acheulean, Middle Stone Age and Late Stone Age, with evidence of hominin occupation from around two million years ago.',
      thingsToDo: ['Visit the open-air prehistoric museum and excavated areas', 'Explore the site museum and interpretive displays', 'Follow the marked walking paths and educational trails'],
      transportAccess: 'Visit Ethiopia reports the site is approximately 50 km south of Addis Ababa, with a journey of about 1.5 hours via the Addis–Butajira road. The same official tourism page mentions private cars and minibuses travelling toward Butajira. Treat these as published guidance, not a live route estimate; confirm current services and access.',
      bestSeason: 'No site-specific best-season advice is stated in the cited official tourism profile.',
      travelAdvisory: 'Confirm museum opening arrangements, site access and guide availability before setting out.',
    },
    sourceName: 'Visit Ethiopia · Ministry of Tourism; UNESCO World Heritage Centre',
    sourceUrl: 'https://www.visitethiopia.et/space/melka-kunture-and-balchit',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-30',
  },
  {
    slug: 'tourism-oromia-debre-libanos-monastery',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'Monastery · Gorge & Landscape',
    title: 'Debre Libanos Monastery and Jemma Gorge',
    alternativeNames: ['Debre Libanos', 'Portuguese Bridge', 'Jemma River Gorge'],
    region: 'Oromia',
    zoneOrCity: 'North Shewa Zone · Debre Libanos area',
    latitude: 9.730714,
    longitude: 38.80371,
    summary: 'A historic Ethiopian Orthodox monastic centre set beside the Jemma River gorge. The surrounding landscape includes the Portuguese Bridge and seasonal waterfall views; the official tourism guide describes the monastery as a pilgrimage destination and a place for hiking and birdwatching.',
    details: {
      locality: "Debre Libanos",
      settlementType: 'rural',
      photos: [
        { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Debre%20Libanos%20Monastery%20%2816267556266%29.jpg?width=1200', caption: 'Debre Libanos Monastery', alt: 'Debre Libanos Monastery in the Jemma Gorge landscape', photographer: 'Laika ac', sourceName: 'Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Debre_Libanos_Monastery_(16267556266).jpg', license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/', verifiedAt: '2026-11-30' },
      ],
      historicalSignificance: 'Visit Ethiopia describes Debre Libanos as a 13th-century monastery founded by Saint Tekle Haymanot. The same source documents the destruction of the original church and killings during the Italian occupation in 1937.',
      naturalAttractions: ['Jemma River Gorge', 'Portuguese Bridge', 'Seasonal waterfall below the bridge', 'Birdlife in the surrounding gorge'],
      thingsToDo: ['Visit the monastery while observing religious-site protocols', 'Walk to the Portuguese Bridge', 'Enjoy gorge viewpoints and birdwatching'],
      transportAccess: 'Visit Ethiopia reports Debre Libanos is about 130 km from Addis Ababa, 4.2 km from the Addis Ababa–Bahir Dar highway, and reachable by regular minibuses. It reports a typical journey of more than two hours; confirm current departures and road conditions.',
      accommodationNote: 'The official tourism guide says most visitors make a day trip and that nearby lodging options are limited. Confirm availability directly before planning an overnight stay.',
      bestSeason: 'The waterfall below Portuguese Bridge is described as especially impressive in the rainy season; check weather and walking conditions.',
      travelAdvisory: 'This is an active religious site. Respect worship, dress and photography guidance; check access arrangements locally.',
    },
    sourceName: 'Visit Ethiopia · Ministry of Tourism',
    sourceUrl: 'https://visitethiopia.et/space/debre-libanos',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-30',
  },
  {
    slug: 'tourism-oromia-dirre-sheikh-hussein',
    domain: 'tourism',
    category: 'historical_cultural',
    subcategory: 'Rural Sacred Heritage & Pilgrimage',
    title: 'Dirre Sheikh Hussein Sacred Heritage Landscape',
    alternativeNames: ['Dire Sheikh Hussein', 'Sheikh Hussein Shrine', 'Anajina'],
    region: 'Oromia',
    zoneOrCity: 'East Bale Zone · Gololcha area',
    latitude: 7.74939,
    longitude: 40.70431,
    summary: 'A rural sacred landscape in southeastern Oromia centred on the shrine of Sheikh Nur Hussein. The heritage portal describes a centuries-old centre of Islamic devotion and scholarship, with white-domed shrines, historic water features and biannual pilgrimage gatherings. The site is on Ethiopia’s UNESCO Tentative List, not the inscribed World Heritage List.',
    details: {
      locality: "Dirre Sheikh Hussein",
      settlementType: 'rural',
      photos: [
        { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dirre%20Sheikh%20Hussein.jpg?width=1200', caption: 'Dirre Sheikh Hussein sacred site', alt: 'Historic shrine complex at Dirre Sheikh Hussein', photographer: 'Nadphotos', sourceName: 'Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Dirre_Sheikh_Hussein.jpg', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', verifiedAt: '2026-11-30' },
      ],
      historicalSignificance: 'The site is included on UNESCO’s Tentative List (submitted in 2011). Its living religious significance and community practices should be understood through local custodians and respectful engagement.',
      culturalSignificance: 'The heritage portal describes white, conical-domed shrines, pilgrimage traditions and sacred landmarks. Visitors should seek local guidance and follow community protocols, especially during religious gatherings.',
      naturalAttractions: ['Wabi Shebelle valley landscape', 'Seasonal rivers and surrounding rural plains'],
      thingsToDo: ['Learn about the shrine and its heritage with local guidance', 'Observe pilgrimage traditions respectfully', 'Visit only areas where community custodians permit access'],
      transportAccess: 'The destination is in a remote rural area. KAKU has not yet verified a current road route, public-transport schedule, road surface or travel time. Plan with a locally informed operator and confirm conditions before departure.',
      bestSeason: 'No reliable destination-specific seasonal recommendation is recorded yet.',
      travelAdvisory: 'This is a living sacred place. Coordinate with local custodians, respect religious practice and obtain permission before photographing people or ceremonies.',
    },
    sourceName: 'Dire Sheikh Hussein Heritage Portal · UNESCO Tentative List',
    sourceUrl: 'https://www.diresheikhussein.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-30',
  },
  {
    slug: 'tourism-southwest-kafa-biosphere-reserve',
    domain: 'tourism',
    category: 'nature_wildlife',
    subcategory: 'UNESCO Biosphere Reserve · Forest & Coffee Heritage',
    title: 'Kafa Biosphere Reserve and Bonga Forest Landscapes',
    alternativeNames: ['Kaffa Biosphere Reserve', 'Kafa Forest', 'Bonga Forest'],
    region: 'Southwest Ethiopia Peoples’ Region',
    zoneOrCity: 'Kafa Zone · Bonga',
    latitude: 7.503639,
    longitude: 35.795222,
    summary: 'A large UNESCO-recognized biosphere reserve in Ethiopia’s southwestern highlands, known for wild Coffea arabica, montane rainforest, biodiversity and forest-based livelihoods. Bonga is the main visitor gateway, with locally based guides and community knowledge central to responsible visits.',
    details: {
      locality: "Bonga and Kafa forest settlements",
      settlementType: 'mixed',
      photos: [
        { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Village%20Life%2C%20Kafa%2C%20Ethiopia%20%2811267503786%29.jpg?width=1200', caption: 'Village life in Kafa, Ethiopia', alt: 'Village life in the Kafa area of southwestern Ethiopia', photographer: 'Rod Waddington', sourceName: 'Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Village_Life,_Kafa,_Ethiopia_(11267503786).jpg', license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/', verifiedAt: '2026-11-30' },
      ],
      historicalSignificance: 'Kafa is widely associated with the origin and genetic diversity of wild Arabica coffee. UNESCO’s Man and the Biosphere Programme recognizes the reserve for its ecological and human landscape.',
      culturalSignificance: 'The Bonga visitor area offers coffee heritage interpretation and community-led forest experiences. Visitors should book through locally based guides and follow community access and conservation protocols.',
      naturalAttractions: ['Montane rainforest and wild coffee forests', 'God’s Bridge natural rock formation', 'Mother Coffee Tree area', 'Forest birds and black-and-white colobus habitat'],
      thingsToDo: ['Arrange a guided forest walk from Bonga', 'Visit the Coffee Museum in Bonga', 'Explore God’s Bridge with a local guide', 'Learn about wild coffee and forest conservation'],
      transportAccess: 'The Ministry of Tourism’s Visit Ethiopia guide says the reserve is best accessed via Jimma, about 325 km from Addis Ababa, followed by a 120 km asphalt road from Jimma to Bonga. It also describes scheduled flights to Jimma and locally based guides in Bonga. These are published guide figures, not live route calculations.',
      accommodationNote: 'Bonga is the main visitor base. Confirm accommodation availability and the current status of locally guided walks before travelling.',
      bestSeason: 'No single best-season window is stated in the cited visitor guide; confirm rainfall, forest trail conditions and guide availability locally.',
      travelAdvisory: 'Use locally based guides and check current road and regional travel advice before departure.',
    },
    sourceName: 'UNESCO Man and the Biosphere Programme; Visit Ethiopia · Ministry of Tourism',
    sourceUrl: 'https://www.visitethiopia.et/space/kafa-biosphere-reserve',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-30',
  },
  {
    slug: 'tourism-amhara-blue-nile-gorge',
    domain: 'tourism',
    category: 'nature_wildlife',
    subcategory: 'River Gorge · Scenic Landscape',
    title: 'Blue Nile Gorge (Abay Gorge)',
    alternativeNames: ['Abay Gorge', 'Gorge of the Nile', 'Blue Nile Canyon'],
    region: 'Amhara',
    zoneOrCity: 'North Shewa · Dejen–Gohatsion corridor',
    latitude: 10.06489,
    longitude: 38.20415,
    summary: 'A dramatic section of the Blue Nile valley where the river cuts through the Ethiopian Plateau. The gorge is a major geological landscape and a scenic stop on the Addis Ababa–Debre Markos road corridor. Viewpoints and road access should be assessed locally before stopping.',
    details: {
      locality: "Blue Nile Gorge viewpoint area",
      settlementType: 'rural',
      photos: [
        { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Blue%20Nile%20Gorge%20-%20North%20of%20Addis%20Ababa%20-%20Ethiopia%20%288678191724%29.jpg?width=1200', caption: 'Blue Nile Gorge north of Addis Ababa', alt: 'View across the Blue Nile Gorge in Ethiopia', photographer: 'Adam Jones', sourceName: 'Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Blue_Nile_Gorge_-_North_of_Addis_Ababa_-_Ethiopia_(8678191724).jpg', license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/', verifiedAt: '2026-11-30' },
      ],
      historicalSignificance: 'The gorge exposes a deep geological sequence across the Ethiopian Plateau. A Nature paper describes the Addis Ababa–Debre Markos road crossing near 10°05′N, 38°10′E and discusses the region’s exposed basalt and sedimentary formations.',
      naturalAttractions: ['Deep Blue Nile river valley', 'Steep escarpments and highland viewpoints', 'Geological formations along the gorge'],
      thingsToDo: ['View the gorge from safe, established stopping points', 'Combine with a planned journey toward Debre Markos after checking road conditions', 'Use a local guide for walks away from the main road'],
      transportAccess: 'Visit Ethiopia describes the gorge as around 200 km from Addis Ababa; the Embassy of Ethiopia has published a figure of 225 km. These are differing published estimates, not a live route measurement. Use current navigation and confirm safe stopping points; do not stop on the carriageway.',
      bestSeason: 'No destination-specific seasonal recommendation is recorded in the cited sources.',
      travelAdvisory: 'Use only safe pull-offs and established viewpoints. Avoid roadside stops where visibility, traffic or security conditions are unsuitable.',
    },
    sourceName: 'Visit Ethiopia · Ministry of Tourism; Embassy of Ethiopia; Nature',
    sourceUrl: 'https://www.visitethiopia.et/space/the-blue-nile-falls',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-30',
  },
  {
    slug: 'tourism-routes-northern-and-southern-circuits',
    domain: 'tourism',
    category: 'travel_routes',
    subcategory: 'Suggested Itineraries',
    title: 'National Travel Circuits: Northern Historical & Southern Rift/Coffee Corridors',
    region: 'Multi-Regional',
    summary:
      'Two primary geographic circuits organize travel across Ethiopia: (1) Northern Historical & Highland Circuit (Addis → Bahir Dar/Lake Tana → Gondar → Simien → Axum → Lalibela) and (2) Southern Rift Valley, Coffee & Heritage Circuit (Addis → Bishoftu → Langano → Hawassa → Yirgacheffe → Bale Mountains → Arba Minch/Konso).',
    details: {
      thingsToDo: [
        'Use Ethiopian Airlines domestic network to bridge mountainous distances efficiently',
        'Pair Eastern Harar Jugol & Dire Dawa rail heritage with Awash National Park',
      ],
      bestSeason: 'October–March across most highland and Rift Valley circuits.',
      dataAvailabilityNote: 'Domestic airfares, tour operator packages, and hotel availability are not fabricated on KAKU; verify schedules directly via ethiopianairlines.com and licensed tour operators.',
    },
    sourceName: 'Ethiopian Airlines Network & UNESCO Heritage Corridors',
    sourceUrl: 'https://www.ethiopianairlines.com/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'tourism-travel-advisories-and-visitor-verification',
    domain: 'tourism',
    category: 'travel_advisory',
    subcategory: 'Safety, Visas & Service Transparency',
    title: 'Travel Advisories, e-Visa, Domestic Air Access & Honest Service Verification',
    region: 'National',
    summary:
      'Essential traveler preparation: official Ethiopian e-Visa portal rules, yellow-fever/health guidance, highland altitude awareness (Addis Ababa 2,355m), and KAKU’s strict zero-fabrication policy for hotels, guides, and security conditions.',
    details: {
      transportAccess: 'International arrivals via Bole International Airport (ADD); domestic hubs connect 20+ regional airports.',
      accommodationNote: 'KAKU does not invent hotel star ratings, room prices, or unverified tour operator reviews. Institutions and hospitality operators may submit verified details for editorial review.',
      travelAdvisory: 'Always consult official embassy/government travel advisories and Ethiopian regional tourism bureaus before undertaking overland routes in northern or remote lowland areas.',
    },
    sourceName: 'Immigration & Citizenship Service / Ethiopian Tourism Reference',
    sourceUrl: 'https://www.evisa.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 3. ECONOMY
  // =========================================================
  {
    slug: 'economy-macro-structure-and-gdp-drivers',
    domain: 'economy',
    category: 'macro_structure',
    subcategory: 'National Accounts',
    title: 'Structure of Ethiopia’s Economy: Services, Agriculture & Industry',
    region: 'National',
    summary:
      'Ethiopia’s GDP balances a fast-growing services sector (aviation, telecom, banking, trade), foundational smallholder agriculture (largest employer and merchandise export earner), and an industrial/construction base centered on hydropower, manufacturing parks, and cement.',
    details: {
      sectorScope: 'Services (~40%+ of GDP), Agriculture (~30–36% of GDP), Industry & Construction (~23–28% of GDP) per World Bank national accounts.',
      dataAvailabilityNote: 'Exact annual World Bank percentage shares are dynamically synced in the Economic Indicators dashboard above with explicit reporting years.',
    },
    sourceName: 'World Bank Open Data API — Ethiopia',
    sourceUrl: 'https://data.worldbank.org/country/ethiopia',
    verificationStatus: 'VERIFIED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'economy-fx-monetary-policy-and-imf-ecf',
    domain: 'economy',
    category: 'monetary_fx',
    subcategory: 'Monetary Reform',
    title: 'July 2024 Birr Float, NBE Monetary Policy & IMF $3.4B ECF Program',
    region: 'National',
    summary:
      'On July 29, 2024, the National Bank of Ethiopia shifted the Birr to a market-clearing float, introduced an interest-rate-based monetary policy framework, and unlocked a $3.4B IMF Extended Credit Facility alongside debt restructuring talks.',
    details: {
      regulatoryBasis: 'National Bank of Ethiopia Foreign Exchange Directive FXD/01/2024 & Homegrown Economic Reform Agenda 2.0',
      dataAvailabilityNote: 'Official sources highlight formal FX liquidity gains while independent domestic industry surveys debate import-cost pass-through and inflation.',
    },
    sourceName: 'National Bank of Ethiopia & IMF',
    sourceUrl: 'https://nbe.gov.et/',
    verificationStatus: 'DISPUTED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'economy-external-trade-exports-and-balance',
    domain: 'economy',
    category: 'external_trade',
    subcategory: 'Balance of Payments',
    title: 'External Trade Balance: Merchandise Exports, Aviation Services & Imports',
    region: 'National',
    summary:
      'Merchandise exports are led by Arabica coffee, gold, oilseeds (sesame), cut flowers, pulses, and regional electricity exports, while imports of refined petroleum, fertilizer, machinery, and industrial inputs sustain structural trade-deficit dynamics.',
    details: {
      sectorScope: 'Exports of goods & services (% of GDP) and Imports (% of GDP) are tracked via live World Bank trade series.',
    },
    sourceName: 'World Bank & National Bank of Ethiopia',
    sourceUrl: 'https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS?locations=ET',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'economy-digital-finance-and-capital-markets',
    domain: 'economy',
    category: 'digital_finance',
    subcategory: 'Fintech & Capital Markets',
    title: 'Digital Financial Inclusion (Telebirr, M-Pesa, EthSwitch) & Ethiopian Securities Exchange',
    region: 'National',
    summary:
      'Rapid mobile money adoption via Telebirr and Safaricom M-Pesa, QR/interbank clearing through EthSwitch, Fayda national digital ID integration, and launch preparations for the Ethiopian Securities Exchange (ESX).',
    details: {
      regulatoryBasis: 'Capital Market Proclamation No. 1248/2021 & National Bank of Ethiopia Payment Instrument Issuers Directives',
    },
    sourceName: 'National Bank of Ethiopia & Ethio Telecom',
    sourceUrl: 'https://nbe.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 4. BUSINESS & TRADE
  // =========================================================
  {
    slug: 'business-ecx-commodity-trading-and-direct-export',
    domain: 'business',
    category: 'commodities_trade',
    subcategory: 'Agricultural Marketplaces',
    title: 'Ethiopia Commodity Exchange (ECX) & Direct Specialty Coffee Channels',
    region: 'Addis Ababa / Multi-Regional',
    summary:
      'Explains how Ethiopian coffee, sesame, and pulses flow through ECX’s regional warehouses and electronic grading alongside direct specialty traceability exports licensed by ECTA.',
    details: {
      regulatoryBasis: 'ECTA Coffee Quality Control & Marketing Directives; ECX Trading Rules',
      sectorScope: 'Spot commodity grading, warehouse receipts, and exporter quality verification.',
    },
    sourceName: 'Ethiopian Coffee & Tea Authority / Trade Reference',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'business-multimodal-logistics-modjo-djibouti',
    domain: 'business',
    category: 'logistics_customs',
    subcategory: 'Dry Ports & Maritime Access',
    title: 'Multimodal Freight, Modjo Dry Port & Addis–Djibouti Trade Logistics',
    region: 'Oromia / Dire Dawa',
    summary:
      'As a landlocked economy, Ethiopia handles the overwhelming share of seaborne trade via Djibouti maritime terminals connected inland through Ethiopian Shipping & Logistics (ESL) dry ports at Modjo, Dire Dawa, Kality, and Semera.',
    details: {
      sectorScope: 'Container consolidation, rail-truck intermodal transit, and inland customs clearance.',
    },
    sourceName: 'Ethiopian Shipping & Logistics / Trade Corridor Baseline',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'business-customs-and-commercial-registration',
    domain: 'business',
    category: 'regulations',
    subcategory: 'Licensing & Tax',
    title: 'Commercial Registration, MoTRI Trade Licensing & Ethiopian Customs Commission',
    region: 'National',
    summary:
      'Core compliance pathway for domestic and foreign businesses operating in Ethiopia: commercial registry verification, Ministry of Trade & Regional Integration (MoTRI) sector licensing, Ministry of Revenues TIN/VAT compliance, and ASYCUDA customs clearance.',
    details: {
      regulatoryBasis: 'Commercial Code of Ethiopia (Proclamation No. 1243/2021) & Customs Proclamation',
    },
    sourceName: 'Ethiopian Investment Commission & Federal Trade Reference',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'business-major-enterprises-aviation-telecom-banking',
    domain: 'business',
    category: 'enterprises',
    subcategory: 'Corporate Landscape',
    title: 'Flagship Enterprises: Ethiopian Airlines, Ethio Telecom, CBE & Industrial Exporters',
    region: 'Addis Ababa / National',
    summary:
      'Overview of Ethiopia’s major commercial anchors—Ethiopian Airlines Group (cargo/passenger hub), Ethio Telecom and Safaricom Ethiopia, Commercial Bank of Ethiopia alongside private banks, and export manufacturers.',
    details: {
      sectorScope: 'Aviation cargo for flowers/perishables, enterprise telecom, commercial banking, and light manufacturing.',
    },
    sourceName: 'Ethiopian Airlines & Enterprise Filings Reference',
    sourceUrl: 'https://www.ethiopianairlines.com/',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 5. INVESTMENT
  // =========================================================
  {
    slug: 'investment-proclamation-1180-eic-framework',
    domain: 'investment',
    category: 'legal_procedures',
    subcategory: 'FDI Legal Framework',
    title: 'Investment Proclamation No. 1180/2020, Regulation 474/2020 & EIC One-Stop Licensing',
    region: 'National',
    summary:
      'Establishes Ethiopia’s negative-list market access regime, permitting foreign investors in open sectors subject to minimum capital requirements ($200k wholly foreign, $150k JV, or lower thresholds for engineering/consultancy) and NBE capital registration.',
    details: {
      regulatoryBasis: 'Investment Proclamation No. 1180/2020 & Council of Ministers Regulation No. 474/2020',
      officialWebsite: 'https://www.investethiopia.gov.et/',
    },
    sourceName: 'Ethiopian Investment Commission (EIC)',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'investment-industrial-parks-and-sez',
    domain: 'investment',
    category: 'industrial_parks_sez',
    subcategory: 'Special Economic Zones',
    title: 'Industrial Parks & Special Economic Zones (Hawassa, Bole Lemi, Adama, Dire Dawa FTZ)',
    region: 'Sidama, Addis Ababa, Oromia, Dire Dawa',
    summary:
      'Plug-and-play export manufacturing and logistics estates administered by IPDC and EIC, transitioning under Ethiopia’s Special Economic Zone (SEZ) Proclamation to unlock customs-free zones, commercial services, and export incentives.',
    details: {
      regulatoryBasis: 'Special Economic Zone Proclamation No. 1322/2024',
      sectorScope: 'Textiles/garments, pharmaceuticals, agro-processing, ICT/BPO, and free-trade logistics.',
    },
    sourceName: 'Ethiopian Investment Commission & IPDC Reference',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'investment-priority-sectors-and-banking-opening',
    domain: 'investment',
    category: 'priority_sectors',
    subcategory: 'Market Opportunities',
    title: 'Priority Sectors: Agro-Processing, Renewable Energy, ICT, Logistics & Financial Opening',
    region: 'National',
    summary:
      'Examines sectors prioritized by Ethiopian economic policy and 2024–2025 legislative openings—including agro-value addition, green energy PPPs, telecom/fintech, import substitution, and regulated foreign bank entry frameworks.',
    details: {
      sectorScope: 'Distinguishes statutory sector openings from KAKU analytical assessments and commercial listings.',
    },
    sourceName: 'EIC & National Bank of Ethiopia Reference',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'investment-risks-fx-repatriation-and-diligence',
    domain: 'investment',
    category: 'risks_compliance',
    subcategory: 'Due Diligence',
    title: 'Investor Risk Matrix: FX Repatriation, Logistics Costs & Regional Due Diligence',
    region: 'National',
    summary:
      'Balanced risk briefing covering NBE foreign-equity repatriation rules, inland logistics timelines via Djibouti, regional security variability, and customs/tax compliance checks before capital deployment.',
    details: {
      dataAvailabilityNote: 'Check latest NBE FX directives and regional investment bureau land rules directly before execution.',
    },
    sourceName: 'World Bank / IMF & Independent Business Press',
    sourceUrl: 'https://www.imf.org/en/Countries/ETH',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 6. EDUCATION & CAREERS
  // =========================================================
  {
    slug: 'education-public-research-universities-directory',
    domain: 'education',
    category: 'universities',
    subcategory: 'Public Universities',
    title: 'Major Ethiopian Public Universities (AAU, Jimma, Hawassa, Bahir Dar, Mekelle, Haramaya, ASTU)',
    region: 'National (All Major Regions)',
    summary:
      'Ethiopia operates 45+ public universities categorized across Research, Applied Science, Comprehensive, and Specialized universities—led by newly autonomous Addis Ababa University alongside regional flagships.',
    details: {
      keyPrograms: ['Medicine & Public Health (AAU, Jimma, Gondar, St. Paul’s)', 'Engineering & Applied Sciences (AAiT, ASTU, AASTU, Bahir Dar)', 'Agriculture & Forestry (Haramaya, Hawassa Wondo Genet, Jimma)'],
      officialWebsite: 'https://www.aau.edu.et/',
    },
    sourceName: 'Addis Ababa University & Ministry of Education Baseline',
    sourceUrl: 'https://www.aau.edu.et/',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'education-tvet-and-workforce-skills',
    domain: 'education',
    category: 'tvet_careers',
    subcategory: 'Vocational Training',
    title: 'Technical & Vocational Education and Training (TVET) & Industrial Skills',
    region: 'National',
    summary:
      'Structured Levels I–V competency training overseen by the Ministry of Labor and Skills and regional TVET bureaus, supplying certified technicians for manufacturing, construction, hospitality, ICT, and agribusiness.',
    details: {
      keyPrograms: ['Competency-based occupational standards', 'Apprenticeships linked to industrial parks and construction trades'],
    },
    sourceName: 'Ethiopian Education & Training Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'education-agricultural-and-scientific-research',
    domain: 'education',
    category: 'research_institutes',
    subcategory: 'National Research Network',
    title: 'Research Institutes: EIAR, EPHI & Ethiopian Academy of Sciences',
    region: 'Oromia / Addis Ababa / Regional Centers',
    summary:
      'Tracks Ethiopia’s applied scientific institutes—Ethiopian Institute of Agricultural Research (EIAR, including Jimma Coffee Research), Ethiopian Public Health Institute (EPHI), and peer-reviewed Crossref research outputs.',
    details: {
      keyPrograms: ['Climate-resilient wheat & coffee genetics (EIAR)', 'Infectious disease & nutrition research (EPHI)', 'Crossref DOI research indexing on KAKU'],
    },
    sourceName: 'Crossref & Ethiopian Research Institutions Reference',
    sourceUrl: 'https://api.crossref.org/works?query=ethiopia',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'education-admissions-scholarships-eta',
    domain: 'education',
    category: 'admissions_scholarships',
    subcategory: 'Guidance & Accreditation',
    title: 'University Admissions, Credential Equivalence (ETA) & Scholarship Verification',
    region: 'National',
    summary:
      'Explains national Grade 12 university placement, Education and Training Authority (ETA) degree authentication/private-college accreditation checks, and official international scholarship channels.',
    details: {
      dataAvailabilityNote: 'Application deadlines and private tuition schedules change annually; always verify directly on host university and ETA portals.',
    },
    sourceName: 'Ethiopian Higher Education Baseline',
    sourceUrl: 'https://www.aau.edu.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 7. HEALTH & SOCIETY
  // =========================================================
  {
    slug: 'health-three-tier-system-and-hep',
    domain: 'health',
    category: 'health_system',
    subcategory: 'Health Governance',
    title: 'Ethiopia’s Three-Tier Healthcare System & Health Extension Program',
    region: 'National',
    summary:
      'Public healthcare is structured into primary units (health posts, health centers, primary hospitals), secondary general hospitals, and tertiary specialized referral hospitals, anchored community-wide by Ethiopia’s Health Extension Program.',
    details: {
      keyPrograms: ['Rural & Urban Health Extension Workers', 'Community-Based Health Insurance (CBHI)', 'Maternal & Immunization Programs'],
      dataAvailabilityNote: 'Institutional overview only — never clinical or medical guidance.',
    },
    sourceName: 'World Health Organization (WHO) — Ethiopia Profile',
    sourceUrl: 'https://www.who.int/countries/eth',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'health-major-referral-hospitals',
    domain: 'health',
    category: 'hospitals_facilities',
    subcategory: 'Tertiary & Teaching Hospitals',
    title: 'Major Federal & Regional Referral Hospitals (Tikur Anbessa, St. Paul’s, Regional Centers)',
    region: 'Addis Ababa / Regional Capitals',
    summary:
      'Highlights Ethiopia’s major public teaching and specialized referral hospitals—including Tikur Anbessa Specialized Hospital (AAU), St. Paul’s Hospital Millennium Medical College, ALERT Center, Jimma, Gondar, Hawassa, Ayder (Mekelle), and Hiwot Fana (Harar).',
    details: {
      dataAvailabilityNote: 'For emergency care or active department schedules, contact licensed Ministry of Health or hospital directories directly.',
    },
    sourceName: 'WHO & Teaching Hospital Reference',
    sourceUrl: 'https://www.who.int/countries/eth',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'health-ephi-public-health-and-wash',
    domain: 'health',
    category: 'public_health_wash',
    subcategory: 'Public Health & Water',
    title: 'EPHI Disease Surveillance, Maternal Health & Water/Sanitation (WASH)',
    region: 'National',
    summary:
      'Tracks public health surveillance coordinated by the Ethiopian Public Health Institute (EPHI), malaria/infectious disease prevention, nutrition initiatives, and national One WASH clean water & sanitation efforts.',
    details: {
      keyPrograms: ['EPHI Public Health Emergency Management', 'One WASH National Program', 'WHO & UNICEF joint health reporting'],
    },
    sourceName: 'WHO & UN Ethiopia Reporting',
    sourceUrl: 'https://www.who.int/countries/eth',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 8. LIVING & WORKING IN ETHIOPIA
  // =========================================================
  {
    slug: 'living-work-permits-residency-and-yellow-card',
    domain: 'living',
    category: 'permits_diaspora',
    subcategory: 'Immigration & Diaspora Services',
    title: 'Work Permits, Residence Visas & Ethiopian Origin ID ("Yellow Card")',
    region: 'Addis Ababa / National',
    summary:
      'Outlines statutory pathways for foreign professionals (employment work permits via MoLS/EIC paired with ICS residence permits) and the Ethiopian Origin ID card for diaspora of Ethiopian descent.',
    details: {
      regulatoryBasis: 'Immigration & Citizenship Service (ICS) and Ethiopian Diaspora Service procedures',
      dataAvailabilityNote: 'Permit fees and document checklists update periodically; confirm directly with ICS or EIC.',
    },
    sourceName: 'EIC & Ethiopian Immigration Reference',
    sourceUrl: 'https://www.evisa.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'living-cities-housing-and-urban-transport',
    domain: 'living',
    category: 'cities_housing_transit',
    subcategory: 'Urban Life',
    title: 'Major Cities, Addis Ababa Districts, Transport & Cost-of-Living Context',
    region: 'Addis Ababa, Hawassa, Adama, Bahir Dar, Dire Dawa',
    summary:
      'Compares urban neighborhoods and transport infrastructure across Addis Ababa (Bole, Kazanchis, Old Airport, CMC, Summit, Sarbet), Light Rail & ride-hailing apps, and fast-growing regional hubs like Hawassa and Adama.',
    details: {
      dataAvailabilityNote: 'KAKU avoids fabricating monthly apartment rent tables; housing costs fluctuate substantially by currency arrangements, district, and lease terms.',
    },
    sourceName: 'EIC Relocation & Urban Reference',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'living-banking-mobile-money-and-connectivity',
    domain: 'living',
    category: 'banking_digital',
    subcategory: 'Daily Services',
    title: 'Banking Accounts, Telebirr, M-Pesa, Fiber Broadband & Utilities',
    region: 'National',
    summary:
      'Practical guide to opening domestic bank accounts (Commercial Bank of Ethiopia and private banks), using Telebirr and M-Pesa Ethiopia for daily QR/bill payments, registering SIM cards/fiber internet, and Fayda digital ID rollout.',
    details: {
      sectorScope: 'Ethiopian Electric Utility (EEU), Ethio Telecom 4G/5G & Fiber, Safaricom Ethiopia, and EthSwitch ATM/QR network.',
    },
    sourceName: 'National Bank of Ethiopia & Telecom Sector Baseline',
    sourceUrl: 'https://nbe.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 9. NEWS & NATIONAL DEVELOPMENTS
  // =========================================================
  {
    slug: 'news-source-ecosystem-and-copyright-attribution',
    domain: 'news',
    category: 'source_ecosystem',
    subcategory: 'Verification & Attribution',
    title: 'Ethiopian News Ecosystem: Official Wires, Independent Press & International Media',
    region: 'National & International',
    summary:
      'KAKU monitors official Ethiopian feeds (ENA, NBE), independent Ethiopian business press (Addis Fortune, Capital Ethiopia, Ethiopian Monitor, AllAfrica), and global outlets (BBC, DW, Al Jazeera, UN News)—storing brief factual summaries and direct links while clearly separating reporting from official statements.',
    details: {
      dataAvailabilityNote: 'Publishers requiring explicit API/allowlist authorization (Addis Standard, The Reporter Ethiopia, ReliefWeb) are transparently flagged in the Source Health Registry.',
    },
    sourceName: 'KAKU Source Health & Corroboration Registry',
    sourceUrl: 'https://addisfortune.news/',
    verificationStatus: 'VERIFIED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 10. INFRASTRUCTURE & NATIONAL PROJECTS
  // =========================================================
  {
    slug: 'infrastructure-hydropower-and-east-african-grid',
    domain: 'infrastructure',
    category: 'energy_dams',
    subcategory: 'Power Generation & Transmission',
    title: 'Hydropower Backbone (GERD, Koysha, Gilgel Gibe) & Regional Power Exports',
    region: 'Benishangul-Gumuz / South West / Oromia',
    summary:
      'Details Ethiopia’s electricity generation expansion across the Blue Nile (GERD ~5,150 MW) and Omo-Gibe cascade (Gibe III & Koysha ~1,800–2,160 MW), alongside high-voltage power export interconnectors to Kenya, Djibouti, and Sudan.',
    details: {
      sectorScope: 'Ethiopian Electric Power (EEP) generation and cross-border transmission.',
    },
    sourceName: 'ENA & International Energy Reporting',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'infrastructure-rail-expressways-dry-ports',
    domain: 'infrastructure',
    category: 'transport_corridors',
    subcategory: 'Surface Corridors',
    title: 'Addis–Djibouti Standard Gauge Rail, Expressways & Inland Dry Ports',
    region: 'Addis Ababa / Oromia / Dire Dawa / Sidama',
    summary:
      'Core surface trade arteries: the 752 km electrified Addis Ababa–Djibouti Railway, the Modjo–Hawassa Expressway, the Addis–Adama Expressway, and Modjo / Dire Dawa inland container dry ports.',
    details: {
      sectorScope: 'Connects agricultural, textile, and industrial hubs to Red Sea maritime lanes.',
    },
    sourceName: 'Ethio-Djibouti Railway & ESL Reference',
    sourceUrl: 'https://www.ena.et/web/eng',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'infrastructure-aviation-telecom-urban-water',
    domain: 'infrastructure',
    category: 'aviation_telecom_urban',
    subcategory: 'Aviation, 5G & Urban Corridors',
    title: 'Bishoftu Mega-Airport Pipeline, 5G Telecom Rollout & Urban Water/Corridor Works',
    region: 'Oromia / Addis Ababa / National',
    summary:
      'Covers Ethiopian Airlines’ planned Bishoftu International Airport (procurement/structuring), competitive 4G/5G telecom expansion by Ethio Telecom and Safaricom Ethiopia, and urban water & Addis Ababa corridor redevelopment.',
    details: {
      dataAvailabilityNote: 'Bishoftu Greenfield Airport remains in design/financing procurement—never reported as completed.',
    },
    sourceName: 'Ethiopian Airlines & BBC News Africa',
    sourceUrl: 'https://www.bbc.com/news/world-africa',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },

  // =========================================================
  // 11. GOVERNMENT & PUBLIC POLICY
  // =========================================================
  {
    slug: 'government-federal-institutions-and-mandates',
    domain: 'government',
    category: 'institutions',
    subcategory: 'Constitutional & Executive Bodies',
    title: 'Federal Institutions & Regulatory Mandates (NBE, EIC, MoF, ESS, ECTA, MoTRI)',
    region: 'Addis Ababa / Federal',
    summary:
      'Maps institutional mandates under Ethiopia’s parliamentary federal system: House of Peoples’ Representatives, House of Federation, National Bank of Ethiopia (monetary/FX), Ministry of Finance (fiscal/PPPs), EIC (investment), ESS (statistics), and specialized authorities.',
    details: {
      regulatoryBasis: '1995 Constitution of the Federal Democratic Republic of Ethiopia & Executive Proclamation',
    },
    sourceName: 'Federal Government Portal & NBE / EIC',
    sourceUrl: 'https://www.ethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'government-landmark-laws-proclamations',
    domain: 'government',
    category: 'laws_policies',
    subcategory: 'Economic & Legal Proclamations',
    title: 'Landmark Proclamations: Investment 1180/2020, Capital Market, SEZ & Commercial Code',
    region: 'National',
    summary:
      'Catalogs pivotal federal statutes shaping Ethiopia’s economy and governance: the revised 2021 Commercial Code, Investment Proclamation 1180/2020, Capital Market Proclamation 1248/2021, SEZ Proclamation 1322/2024, and NBE FX Directive FXD/01/2024.',
    details: {
      regulatoryBasis: 'Federal Negarit Gazeta Proclamations',
    },
    sourceName: 'EIC & National Bank of Ethiopia Legal References',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'government-official-portal-reachability-audit',
    domain: 'government',
    category: 'portal_audit',
    subcategory: 'Data Transparency',
    title: 'Official Ethiopian Government Portal Reachability & API Availability Audit',
    region: 'National',
    summary:
      'Documents real technical availability of Ethiopian official sources: NBE RSS and ENA public web pages sync reliably from cloud hosts, whereas ess.gov.et, investethiopia.gov.et, and mofed.gov.et currently block or time out on automated international cloud requests.',
    details: {
      dataAvailabilityNote: 'KAKU never fabricates live feeds when an official ministry portal is unreachable; pending status is explicitly displayed.',
    },
    sourceName: 'KAKU Live Source Health Audit',
    sourceUrl: 'https://nbe.gov.et/',
    verificationStatus: 'VERIFIED',
    lastVerifiedAt: '2026-11-26',
  },

  // =========================================================
  // 12. AGRICULTURE & NATURAL RESOURCES
  // =========================================================
  {
    slug: 'agriculture-arabica-coffee-national-value-chain',
    domain: 'agriculture',
    category: 'export_crops',
    subcategory: 'Flagship Export Commodity',
    title: 'Ethiopian Arabica Coffee: Genetic Origin, Smallholder Zones & Global Export Chain',
    alternativeNames: ['Buna', 'ቡና'],
    region: 'Oromia, Sidama, South Ethiopia, South West Ethiopia',
    summary:
      'Ethiopia is the genetic birthplace of Coffea arabica. Smallholder farmers across Jimma, Guji, Wollega, Sidama, Yirgacheffe, Kaffa, and Hararghe supply Ethiopia’s #1 merchandise export earner through washed and natural sun-dried processing.',
    details: {
      sectorScope: 'Connected on KAKU to ECTA grading, ECX trading, EIAR Jimma agronomy research, Modjo Dry Port logistics, and NBE FX retention directives.',
    },
    sourceName: 'World Bank, ENA & UNESCO Biosphere References',
    sourceUrl: 'https://data.worldbank.org/country/ethiopia',
    verificationStatus: 'CORROBORATED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'agriculture-cereals-teff-wheat-oilseeds-pulses',
    domain: 'agriculture',
    category: 'food_crops_livestock',
    subcategory: 'Staple & Non-Coffee Crops',
    title: 'Staple Cereals (Teff, Irrigated Wheat, Maize) & Export Oilseeds/Pulses',
    region: 'Oromia, Amhara, Tigray, Central Ethiopia',
    summary:
      'Examines Ethiopia’s domestic staple grain foundation—indigenous teff (Eragrostis tef), expanding dry-season irrigated wheat in Oromia and Amhara, highland barley, maize—alongside export sesame (Humera/Wollega), niger seed, chickpeas, and haricot beans.',
    details: {
      sectorScope: 'World Bank live series tracks Agriculture, Forestry & Fishing % of GDP across annual reporting cycles.',
    },
    sourceName: 'World Bank & EIAR Agricultural Baseline',
    sourceUrl: 'https://data.worldbank.org/indicator/NV.AGR.TOTL.ZS?locations=ET',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'agriculture-livestock-horticulture-and-forestry',
    domain: 'agriculture',
    category: 'forestry_biodiversity',
    subcategory: 'Livestock, Floriculture & Forests',
    title: 'Livestock Economy, Rift Valley Floriculture & Forest Biosphere Conservation',
    region: 'Oromia, Somali, Afar, South West Ethiopia',
    summary:
      'Covers Ethiopia’s immense livestock population (cattle, sheep, goats, camels across highland dairy and lowland pastoral systems), high-altitude cut-flower horticulture air-freighted by Ethiopian Airlines, and UNESCO forest reserves (Kaffa, Bale Harenna, Yayu).',
    details: {
      sectorScope: 'Links livestock/leather and floriculture exports with cold-chain air freight and watershed protection.',
    },
    sourceName: 'World Bank & UNESCO MAB Reference',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
  {
    slug: 'agriculture-mining-minerals-and-geothermal',
    domain: 'agriculture',
    category: 'mining_minerals',
    subcategory: 'Extractive & Geothermal Resources',
    title: 'Minerals, Mining & Geothermal Resources (Gold, Potash, Tantalum, Rift Geothermal)',
    region: 'Oromia, Benishangul-Gumuz, Tigray, Afar, Gambela',
    summary:
      'Tracks Ethiopia’s mineral resources—primary & artisanal gold (Adola/Lega Dembi, Benishangul-Gumuz, Tigray, Gambela), Danakil potash deposits, Kenticha tantalum, industrial limestone/cement minerals, and Rift Valley geothermal energy corridors (Aluto-Langano, Corbetti, Tulu Moye).',
    details: {
      dataAvailabilityNote: 'Official NBE gold purchase volumes and Ministry of Mines export bulletins depend on periodic releases.',
    },
    sourceName: 'NBE & Ethiopian Geological Reference',
    sourceUrl: 'https://nbe.gov.et/',
    verificationStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-11-20',
  },
];

let phase3bSeededOnce = false;

export async function ensurePhase3BDomainData(): Promise<void> {
  if (phase3bSeededOnce) return;

  // 1. Seed / upsert 14 Ethiopia Regions & Chartered Cities
  for (const reg of ETHIOPIA_REGIONS_DATA) {
    await db
      .insert(ethiopiaRegions)
      .values(reg)
      .onConflictDoNothing({ target: ethiopiaRegions.slug });
  }

  // 2. Link domain_profiles to canonical entities where available
  const entityRows = await db.select({ id: entities.id, canonicalId: entities.canonicalId }).from(entities).where(eq(entities.verificationStatus, 'VERIFIED'));
  const entityMap = new Map(entityRows.map((e) => [e.canonicalId, e.id]));

  const slugToCanonicalEntity: Record<string, string> = {
    'discovery-community-oromo-cultural-traditions': 'eth:location:oromia',
    'discovery-community-amhara-highland-heritage': 'eth:location:amhara',
    'discovery-community-tigray-northern-heritage': 'eth:location:tigray',
    'tourism-oromia-bale-mountains': 'eth:tourism:bale-mountains',
    'tourism-amhara-lalibela': 'eth:tourism:lalibela',
    'tourism-amhara-simien-mountains': 'eth:tourism:simien-mountains',
    'tourism-south-yirgacheffe-gedeo': 'eth:location:yirgacheffe',
    'tourism-harari-harar-jugol': 'eth:tourism:harar-jugol',
    'tourism-oromia-jimma-aba-jifar': 'eth:location:jimma',
    'tourism-sidama-lake-hawassa': 'eth:location:hawassa',
    'tourism-addis-ababa-cultural-circuit': 'eth:location:addis-ababa',
    'tourism-dire-dawa-heritage-rail': 'eth:location:dire-dawa',
    'economy-fx-monetary-policy-and-imf-ecf': 'eth:policy:nbe-fx-reform-2024',
    'business-ecx-commodity-trading-and-direct-export': 'eth:org:ethiopia-commodity-exchange',
    'business-multimodal-logistics-modjo-djibouti': 'eth:project:modjo-dry-port',
    'business-major-enterprises-aviation-telecom-banking': 'eth:company:ethiopian-airlines',
    'investment-proclamation-1180-eic-framework': 'eth:policy:investment-proclamation-1180',
    'investment-industrial-parks-and-sez': 'eth:project:hawassa-industrial-park',
    'education-public-research-universities-directory': 'eth:research:addis-ababa-university',
    'education-agricultural-and-scientific-research': 'eth:research:eiar',
    'infrastructure-hydropower-and-east-african-grid': 'eth:project:gerd',
    'infrastructure-rail-expressways-dry-ports': 'eth:project:addis-djibouti-railway',
    'government-federal-institutions-and-mandates': 'eth:org:national-bank-of-ethiopia',
    'agriculture-arabica-coffee-national-value-chain': 'eth:commodity:arabica-coffee',
  };

  const tourismSettlementTypes: Record<string, 'urban' | 'rural' | 'mixed'> = {
    'tourism-oromia-bale-mountains': 'rural',
    'tourism-oromia-sof-omar-caves': 'rural',
    'tourism-oromia-bishoftu-crater-lakes': 'mixed',
    'tourism-oromia-lake-langano': 'rural',
    'tourism-oromia-jimma-aba-jifar': 'urban',
    'tourism-oromia-wenchi-crater-lake': 'rural',
    'tourism-amhara-lalibela': 'urban',
    'tourism-amhara-gondar-fasil-ghebbi': 'urban',
    'tourism-amhara-simien-mountains': 'rural',
    'tourism-amhara-lake-tana-tis-abay': 'mixed',
    'tourism-tigray-axum-obelisk': 'urban',
    'tourism-tigray-gheralta-al-nejashi': 'rural',
    'tourism-sidama-lake-hawassa': 'urban',
    'tourism-south-yirgacheffe-gedeo': 'rural',
    'tourism-south-konso-cultural-landscape': 'rural',
    'tourism-south-nechisar-and-lower-omo': 'mixed',
    'tourism-addis-ababa-cultural-circuit': 'urban',
    'tourism-harari-harar-jugol': 'urban',
    'tourism-afar-danakil-erta-ale-awash': 'rural',
    'tourism-dire-dawa-heritage-rail': 'urban',
    'tourism-gambela-wetland-wildlife': 'rural',
    'tourism-central-tiya-stelae': 'rural',
    'tourism-oromia-melka-kunture-balchit': 'rural',
    'tourism-oromia-debre-libanos-monastery': 'rural',
    'tourism-oromia-dirre-sheikh-hussein': 'rural',
    'tourism-southwest-kafa-biosphere-reserve': 'mixed',
    'tourism-amhara-blue-nile-gorge': 'rural',
  };

  for (const prof of DOMAIN_PROFILES_DATA) {
    const settlementType = prof.domain === 'tourism' ? tourismSettlementTypes[prof.slug] : undefined;
    const seededDetails = settlementType
      ? { ...prof.details, settlementType }
      : prof.details;
    const linkedCanonical = slugToCanonicalEntity[prof.slug];
    const linkedEntityId = linkedCanonical ? (entityMap.get(linkedCanonical) ?? null) : null;
    const profileValues = {
      slug: prof.slug,
      domain: prof.domain,
      category: prof.category,
      subcategory: prof.subcategory,
      title: prof.title,
      alternativeNames: prof.alternativeNames || [],
      region: prof.region,
      zoneOrCity: prof.zoneOrCity || null,
      latitude: prof.latitude ?? null,
      longitude: prof.longitude ?? null,
      summary: prof.summary,
      details: seededDetails,
      sourceName: prof.sourceName,
      sourceUrl: prof.sourceUrl,
      verificationStatus: prof.verificationStatus,
      dataOrigin: 'seed_reference',
      linkedEntityId,
      lastVerifiedAt: prof.lastVerifiedAt,
    };
    const profileInsert = db.insert(domainProfiles).values(profileValues);

    if (prof.domain === 'tourism') {
      // Merge only seed-managed fields into existing JSON. Preserve all
      // locality/service enrichments and any other curator-added detail.
      const tourismPatch = {
        ...(prof.details.photos?.length ? { photos: prof.details.photos } : {}),
        ...(settlementType ? { settlementType } : {}),
      };
      await profileInsert.onConflictDoUpdate({
        target: domainProfiles.slug,
        set: {
          details: sql`COALESCE(${domainProfiles.details}, '{}'::jsonb) || ${JSON.stringify(tourismPatch)}::jsonb`,
        },
      });
    } else {
      await profileInsert.onConflictDoNothing({ target: domainProfiles.slug });
    }
  }

  phase3bSeededOnce = true;
}

export async function getRegionsDirectory() {
  const regions = await db.select().from(ethiopiaRegions).where(eq(ethiopiaRegions.verificationStatus, 'VERIFIED')).orderBy(ethiopiaRegions.name);
  return { regions };
}

export async function getRegionDetailBySlug(slug: string) {
  const [region] = await db
    .select()
    .from(ethiopiaRegions)
    .where(and(eq(ethiopiaRegions.slug, slug), eq(ethiopiaRegions.verificationStatus, 'VERIFIED')))
    .limit(1);
  if (!region) return null;

  const shortName = region.name
    .replace(' Regional State', '')
    .replace(' City Administration', '')
    .replace(' Peoples’ Region', '');
  const pattern = `%${shortName}%`;

  const [profiles, records, projects, relatedEntities] = await Promise.all([
    db.select().from(domainProfiles).where(and(eq(domainProfiles.verificationStatus, 'VERIFIED'), ne(domainProfiles.dataOrigin, 'seed_reference'), ilike(domainProfiles.region, pattern))),
    db
      .select({
        id: knowledgeRecords.id,
        slug: knowledgeRecords.slug,
        title: knowledgeRecords.title,
        summary: knowledgeRecords.summary,
        domain: knowledgeRecords.domain,
        verificationStatus: knowledgeRecords.verificationStatus,
        dataOrigin: knowledgeRecords.dataOrigin,
        sourceName: knowledgeRecords.sourceName,
        sourceUrl: knowledgeRecords.sourceUrl,
        publishedAt: knowledgeRecords.publishedAt,
      })
      .from(knowledgeRecords)
      .where(and(eq(knowledgeRecords.reviewStatus, 'published'), ne(knowledgeRecords.dataOrigin, 'seed_reference'), ilike(knowledgeRecords.region, pattern)))
      .orderBy(desc(knowledgeRecords.publishedAt))
      .limit(20),
    db.select().from(nationalProjects).where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference'), ilike(nationalProjects.region, pattern))),
    db.select().from(entities).where(and(eq(entities.verificationStatus, 'VERIFIED'), ilike(entities.region, pattern))),
  ]);

  return {
    region,
    profiles,
    records,
    projects,
    entities: relatedEntities,
  };
}

export async function getDomainIntelligenceBundle(domainId: string) {
  const def = DOMAIN_DEFINITIONS.find((d) => d.id === domainId) || DOMAIN_DEFINITIONS[0];
  const domain = def.id;

  // Map related knowledge_records domain tags for the 3 newly dedicated domains
  const recordDomainsToMatch =
    domain === 'infrastructure'
      ? ['infrastructure', 'economy', 'investment', 'news']
      : domain === 'government'
        ? ['government', 'economy', 'investment', 'news']
        : domain === 'agriculture'
          ? ['agriculture', 'business', 'economy']
          : [domain];

  const [profiles, allRecords, allEntities, allIndicators, allProjects, allLocations, allSources, listings, regions] =
    await Promise.all([
      db.select().from(domainProfiles).where(and(eq(domainProfiles.domain, domain), eq(domainProfiles.verificationStatus, 'VERIFIED'), ne(domainProfiles.dataOrigin, 'seed_reference'))).orderBy(domainProfiles.id),
      db
        .select({
          id: knowledgeRecords.id,
          slug: knowledgeRecords.slug,
          title: knowledgeRecords.title,
          summary: knowledgeRecords.summary,
          content: knowledgeRecords.content,
          domain: knowledgeRecords.domain,
          recordType: knowledgeRecords.recordType,
          verificationStatus: knowledgeRecords.verificationStatus,
          dataOrigin: knowledgeRecords.dataOrigin,
          isSeedData: knowledgeRecords.isSeedData,
          language: knowledgeRecords.language,
          region: knowledgeRecords.region,
          sourceName: knowledgeRecords.sourceName,
          sourceUrl: knowledgeRecords.sourceUrl,
          publishedAt: knowledgeRecords.publishedAt,
          reportingPeriod: knowledgeRecords.reportingPeriod,
          entities: knowledgeRecords.entities,
        })
        .from(knowledgeRecords)
        .where(eq(knowledgeRecords.reviewStatus, 'published'))
        .orderBy(desc(knowledgeRecords.publishedAt), desc(knowledgeRecords.id))
        .limit(120),
      db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED')).orderBy(entities.name),
      db.select().from(economicIndicators).where(and(eq(economicIndicators.verificationStatus, 'VERIFIED'), ne(economicIndicators.dataOrigin, 'seed_reference'))),
      db.select().from(nationalProjects).where(and(eq(nationalProjects.verificationStatus, 'VERIFIED'), ne(nationalProjects.dataOrigin, 'seed_reference'))).orderBy(desc(nationalProjects.lastVerifiedAt)),
      db.select().from(mapLocations).where(eq(mapLocations.verificationStatus, 'VERIFIED')),
      db.select().from(sources).orderBy(desc(sources.reliabilityScore)),
      db.select().from(commercialListings).where(and(eq(commercialListings.status, 'active'), eq(commercialListings.verificationStatus, 'VERIFIED'))),
      domain === 'discovery' || domain === 'tourism'
        ? db.select().from(ethiopiaRegions).orderBy(ethiopiaRegions.name)
        : Promise.resolve([]),
    ]);

  // Filter records relevant to this domain (including keyword matching for infrastructure/government/agriculture)
  const domainKeywordRegex: Record<string, RegExp> = {
    infrastructure: /gerd|dam|railway|airport|expressway|dry port|telecom|power|grid|energy|water|road/i,
    government: /ministry|nbe|national bank|eic|proclamation|directive|policy|parliament|government|reform|imf/i,
    agriculture: /coffee|arabica|wheat|teff|sesame|oilseed|flower|floriculture|agriculture|livestock|forest|mining|mineral/i,
  };

  const matchedRecords = allRecords.filter((r) => {
    if (r.domain === domain) return true;
    if (domainKeywordRegex[domain]) {
      return (
        recordDomainsToMatch.includes(r.domain) &&
        domainKeywordRegex[domain].test(`${r.title} ${r.summary}`)
      );
    }
    return false;
  });

  const matchedEntities = allEntities.filter(
    (e) => e.primaryDomain === domain || (Array.isArray(e.domains) && e.domains.includes(domain))
  );

  // Relevant economic indicators per domain
  const indicatorCategoryFilter: Record<string, string[]> = {
    economy: ['macro', 'monetary', 'trade', 'investment', 'agriculture', 'industry', 'services'],
    business: ['trade', 'macro', 'industry', 'services'],
    investment: ['investment', 'macro', 'industry'],
    agriculture: ['agriculture', 'trade', 'macro'],
    discovery: ['macro'],
    infrastructure: ['macro', 'investment', 'industry'],
    government: ['macro', 'monetary', 'investment'],
  };
  const relevantIndCats = indicatorCategoryFilter[domain] || ['macro'];
  const matchedIndicators = allIndicators.filter((i) => relevantIndCats.includes(i.category));

  // Relevant map markers for domain
  const mapMarkers = [
    ...profiles
      .filter((p) => typeof p.latitude === 'number' && typeof p.longitude === 'number')
      .map((p) => ({
        id: `prof-${p.id}`,
        name: p.title,
        category: domain === 'tourism' ? 'tourism' : 'region_capital',
        sector: p.subcategory,
        status: p.verificationStatus,
        region: p.region,
        latitude: p.latitude!,
        longitude: p.longitude!,
        summary: p.summary,
        sourceName: p.sourceName,
        sourceUrl: p.sourceUrl,
        verificationStatus: p.verificationStatus,
      })),
    ...allProjects
      .filter(
        (p) =>
          domain === 'infrastructure' ||
          domain === 'economy' ||
          domain === 'investment' ||
          (domain === 'business' && (p.sector === 'railway' || p.sector === 'industrial_park' || p.sector === 'road'))
      )
      .map((p) => ({
        id: `project-${p.id}`,
        name: p.name,
        category: 'project',
        sector: p.sector,
        status: p.status,
        region: p.region,
        latitude: p.latitude,
        longitude: p.longitude,
        summary: p.description,
        sourceName: p.supportingSources?.[0]?.name || p.responsibleOrg,
        sourceUrl: p.supportingSources?.[0]?.url || 'https://www.ena.et/web/eng',
        verificationStatus: p.verificationStatus,
      })),
    ...allLocations
      .filter((l) => {
        if (domain === 'tourism') return l.category === 'tourism';
        if (domain === 'discovery') return l.category === 'region_capital' || l.category === 'tourism';
        if (domain === 'agriculture') return l.category === 'agriculture';
        if (domain === 'business' || domain === 'investment')
          return l.category === 'industrial_park' || l.category === 'business_hub';
        return false;
      })
      .map((l) => ({
        id: `loc-${l.id}`,
        name: l.name,
        category: l.category,
        sector: l.category,
        status: 'Verified Location',
        region: l.region,
        latitude: l.latitude,
        longitude: l.longitude,
        summary: l.summary,
        sourceName: l.sourceName,
        sourceUrl: l.sourceUrl,
        verificationStatus: 'PUBLISHED',
      })),
  ];

  // Relevant commercial directory entries (strictly isolated & displayed only on business/investment/tourism)
  const relevantCommercial =
    domain === 'business' || domain === 'investment' || domain === 'tourism'
      ? listings
      : [];

  return {
    definition: def,
    profiles,
    records: matchedRecords,
    entities: matchedEntities,
    indicators: matchedIndicators,
    projects:
      domain === 'infrastructure' || domain === 'economy' || domain === 'investment' || domain === 'business'
        ? allProjects
        : [],
    mapMarkers,
    regions,
    commercialListings: relevantCommercial,
    sourcesCount: allSources.filter((s) => s.isActive).length,
    liveRecordsCount: matchedRecords.filter((r) => r.dataOrigin === 'live_collected').length,
  };
}
