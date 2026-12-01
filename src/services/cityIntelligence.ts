import { and, desc, eq, ilike, ne } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  businessDirectory,
  cityProfiles,
  cityTransformationMilestones,
  entities,
  entityAliases,
  entityLocations,
  knowledgeRecords,
  nationalAssets,
  nationalProjects,
} from '../db/schema.ts';
import { resolveOrCreateEntity } from './knowledgeGraph.ts';

interface CitySeedInput {
  canonicalId: string;
  name: string;
  regionName: string;
  cityTier: 'federal_capital' | 'chartered_city' | 'regional_capital' | 'regional_hub';
  elevationMeters: number;
  populationCensus2007: number | null;
  populationReferenceNote: string;
  economicBase: string;
  infrastructureProfile: string;
  educationHealthProfile: string;
  tourismProfile: string;
  dataCoverageStatus: 'well_covered' | 'partial' | 'limited';
  missingDataNote: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
  latitude: number;
  longitude: number;
  aliases: Array<{ alias: string; language?: string; aliasType?: string }>;
  milestones: Array<{
    sector: string;
    title: string;
    historicalBaseline: string;
    baselineDate: string;
    currentState: string;
    currentDate: string;
    changeStatus: 'completed' | 'under_implementation' | 'planned' | 'disputed';
    comparisonNote: string;
    sourceName: string;
    sourceUrl: string;
    verificationStatus: 'VERIFIED' | 'CORROBORATED' | 'PUBLISHED' | 'DISPUTED';
  }>;
}

const CITY_SEEDS: CitySeedInput[] = [
  {
    canonicalId: 'eth:location:addis-ababa',
    name: 'Addis Ababa',
    regionName: 'Addis Ababa',
    cityTier: 'federal_capital',
    elevationMeters: 2355,
    populationCensus2007: 2739551,
    populationReferenceNote:
      '2,739,551 recorded in the 2007 Ethiopian Population and Housing Census (ESS). Post-2007 UN/ESS demographic projections exceed 5M, but no full national census has been completed since 2007.',
    economicBase:
      'Services, finance (National Bank of Ethiopia, commercial banks), Ethiopian Airlines international aviation hub, diplomatic seat of AU & UNECA, and Bole Lemi export manufacturing.',
    infrastructureProfile:
      'Addis Ababa Light Rail Transit, Bole International Airport expansion, Ring Road, Addis–Adama Expressway gateway, and municipal corridor redevelopment.',
    educationHealthProfile:
      'Flagship Addis Ababa University (autonomous status), Black Lion (Tikur Anbessa) Specialized Hospital, St. Paul’s Hospital Millennium Medical College, and Ethiopian Public Health Institute (EPHI).',
    tourismProfile:
      'National Museum (Lucy/Dinkinesh), Entoto Park, Unity Park, Friendship Park, Holy Trinity Cathedral, and Adwa Victory Memorial Museum.',
    dataCoverageStatus: 'well_covered',
    missingDataNote:
      'Live municipal water/power reliability metrics, current city-level GDP, and post-2007 official census population counts are not published in open APIs.',
    sourceName: 'Ethiopian Statistical Service & World Bank',
    sourceUrl: 'https://ess.gov.et/',
    lastVerifiedAt: '2025-03-01',
    latitude: 9.0054,
    longitude: 38.7636,
    aliases: [
      { alias: 'Finfinne', language: 'om', aliasType: 'local_name' },
      { alias: 'Addis Abeba', language: 'en', aliasType: 'transliteration' },
      { alias: 'አዲስ አበባ', language: 'am', aliasType: 'local_name' },
    ],
    milestones: [
      {
        sector: 'urban_corridor_and_mobility',
        title: 'Central Urban Corridor & Pedestrian Infrastructure Redevelopment',
        historicalBaseline:
          'Narrow multi-use arterial streets around Piassa, Arada, Bole, and Kazanchis with limited separated bicycle lanes or continuous pedestrian walkways.',
        baselineDate: '2022-01-01',
        currentState:
          'Phase 1 & 2 Corridor Development reconstructed widened pedestrian walkways, cycling lanes, street lighting, and public plazas across core Addis Ababa arteries, alongside documented demolition and relocation debates.',
        currentDate: '2025-02-01',
        changeStatus: 'under_implementation',
        comparisonNote:
          'Physical streetscape widening is widely reported by ENA and international media; independent assessments also note displacement/compensation concerns among former residents and small businesses.',
        sourceName: 'Ethiopian News Agency & BBC Africa',
        sourceUrl: 'https://www.ena.et/web/eng',
        verificationStatus: 'CORROBORATED',
      },
      {
        sector: 'aviation_and_parks',
        title: 'Entoto, Unity & Friendship Civic Parks + Bole Terminal Expansion',
        historicalBaseline:
          'Restricted palace grounds and forested Entoto hillside without unified public park infrastructure; older Bole International Airport terminal capacity.',
        baselineDate: '2018-01-01',
        currentState:
          'Unity Park (2019), Entoto Park (2020), Friendship Park, Adwa Victory Memorial (2024), and expanded Bole International Airport passenger/cargo terminals operate publicly.',
        currentDate: '2024-11-01',
        changeStatus: 'completed',
        comparisonNote:
          'Major civic and aviation visitor assets added since 2019; ongoing airline hub growth now drives Bishoftu greenfield airport planning.',
        sourceName: 'Ethiopian Airlines & ENA',
        sourceUrl: 'https://www.ethiopianairlines.com/',
        verificationStatus: 'CORROBORATED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:hawassa',
    name: 'Hawassa',
    regionName: 'Sidama',
    cityTier: 'regional_capital',
    elevationMeters: 1708,
    populationCensus2007: 157139,
    populationReferenceNote:
      '157,139 urban population in the 2007 Census (ESS). Subsequent rapid urbanization and regional capital status since 2020 are not backed by an updated national census.',
    economicBase:
      'Sidama washed Arabica coffee commerce, Hawassa Industrial Park (textile/garment SEZ), Lake Hawassa hospitality, and regional agro-processing.',
    infrastructureProfile:
      'Connected northward toward Modjo–Hawassa Expressway corridor, domestic airport, zero-liquid-discharge industrial park water treatment, and lakeside promenade.',
    educationHealthProfile:
      'Hawassa University (main, agriculture, and referral hospital campuses) and Sidama regional referral clinics.',
    tourismProfile:
      'Lake Hawassa shore, Amora Gedel fish market & wildlife, Tabor Hill, and gateway to Yirgacheffe and Bale Mountains.',
    dataCoverageStatus: 'well_covered',
    missingDataNote:
      'Current municipal factory occupancy rates after 2022 AGOA suspension and current post-census population figures require direct IPDC/ESS confirmation.',
    sourceName: 'IPDC, EIC & ESS',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2025-02-20',
    latitude: 7.0621,
    longitude: 38.4763,
    aliases: [
      { alias: 'Awassa', language: 'en', aliasType: 'transliteration' },
      { alias: 'ሀዋሳ', language: 'am', aliasType: 'local_name' },
    ],
    milestones: [
      {
        sector: 'industrialization',
        title: 'Hawassa Industrial Park & Special Economic Zone Transition',
        historicalBaseline:
          'Predominantly agricultural trade, university, and domestic tourism lakeside city with limited large-scale export manufacturing.',
        baselineDate: '2015-07-01',
        currentState:
          'Flagship 52-shed eco-industrial park inaugurated in 2016 and transitioned under Ethiopia’s 2024 Special Economic Zone framework, though apparel export volumes fluctuated after US AGOA suspension.',
        currentDate: '2024-11-01',
        changeStatus: 'completed',
        comparisonNote:
          'Industrial infrastructure transformed formal manufacturing employment; tenant mix continues adapting toward non-US and regional markets.',
        sourceName: 'Ethiopian Investment Commission',
        sourceUrl: 'https://www.investethiopia.gov.et/',
        verificationStatus: 'CORROBORATED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:dire-dawa',
    name: 'Dire Dawa',
    regionName: 'Dire Dawa',
    cityTier: 'chartered_city',
    elevationMeters: 1276,
    populationCensus2007: 233224,
    populationReferenceNote:
      '233,224 urban residents in the 2007 Census (ESS). Current population estimates remain unverified pending a new national census.',
    economicBase:
      'Eastern rail-logistics gateway toward Djibouti, Dire Dawa Free Trade Zone (FTZ), cement/beverage manufacturing, and regional khat/livestock trade.',
    infrastructureProfile:
      'Addis Ababa–Djibouti Standard Gauge Railway station, Dire Dawa Dry Port, Dire Dawa International Airport, and industrial park.',
    educationHealthProfile:
      'Dire Dawa University and Dil Chora Referral Hospital serving eastern Ethiopia.',
    tourismProfile:
      'Historic 1902 Ethio-Djibouti Railway quarter (Kezira), Legoda prehistoric rock art nearby, and proximity to Harar Jugol.',
    dataCoverageStatus: 'partial',
    missingDataNote:
      'Monthly cargo throughput statistics for Dire Dawa Free Trade Zone and municipal fiscal revenue series are not exposed in open datasets.',
    sourceName: 'EIC & Ethio-Djibouti Railway',
    sourceUrl: 'https://www.investethiopia.gov.et/',
    lastVerifiedAt: '2025-02-15',
    latitude: 9.5931,
    longitude: 41.8661,
    aliases: [
      { alias: 'Dirre Dhawaa', language: 'om', aliasType: 'local_name' },
      { alias: 'ድሬዳዋ', language: 'am', aliasType: 'local_name' },
    ],
    milestones: [
      {
        sector: 'trade_logistics',
        title: 'Electrified Standard Gauge Railway & Ethiopia’s First Free Trade Zone',
        historicalBaseline:
          'Meter-gauge railway service suspended on most segments and road-only trucking bottlenecking eastern import/export clearance.',
        baselineDate: '2014-01-01',
        currentState:
          'Electrified Standard Gauge Railway freight/passenger operations (2018) and the inaugurated Dire Dawa Free Trade Zone (2022) anchor multimodal logistics.',
        currentDate: '2024-08-01',
        changeStatus: 'completed',
        comparisonNote:
          'Rail and FTZ infrastructure are operational; full customs utilization and last-mile container capacity continue scaling.',
        sourceName: 'Ethiopian News Agency & EIC',
        sourceUrl: 'https://www.ena.et/web/eng',
        verificationStatus: 'CORROBORATED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:adama',
    name: 'Adama',
    regionName: 'Oromia',
    cityTier: 'regional_hub',
    elevationMeters: 1712,
    populationCensus2007: 220212,
    populationReferenceNote:
      '220,212 residents in the 2007 Census (ESS). Expressway-driven urban growth since 2014 makes post-2007 municipal projections notably larger.',
    economicBase:
      'Commercial crossroads on the Addis–Djibouti corridor, Adama Industrial Park, hospitality/conferencing, and Rift Valley agro-trade.',
    infrastructureProfile:
      'Terminus of the Addis Ababa–Adama 6-lane toll expressway, Adama Wind Farm power generation, rail access, and industrial park.',
    educationHealthProfile:
      'Adama Science and Technology University (ASTU — national STEM center of excellence) and Adama Hospital Medical College.',
    tourismProfile:
      'Sodere hot springs corridor, Awash National Park western gateway, and weekend conference hospitality.',
    dataCoverageStatus: 'partial',
    missingDataNote:
      'Verified post-2014 expressway commute volumes and municipal land-use expansion maps are not openly published.',
    sourceName: 'ESS & ERA',
    sourceUrl: 'https://ess.gov.et/',
    lastVerifiedAt: '2025-02-18',
    latitude: 8.54,
    longitude: 39.27,
    aliases: [
      { alias: 'Nazreth', language: 'en', aliasType: 'colloquial' },
      { alias: 'Adaamaa', language: 'om', aliasType: 'local_name' },
      { alias: 'አዳማ', language: 'am', aliasType: 'local_name' },
    ],
    milestones: [
      {
        sector: 'transport_and_industry',
        title: 'Addis–Adama Expressway & Adama Industrial Park Integration',
        historicalBaseline:
          'Single-carriageway trunk road congestion between Addis Ababa and Modjo/Adama prior to 2014.',
        baselineDate: '2013-01-01',
        currentState:
          '84.7 km 6-lane Addis–Adama toll expressway (opened 2014), Adama I & II wind farms, and Adama Industrial Park link the city to Addis Ababa within ~1 hour.',
        currentDate: '2024-10-01',
        changeStatus: 'completed',
        comparisonNote:
          'Expressway and wind power infrastructure are verified operational.',
        sourceName: 'Ethiopian Roads Administration & EIC',
        sourceUrl: 'https://www.investethiopia.gov.et/',
        verificationStatus: 'CORROBORATED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:bahir-dar',
    name: 'Bahir Dar',
    regionName: 'Amhara',
    cityTier: 'regional_capital',
    elevationMeters: 1800,
    populationCensus2007: 155428,
    populationReferenceNote:
      '155,428 urban residents in the 2007 Census (ESS). Recent population figures are unavailable without an updated census.',
    economicBase:
      'Regional administration, Lake Tana fisheries and tourism, Tana Beles power/irrigation corridor, and northern agricultural trade.',
    infrastructureProfile:
      'Bahir Dar Ginbot 20 Airport, New Abay (Blue Nile) Bridge opened in 2024, and Bahir Dar Industrial Park.',
    educationHealthProfile:
      'Bahir Dar University (engineering, maritime, textile institutes) and Felege Hiwot Comprehensive Specialized Hospital.',
    tourismProfile:
      'Lake Tana UNESCO Biosphere Reserve island monasteries, Blue Nile Falls (Tis Abay), and palm-lined lakeside avenues.',
    dataCoverageStatus: 'partial',
    missingDataNote:
      'Current regional travel reliability and hotel occupancy after 2023–2024 northern security disruptions lack consistent public series.',
    sourceName: 'UNESCO & ENA',
    sourceUrl: 'https://whc.unesco.org/en/statesparties/et',
    lastVerifiedAt: '2025-02-10',
    latitude: 11.5742,
    longitude: 37.3614,
    aliases: [{ alias: 'ባሕር ዳር', language: 'am', aliasType: 'local_name' }],
    milestones: [
      {
        sector: 'urban_bridges_and_transport',
        title: 'New Abay (Blue Nile) Cable-Stayed Bridge Opening',
        historicalBaseline:
          'Aging narrow 1961 Abay bridge bottlenecking heavy freight and urban traffic across the Blue Nile outlet.',
        baselineDate: '2019-01-01',
        currentState:
          '380-meter multi-lane cable-stayed New Abay Bridge inaugurated in June 2024 with pedestrian walkways.',
        currentDate: '2024-06-22',
        changeStatus: 'completed',
        comparisonNote:
          'Inaugurated in June 2024; broad regional economic spillover remains subject to northern corridor stability.',
        sourceName: 'Ethiopian News Agency',
        sourceUrl: 'https://www.ena.et/web/eng',
        verificationStatus: 'CORROBORATED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:jimma',
    name: 'Jimma',
    regionName: 'Oromia',
    cityTier: 'regional_hub',
    elevationMeters: 1780,
    populationCensus2007: 120960,
    populationReferenceNote:
      '120,960 residents in the 2007 Census (ESS). Current urban population is unverified pending a new census.',
    economicBase:
      'Southwestern Ethiopia’s Arabica coffee commerce center, agro-forestry, honey, timber/bamboo, and Jimma Industrial Park.',
    infrastructureProfile:
      'Aba Jifar Airport, Addis–Jimma highway, Jimma Industrial Park, and regional university medical hub.',
    educationHealthProfile:
      'Jimma University (flagship community-based medical & agricultural sciences university) and EIAR Jimma Agricultural Research Center.',
    tourismProfile:
      'Aba Jifar Palace historic heritage site, Kaffa biosphere gateway, and lush coffee forest landscapes.',
    dataCoverageStatus: 'partial',
    missingDataNote:
      'Annual coffee tonnage routed specifically through Jimma versus Addis Ababa and municipal corridor budgets need updated regional filings.',
    sourceName: 'EIAR & ESS',
    sourceUrl: 'https://ess.gov.et/',
    lastVerifiedAt: '2025-02-12',
    latitude: 7.6734,
    longitude: 36.8344,
    aliases: [
      { alias: 'Jima', language: 'om', aliasType: 'transliteration' },
      { alias: 'ጅማ', language: 'am', aliasType: 'local_name' },
    ],
    milestones: [
      {
        sector: 'urban_and_agro_corridor',
        title: 'Jimma Urban Corridor & Coffee Research Modernization',
        historicalBaseline:
          'Limited municipal streetscape facilities and reliance on legacy road links.',
        baselineDate: '2021-01-01',
        currentState:
          'Jimma University and Jimma Coffee Research Center lead climate-resilient Arabica trials while municipal corridor upgrades expanded central walkways in 2024–2025.',
        currentDate: '2025-01-15',
        changeStatus: 'under_implementation',
        comparisonNote:
          'Research center output is well documented; full economic impact of urban corridor works awaits post-completion audits.',
        sourceName: 'Ethiopian News Agency',
        sourceUrl: 'https://www.ena.et/web/eng',
        verificationStatus: 'PUBLISHED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:mekelle',
    name: 'Mekelle',
    regionName: 'Tigray',
    cityTier: 'regional_capital',
    elevationMeters: 2084,
    populationCensus2007: 215914,
    populationReferenceNote:
      '215,914 urban residents in the 2007 Census (ESS). Post-conflict demographic shifts are not captured in an updated census.',
    economicBase:
      'Regional administration, Messebo cement & northern manufacturing, Mekelle Industrial Park, and gateway to Danakil & Gheralta tourism.',
    infrastructureProfile:
      'Alula Aba Nega International Airport, Mekelle Industrial Park, and northern highway links.',
    educationHealthProfile:
      'Mekelle University and Ayder Comprehensive Specialized Hospital (undergoing post-conflict service recovery).',
    tourismProfile:
      'Atse Yohannes IV Palace, Martyrs Memorial, and gateway to Gheralta rock-hewn churches and Axum.',
    dataCoverageStatus: 'limited',
    missingDataNote:
      'Post-2022 industrial park resumption rates, municipal service restoration data, and current enterprise counts are sparse in open feeds.',
    sourceName: 'ESS & UN OCHA',
    sourceUrl: 'https://ess.gov.et/',
    lastVerifiedAt: '2025-01-20',
    latitude: 13.4967,
    longitude: 39.4753,
    aliases: [
      { alias: 'Mekele', language: 'en', aliasType: 'transliteration' },
      { alias: 'መቐለ', language: 'am', aliasType: 'local_name' },
    ],
    milestones: [
      {
        sector: 'post_conflict_recovery',
        title: 'Air Link & Institutional Banking/Telecom Resumption Following 2022 Pretoria Agreement',
        historicalBaseline:
          'Commercial flights, banking, telecom, and grid links disrupted during the 2020–2022 northern conflict.',
        baselineDate: '2022-11-02',
        currentState:
          'Ethiopian Airlines commercial flights, Ethio Telecom services, banking branches, and Ayder Hospital operations progressively resumed, though full industrial and infrastructure reconstruction remains ongoing.',
        currentDate: '2024-09-01',
        changeStatus: 'under_implementation',
        comparisonNote:
          'Service resumption verified across ENA, BBC, and UN updates; comprehensive municipal recovery statistics remain incomplete.',
        sourceName: 'BBC News & UN News',
        sourceUrl: 'https://news.un.org/en/',
        verificationStatus: 'CORROBORATED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:gondar',
    name: 'Gondar',
    regionName: 'Amhara',
    cityTier: 'regional_hub',
    elevationMeters: 2133,
    populationCensus2007: 207044,
    populationReferenceNote:
      '207,044 residents in the 2007 Census (ESS). Current municipal headcount has not been re-censused.',
    economicBase:
      'Cultural tourism (Fasil Ghebbi UNESCO), university medical education, brewery/beverages, and northwestern sesame & livestock trade.',
    infrastructureProfile:
      'Atse Tewodros Airport, northern highway corridor toward Humera/Metema and Simien Mountains.',
    educationHealthProfile:
      'University of Gondar (Ethiopia’s oldest medical and public health training college) and University of Gondar Comprehensive Hospital.',
    tourismProfile:
      'Fasil Ghebbi (Royal Enclosure) UNESCO World Heritage castles, Debre Berhan Selassie Church, Timkat celebrations, and gateway to Simien Mountains.',
    dataCoverageStatus: 'partial',
    missingDataNote:
      'Current visitor arrivals and regional road security conditions fluctuate and require real-time verification.',
    sourceName: 'UNESCO & ESS',
    sourceUrl: 'https://whc.unesco.org/en/list/19',
    lastVerifiedAt: '2025-01-15',
    latitude: 12.603,
    longitude: 37.4521,
    aliases: [{ alias: 'ጎንደር', language: 'am', aliasType: 'local_name' }],
    milestones: [
      {
        sector: 'heritage_conservation',
        title: 'Fasil Ghebbi UNESCO Heritage Site Restoration Initiative',
        historicalBaseline:
          'Weathering masonry and structural conservation challenges across 17th-century royal enclosure monuments.',
        baselineDate: '2022-01-01',
        currentState:
          'Conservation and visitor-ground renovation works initiated in 2024 alongside existing UNESCO protection framework.',
        currentDate: '2024-12-01',
        changeStatus: 'under_implementation',
        comparisonNote:
          'Reported in official heritage briefings; UNESCO state-of-conservation review records remain the international reference.',
        sourceName: 'UNESCO & ENA',
        sourceUrl: 'https://whc.unesco.org/en/list/19',
        verificationStatus: 'PUBLISHED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:harar',
    name: 'Harar',
    regionName: 'Harari',
    cityTier: 'regional_capital',
    elevationMeters: 1885,
    populationCensus2007: 99368,
    populationReferenceNote:
      '99,368 urban residents in the 2007 Census (ESS). Updated post-2007 official municipal census data is unavailable.',
    economicBase:
      'Harari cultural heritage tourism, Harar coffee & spice trade, beverage manufacturing, and eastern regional administration.',
    infrastructureProfile:
      'Connected 52 km east of Dire Dawa’s railway/airport logistics hub.',
    educationHealthProfile:
      'Haramaya University College of Health and Medical Sciences (Hiwot Fana Specialized University Hospital) located inside Harar.',
    tourismProfile:
      'Harar Jugol UNESCO World Heritage Walled Town (82 mosques, Arthur Rimbaud House, traditional Harari gey gar houses).',
    dataCoverageStatus: 'partial',
    missingDataNote:
      'Granular municipal SME counts and heritage visitor revenue datasets are not published.',
    sourceName: 'UNESCO World Heritage Centre',
    sourceUrl: 'https://whc.unesco.org/en/list/1189',
    lastVerifiedAt: '2025-01-10',
    latitude: 9.3139,
    longitude: 42.1181,
    aliases: [{ alias: 'ሐረር', language: 'am', aliasType: 'local_name' }],
    milestones: [],
  },
  {
    canonicalId: 'eth:location:bishoftu',
    name: 'Bishoftu',
    regionName: 'Oromia',
    cityTier: 'regional_hub',
    elevationMeters: 1920,
    populationCensus2007: 99928,
    populationReferenceNote:
      '99,928 residents in the 2007 Census (ESS). Rapid peri-urban growth along the Addis–Adama expressway is not captured in a newer census.',
    economicBase:
      'Horticulture/floriculture exports, lake-resort hospitality, agro-processing, aviation training, and planned mega-airport host corridor.',
    infrastructureProfile:
      'Direct access to Addis–Adama Expressway and Addis–Djibouti Railway; site of planned Abusera/Bishoftu International Greenfield Airport.',
    educationHealthProfile:
      'Addis Ababa University College of Veterinary Medicine and Agriculture (Bishoftu campus) and Ethiopian Air Force/aviation technical institutes.',
    tourismProfile:
      'Volcanic crater lakes (Hora Arsadi, Bishoftu, Babogaya, Kuriftu) and Irreecha cultural gathering site.',
    dataCoverageStatus: 'partial',
    missingDataNote:
      'Land resettlement timelines and final multilateral debt closing for the Bishoftu mega-airport remain under structuring.',
    sourceName: 'Ethiopian Airlines & BBC Africa',
    sourceUrl: 'https://www.bbc.com/news/world-africa',
    lastVerifiedAt: '2025-03-05',
    latitude: 8.7523,
    longitude: 38.9785,
    aliases: [
      { alias: 'Debre Zeyit', language: 'en', aliasType: 'colloquial' },
      { alias: 'ቢሾፍቱ', language: 'am', aliasType: 'local_name' },
    ],
    milestones: [
      {
        sector: 'aviation_infrastructure',
        title: 'Bishoftu International Greenfield Airport Design Launch',
        historicalBaseline:
          'Peri-urban agricultural and crater-lake tourism town relying on Addis Ababa Bole International Airport (45 km northwest).',
        baselineDate: '2024-01-01',
        currentState:
          'Ethiopian Airlines Group signed engineering & design contracts in August 2024 for a multi-runway greenfield mega-airport near Bishoftu; financing structuring ongoing.',
        currentDate: '2025-03-01',
        changeStatus: 'planned',
        comparisonNote:
          'Design phase initiated; full airport construction and financing completion have not occurred yet.',
        sourceName: 'BBC News Africa & Ethiopian Airlines',
        sourceUrl: 'https://www.bbc.com/news/world-africa',
        verificationStatus: 'CORROBORATED',
      },
    ],
  },
  {
    canonicalId: 'eth:location:nekemte',
    name: 'Nekemte',
    regionName: 'Oromia',
    cityTier: 'regional_hub',
    elevationMeters: 2088,
    populationCensus2007: 75219,
    populationReferenceNote:
      '75,219 urban residents in the 2007 Census (ESS). Post-2007 population figures are unverified.',
    economicBase:
      'Western Oromia commercial hub for Wollega coffee, sesame, honey, livestock, and regional gold/mineral corridors.',
    infrastructureProfile:
      'Western highway corridor linking Addis Ababa–Ambo–Nekemte–Gimbi; regional airport.',
    educationHealthProfile:
      'Wollega University and Nekemte Comprehensive Specialized Hospital.',
    tourismProfile:
      'Kumsa Moroda Palace Museum and western Oromia highland landscapes.',
    dataCoverageStatus: 'limited',
    missingDataNote:
      'Detailed industrial, road reliability, and municipal enterprise datasets for East Wollega / Nekemte are sparse in open repositories.',
    sourceName: 'Ethiopian Statistical Service',
    sourceUrl: 'https://ess.gov.et/',
    lastVerifiedAt: '2025-01-15',
    latitude: 9.0893,
    longitude: 36.5554,
    aliases: [{ alias: 'Naqamtee', language: 'om', aliasType: 'local_name' }],
    milestones: [],
  },
  {
    canonicalId: 'eth:location:arba-minch',
    name: 'Arba Minch',
    regionName: 'South Ethiopia',
    cityTier: 'regional_hub',
    elevationMeters: 1285,
    populationCensus2007: 74879,
    populationReferenceNote:
      '74,879 residents in the 2007 Census (ESS). Updated post-2007 official figures await a new census.',
    economicBase:
      'Rift Valley banana and tropical fruit agriculture, Lake Chamo/Abaya fisheries, eco-tourism, and southern textile/water engineering.',
    infrastructureProfile:
      'Arba Minch Airport and southern Rift Valley highway corridor.',
    educationHealthProfile:
      'Arba Minch University (Ethiopia’s historic flagship water technology and hydraulic engineering institute) and Arba Minch General Hospital.',
    tourismProfile:
      'Nech Sar National Park, Forty Springs (Arba Minch), Lake Chamo crocodile market, and Dorze highland weaving villages.',
    dataCoverageStatus: 'partial',
    missingDataNote:
      'Horticultural cold-chain export statistics and hotel capacity data are incomplete.',
    sourceName: 'ESS & Ministry of Tourism',
    sourceUrl: 'https://ess.gov.et/',
    lastVerifiedAt: '2025-01-20',
    latitude: 6.0333,
    longitude: 37.55,
    aliases: [{ alias: 'አርባ ምንጭ', language: 'am', aliasType: 'local_name' }],
    milestones: [],
  },
  {
    canonicalId: 'eth:location:jigjiga',
    name: 'Jigjiga',
    regionName: 'Somali',
    cityTier: 'regional_capital',
    elevationMeters: 1609,
    populationCensus2007: 125876,
    populationReferenceNote:
      '125,876 residents in the 2007 Census (ESS). Updated official municipal census figures are unavailable.',
    economicBase:
      'Capital of Somali Region; cross-border livestock trade corridor (Tog Wajaale / Berbera), agro-pastoral markets, and regional public services.',
    infrastructureProfile:
      'Garaad Wiil-Waal Airport, Jigjiga–Tog Wajaale highway corridor, and Ogaden basin logistical links.',
    educationHealthProfile:
      'Jigjiga University and Jigjiga University Sheik Hassen Yabare Referral Hospital.',
    tourismProfile:
      'Karamara ridge landscapes and Somali pastoral heritage.',
    dataCoverageStatus: 'limited',
    missingDataNote:
      'Formal cross-border livestock export volumes and municipal infrastructure indicators are sparse in open digital registries.',
    sourceName: 'Ethiopian Statistical Service',
    sourceUrl: 'https://ess.gov.et/',
    lastVerifiedAt: '2025-01-15',
    latitude: 9.35,
    longitude: 42.8,
    aliases: [
      { alias: 'Jijiga', language: 'en', aliasType: 'transliteration' },
      { alias: 'ጅግጅጋ', language: 'am', aliasType: 'local_name' },
    ],
    milestones: [],
  },
];

let citySeedDone = false;

export async function ensureCityIntelligenceSeed(): Promise<void> {
  if (citySeedDone) return;

  for (const city of CITY_SEEDS) {
    // Always resolve against canonical Knowledge Graph entity (never duplicate cities)
    const { entity } = await resolveOrCreateEntity({
      canonicalId: city.canonicalId,
      name: city.name,
      entityType: 'location',
      primaryDomain: 'discovery',
      domains: ['discovery', 'economy', 'business', 'tourism', 'living', 'infrastructure'],
      summary: `${city.name} (${city.regionName}) — ${city.economicBase.slice(0, 220)}`,
      description: `${city.economicBase} ${city.infrastructureProfile}`,
      region: city.regionName,
      verificationStatus: 'CORROBORATED',
      dataOrigin: 'editorial_curated',
      aliases: city.aliases,
    });

    // Ensure entityLocations coordinate record exists if missing
    const existingLoc = await db
      .select({ id: entityLocations.id })
      .from(entityLocations)
      .where(eq(entityLocations.entityId, entity.id))
      .limit(1);

    if (existingLoc.length === 0) {
      await db.insert(entityLocations).values({
        entityId: entity.id,
        region: city.regionName,
        cityTown: city.name,
        latitude: city.latitude,
        longitude: city.longitude,
        locationRole: city.cityTier,
      });
    }

    // Upsert cityProfile attached to canonical entity.id
    const existingProfile = await db
      .select({ id: cityProfiles.id })
      .from(cityProfiles)
      .where(and(eq(cityProfiles.entityId, entity.id), eq(cityProfiles.verificationStatus, 'VERIFIED')))
      .limit(1);

    if (existingProfile.length === 0) {
      await db.insert(cityProfiles).values({
        entityId: entity.id,
        regionName: city.regionName,
        cityTier: city.cityTier,
        elevationMeters: city.elevationMeters,
        populationCensus2007: city.populationCensus2007,
        populationReferenceNote: city.populationReferenceNote,
        economicBase: city.economicBase,
        infrastructureProfile: city.infrastructureProfile,
        educationHealthProfile: city.educationHealthProfile,
        tourismProfile: city.tourismProfile,
        dataCoverageStatus: city.dataCoverageStatus,
        missingDataNote: city.missingDataNote,
        sourceName: city.sourceName,
        sourceUrl: city.sourceUrl,
        lastVerifiedAt: city.lastVerifiedAt,
      });
    }

    // Seed dated transformation milestones idempotently by title + entityId
    const existingMilestones = await db
      .select({ title: cityTransformationMilestones.title })
      .from(cityTransformationMilestones)
      .where(and(eq(cityTransformationMilestones.entityId, entity.id), eq(cityTransformationMilestones.verificationStatus, 'VERIFIED')));
    const existingTitles = new Set(existingMilestones.map((m) => m.title));

    for (const m of city.milestones) {
      if (!existingTitles.has(m.title)) {
        await db.insert(cityTransformationMilestones).values({
          entityId: entity.id,
          sector: m.sector,
          title: m.title,
          historicalBaseline: m.historicalBaseline,
          baselineDate: m.baselineDate,
          currentState: m.currentState,
          currentDate: m.currentDate,
          changeStatus: m.changeStatus,
          comparisonNote: m.comparisonNote,
          sourceName: m.sourceName,
          sourceUrl: m.sourceUrl,
          verificationStatus: m.verificationStatus,
        });
      }
    }
  }

  citySeedDone = true;
}

export async function getCitiesDirectory() {

  const [profiles, allEntities, allLocations, allAliases, allMilestones] = await Promise.all([
    db.select().from(cityProfiles).where(eq(cityProfiles.verificationStatus, 'VERIFIED')),
    db.select().from(entities).where(eq(entities.verificationStatus, 'VERIFIED')),
    db.select().from(entityLocations),
    db.select().from(entityAliases),
    db.select().from(cityTransformationMilestones).where(eq(cityTransformationMilestones.verificationStatus, 'VERIFIED')).orderBy(desc(cityTransformationMilestones.currentDate)),
  ]);

  const entityMap = new Map(allEntities.map((e) => [e.id, e]));

  const cities = profiles
    .map((prof) => {
      const entity = entityMap.get(prof.entityId);
      if (!entity) return null;
      const loc = allLocations.find((l) => l.entityId === entity.id) || null;
      const aliases = allAliases.filter((a) => a.entityId === entity.id).map((a) => a.alias);
      const milestones = allMilestones.filter((m) => m.entityId === entity.id);
      return {
        ...prof,
        canonicalId: entity.canonicalId,
        slug: entity.slug,
        name: entity.name,
        aliases,
        latitude: loc?.latitude ?? null,
        longitude: loc?.longitude ?? null,
        milestonesCount: milestones.length,
        milestones,
      };
    })
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .sort((a, b) => (b.populationCensus2007 || 0) - (a.populationCensus2007 || 0));

  return {
    totalCities: cities.length,
    withTransformationMilestones: cities.filter((c) => c.milestonesCount > 0).length,
    cities,
  };
}

export async function getCityDossierBySlug(slug: string) {

  const [entity] = await db
    .select()
    .from(entities)
    .where(eq(entities.slug, slug))
    .limit(1);

  if (!entity) return null;

  const [profile] = await db
    .select()
    .from(cityProfiles)
    .where(eq(cityProfiles.entityId, entity.id))
    .limit(1);

  if (!profile) return null;

  const cityNamePattern = `%${entity.name}%`;

  const [aliases, locations, milestones, projects, assets, businesses, records] = await Promise.all([
    db.select().from(entityAliases).where(eq(entityAliases.entityId, entity.id)),
    db.select().from(entityLocations).where(eq(entityLocations.entityId, entity.id)),
    db
      .select()
      .from(cityTransformationMilestones)
      .where(eq(cityTransformationMilestones.entityId, entity.id))
      .orderBy(desc(cityTransformationMilestones.currentDate)),
    db
      .select()
      .from(nationalProjects)
      .where(ilike(nationalProjects.locationName, cityNamePattern))
      .limit(10),
    db
      .select()
      .from(nationalAssets)
      .where(ilike(nationalAssets.locationName, cityNamePattern))
      .limit(15),
    db
      .select({
        id: businessDirectory.id,
        slug: businessDirectory.slug,
        name: businessDirectory.name,
        category: businessDirectory.category,
        cityTown: businessDirectory.cityTown,
        verificationTier: businessDirectory.verificationTier,
      })
      .from(businessDirectory)
      .where(ilike(businessDirectory.cityTown, cityNamePattern))
      .limit(12),
    db
      .select({
        id: knowledgeRecords.id,
        slug: knowledgeRecords.slug,
        title: knowledgeRecords.title,
        domain: knowledgeRecords.domain,
        publishedAt: knowledgeRecords.publishedAt,
        verificationStatus: knowledgeRecords.verificationStatus,
        evidenceClassification: knowledgeRecords.evidenceClassification,
      })
      .from(knowledgeRecords)
      .where(ilike(knowledgeRecords.title, cityNamePattern))
      .orderBy(desc(knowledgeRecords.publishedAt))
      .limit(10),
  ]);

  return {
    entity,
    profile,
    aliases,
    locations,
    milestones,
    linkedProjects: projects,
    linkedAssets: assets,
    linkedBusinesses: businesses,
    linkedRecords: records,
  };
}
