import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { apiFetch } from '../lib/api';
import { ArrowUpRight, Compass, MapPin, Route, Search, X, Sparkles } from 'lucide-react';

type LocalService = {
  name: string;
  serviceType?: string;
  address?: string;
  phone?: string;
  website?: string;
  bookingUrl?: string;
  priceNote?: string;
  hoursNote?: string;
  description?: string;
  sourceName?: string;
  sourceUrl?: string;
  verificationStatus?: string;
  lastVerifiedAt?: string;
};

type DestinationPhoto = {
  url: string;
  caption?: string;
  alt?: string;
  photographer?: string;
  sourceName?: string;
  sourceUrl?: string;
  license?: string;
  licenseUrl?: string;
  verifiedAt?: string;
};

type DestinationDetails = {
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
  photos?: DestinationPhoto[];
  localServices?: {
    transport?: LocalService[];
    accommodation?: LocalService[];
    guides?: LocalService[];
    visitorSupport?: LocalService[];
  };
};

function LocalServiceGroup({ title, services, emptyText }: { title: string; services?: LocalService[]; emptyText: string }) {
  return (
    <section>
      <h3 className="text-xs font-semibold text-slate-900">{title}</h3>
      {services?.length ? (
        <div className="mt-2 space-y-2">
          {services.map((service, index) => (
            <article key={`${service.name}-${index}`} className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">{service.name}</h4>
                  {service.serviceType && <p className="mt-0.5 text-[11px] text-slate-500">{service.serviceType}</p>}
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{evidenceStatusLabel(service.verificationStatus)}</span>
              </div>
              {service.description && <p className="mt-2 text-xs leading-5 text-slate-600">{service.description}</p>}
              {service.address && <p className="mt-2 text-xs text-slate-600">Location: {service.address}</p>}
              {service.priceNote && <p className="mt-1 text-xs text-slate-600">Price: {service.priceNote}</p>}
              {service.hoursNote && <p className="mt-1 text-xs text-slate-600">Hours: {service.hoursNote}</p>}
              <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-[#084868]">
                {service.phone && <a href={`tel:${service.phone}`}>Call {service.phone}</a>}
                {service.website && <a href={service.website} target="_blank" rel="noopener noreferrer">Website ↗</a>}
                {service.bookingUrl && <a href={service.bookingUrl} target="_blank" rel="noopener noreferrer">Book / enquire ↗</a>}
                {service.sourceUrl && <a href={service.sourceUrl} target="_blank" rel="noopener noreferrer">Source: {service.sourceName || 'View evidence'} ↗</a>}
              </div>
              <p className="mt-2 text-[10px] text-slate-400">Last checked: {service.lastVerifiedAt || 'Not recorded'}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">{emptyText}</p>
      )}
    </section>
  );
}

type Destination = {
  id: number;
  slug: string;
  category: string;
  subcategory: string;
  title: string;
  alternativeNames?: string[];
  region: string;
  zoneOrCity?: string | null;
  woreda?: string | null;
  locality?: string | null;
  kebele?: string | null;
  village?: string | null;
  settlementType?: 'urban' | 'rural' | 'mixed' | null;
  latitude?: number | null;
  longitude?: number | null;
  summary: string;
  details?: DestinationDetails | null;
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
  dataOrigin: string;
  lastVerifiedAt: string;
};

type TourismBundle = {
  profiles?: Destination[];
  definition?: { label?: string; subtitle?: string; overview?: string; disclaimer?: string };
};

type TourismSource = {
  id: string;
  group: string;
  name: string;
  publisher: string;
  jurisdiction: string;
  description: string;
  url: string;
  sourceType: string;
  integrationStatus: string;
  contentRightsStatus: string;
  languages: string[];
};

type TourismSourceBundle = {
  sources?: TourismSource[];
  summary?: { registered?: number; discoveryOnly?: number; connectorConfigured?: number; collecting?: number; editoriallyReviewed?: number };
  notice?: string;
};

const EMPTY_PARTNER_SUBMISSION = {
  providerName: '',
  serviceType: 'Tour operator',
  region: '',
  locality: '',
  website: '',
  description: '',
  submitterName: '',
  submitterEmail: '',
};

const EMPTY_DESTINATION_SUBMISSION = {
  title: '', category: 'nature', region: '', zone: '', woreda: '', locality: '',
  kebele: '', village: '', settlementType: 'unknown', latitude: '', longitude: '',
  coordinateSourceUrl: '', summary: '', sourceName: '', sourceUrl: '',
  sourcePublishedAt: '', evidenceNotes: '', submitterName: '', submitterEmail: '',
};




const textValue = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

function evidenceStatusLabel(value?: string | null) {
  const status = textValue(value).toLowerCase().replace(/[ -]+/g, '_');
  if (status === 'verified' || status === 'approved') return 'Editorially verified';
  if (status === 'pending' || status === 'pending_review') return 'Pending editorial review';
  if (status === 'rejected' || status === 'declined') return 'Not approved';
  if (status === 'unverified' || status === 'not_verified') return 'Not independently verified';
  return 'Verification status not confirmed';
}

const normalizeRegionLabel = (value: string) =>
  value.toLocaleLowerCase().replace(/\s+region$/i, '').replace(/[’']/g, "'").trim();

function isPlaceDestination(place: Destination) {
  return place.category !== 'travel_routes' && place.category !== 'travel_advisory';
}

function hasCoordinates(place: Destination) {
  return typeof place.latitude === 'number' && Number.isFinite(place.latitude) &&
    typeof place.longitude === 'number' && Number.isFinite(place.longitude);
}

export function TourismExplorer({ onAskAssistant }: { onAskAssistant: (prompt: string) => void }) {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [tourismSources, setTourismSources] = useState<TourismSource[]>([]);
  const [verifiedRegions, setVerifiedRegions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('all');
  const [category, setCategory] = useState('all');
  const [settlement, setSettlement] = useState('all');
  const [origin, setOrigin] = useState('');
  const [selectedSlug, setSelectedSlug] = useState('');
  const [partnerFormOpen, setPartnerFormOpen] = useState(false);
  const [partnerSubmitting, setPartnerSubmitting] = useState(false);
  const [partnerError, setPartnerError] = useState('');
  const [partnerSuccess, setPartnerSuccess] = useState('');
  const [partnerSubmission, setPartnerSubmission] = useState(EMPTY_PARTNER_SUBMISSION);  const [destinationFormOpen, setDestinationFormOpen] = useState(false);
  const [destinationSubmitting, setDestinationSubmitting] = useState(false);
  const [destinationError, setDestinationError] = useState('');
  const [destinationSuccess, setDestinationSuccess] = useState('');
  const [destinationSubmission, setDestinationSubmission] = useState(EMPTY_DESTINATION_SUBMISSION);
  const dialogRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch('/api/regions')
      .then(async (response) => {
        if (!response.ok) throw new Error('Verified region directory is unavailable.');
        return response.json() as Promise<{ regions?: Array<{ name?: string }> }>;
      })
      .then((bundle) => {
        if (active) setVerifiedRegions((bundle.regions || []).map((item) => item.name).filter((name): name is string => Boolean(name)));
      })
      .catch(() => {
        if (active) setVerifiedRegions([]);
      });
    apiFetch('/api/tourism/sources')
      .then(async (response) => {
        if (!response.ok) throw new Error('Tourism source registry is temporarily unavailable.');
        return response.json() as Promise<TourismSourceBundle>;
      })
      .then((bundle) => {
        if (active) setTourismSources(Array.isArray(bundle.sources) ? bundle.sources : []);
      })
      .catch(() => {
        if (active) setTourismSources([]);
      });
    apiFetch('/api/domains/tourism')
      .then(async (response) => {
        if (!response.ok) throw new Error('Tourism catalogue is temporarily unavailable.');
        return response.json() as Promise<TourismBundle>;
      })
      .then((bundle) => {
        if (!active) return;
        const profiles = Array.isArray(bundle.profiles) ? bundle.profiles : [];
        const normalizedProfiles = profiles.map((profile) => ({
          ...profile,
          woreda: profile.woreda || profile.details?.woreda || null,
          locality: profile.locality || profile.details?.locality || null,
          kebele: profile.kebele || profile.details?.kebele || null,
          village: profile.village || profile.details?.village || null,
          settlementType: profile.settlementType || profile.details?.settlementType || null,
          details: {
            ...profile.details,
            localServices: profile.details?.localServices || {},
          },
        }));
        setDestinations(normalizedProfiles);
        setSelectedSlug('');
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load tourism destinations.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const regionOptions = useMemo(() => Array.from(new Set([...verifiedRegions, ...destinations.map((item) => item.region).filter(Boolean)])).sort((a, b) => a.localeCompare(b)), [verifiedRegions, destinations]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(destinations.map((item) => item.category).filter(Boolean))).sort()],
    [destinations]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return destinations.filter((place) => {
      const regionMatch = region === 'all' || normalizeRegionLabel(place.region) === normalizeRegionLabel(region);
      const categoryMatch = category === 'all' || place.category === category;
      const settlementMatch = settlement === 'all' || place.settlementType === settlement;
      const haystack = [
        place.title, place.summary, place.region, place.zoneOrCity || '',
        place.woreda || '', place.locality || '', place.kebele || '', place.village || '',
        place.category, place.subcategory, ...(place.alternativeNames || []),
        ...(place.details?.localServices?.transport || []).map((service) => service.name),
        ...(place.details?.localServices?.accommodation || []).map((service) => service.name),
        ...(place.details?.localServices?.guides || []).map((service) => service.name),
        ...(place.details?.localServices?.visitorSupport || []).map((service) => service.name),
        ...(place.details?.naturalAttractions || []),
        ...(place.details?.thingsToDo || []),
        ...(place.details?.nearbyDestinations || []),
      ].join(' ').toLocaleLowerCase();
      return regionMatch && categoryMatch && settlementMatch && (!q || haystack.includes(q));
    });
  }, [destinations, query, region, category, settlement]);

  const destinationProfiles = useMemo(() => destinations.filter(isPlaceDestination), [destinations]);
  const filteredDestinations = useMemo(() => filtered.filter(isPlaceDestination), [filtered]);
  const filteredGuidanceProfiles = useMemo(() => filtered.filter((place) => !isPlaceDestination(place)), [filtered]);
  const selected = selectedSlug ? destinations.find((place) => place.slug === selectedSlug) || null : null;

  const updatePartnerField = (field: keyof typeof EMPTY_PARTNER_SUBMISSION, value: string) => {
    setPartnerSubmission((current) => ({ ...current, [field]: value }));
  };

  const submitPartnerSuggestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPartnerSubmitting(true);
    setPartnerError('');
    setPartnerSuccess('');
    try {
      const response = await apiFetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionType: 'business_listing',
          domain: 'tourism',
          region: partnerSubmission.region,
          title: `${partnerSubmission.providerName.trim()} — ${partnerSubmission.serviceType}`,
          organizationName: partnerSubmission.providerName.trim(),
          summary: `Service type: ${partnerSubmission.serviceType}. Locality: ${partnerSubmission.locality.trim()}. ${partnerSubmission.description.trim()}`,
          sourceUrl: partnerSubmission.website.trim(),
          submitterName: partnerSubmission.submitterName.trim(),
          submitterEmail: partnerSubmission.submitterEmail.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to submit this tourism partner suggestion.');
      setPartnerSuccess(data.message || 'Your suggestion has entered KAKU’s editorial review queue.');
      setPartnerSubmission(EMPTY_PARTNER_SUBMISSION);
    } catch (err) {
      setPartnerError(err instanceof Error ? err.message : 'Unable to submit this suggestion right now.');
    } finally {
      setPartnerSubmitting(false);
    }
  };


  const updateDestinationField = (field: keyof typeof EMPTY_DESTINATION_SUBMISSION, value: string) => {
    setDestinationSubmission((current) => ({ ...current, [field]: value }));
  };

  const submitDestinationSuggestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setDestinationSubmitting(true); setDestinationError(''); setDestinationSuccess('');
    try {
      const hasLat = destinationSubmission.latitude.trim() !== '';
      const hasLon = destinationSubmission.longitude.trim() !== '';
      if (hasLat !== hasLon) throw new Error('Enter both latitude and longitude, or leave both blank.');
      const response = await apiFetch('/api/tourism/intake', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...destinationSubmission, latitude: hasLat ? Number(destinationSubmission.latitude) : null, longitude: hasLon ? Number(destinationSubmission.longitude) : null, coordinateSourceUrl: destinationSubmission.coordinateSourceUrl.trim() || null, sourcePublishedAt: destinationSubmission.sourcePublishedAt.trim() || null, zone: destinationSubmission.zone.trim() || null, woreda: destinationSubmission.woreda.trim() || null, locality: destinationSubmission.locality.trim() || null, kebele: destinationSubmission.kebele.trim() || null, village: destinationSubmission.village.trim() || null, evidenceNotes: destinationSubmission.evidenceNotes.trim() || null }),
      });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Unable to submit this destination.');
      setDestinationSuccess(data.message || 'Your destination suggestion is in the editorial review queue.');
      setDestinationSubmission(EMPTY_DESTINATION_SUBMISSION);
    } catch (err) { setDestinationError(err instanceof Error ? err.message : 'Unable to submit this destination right now.'); }
    finally { setDestinationSubmitting(false); }
  };


  useEffect(() => {
    if (!selectedSlug) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSelectedSlug('');
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleDialogKeys);
    return () => {
      window.removeEventListener('keydown', handleDialogKeys);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [selectedSlug]);
  const heroPhotos = useMemo(() => {
    const priority = (title: string) => {
      const name = title.toLowerCase();
      if (name.includes('addis ababa')) return 0;
      if (name.includes('harar')) return 1;
      if (name.includes('dire dawa')) return 2;
      if (name.includes('gondar') || name.includes('axum') || name.includes('lalibela')) return 3;
      return 4;
    };
    return destinations
      .flatMap((place) => (place.details?.photos || [])
        .filter((photo) => Boolean(photo.url))
        .map((photo) => ({ ...photo, destinationTitle: place.title })))
      .sort((a, b) => priority(a.destinationTitle) - priority(b.destinationTitle))
      .slice(0, 16);
  }, [destinations]);
  const [heroPhotoIndex, setHeroPhotoIndex] = useState(0);
  const heroPhoto = heroPhotos.length ? heroPhotos[heroPhotoIndex % heroPhotos.length] : null;
  const regionsCovered = useMemo(() => new Set(destinationProfiles.map((place) => normalizeRegionLabel(place.region)).filter(Boolean)).size, [destinationProfiles]);
  const regionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    destinationProfiles.forEach((place) => {
      const key = normalizeRegionLabel(place.region);
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }, [destinationProfiles]);
  const photoReadyCount = useMemo(() => destinationProfiles.filter((place) => Boolean(place.details?.photos?.some((photo) => photo.url))).length, [destinationProfiles]);
  const photoRecordCount = useMemo(() => destinationProfiles.reduce((total, place) => total + (place.details?.photos?.filter((photo) => Boolean(photo.url)).length || 0), 0), [destinationProfiles]);
  const twoPhotoProfileCount = useMemo(() => destinationProfiles.filter((place) => (place.details?.photos?.filter((photo) => Boolean(photo.url)).length || 0) >= 2).length, [destinationProfiles]);
  const ruralCount = useMemo(() => destinationProfiles.filter((place) => place.settlementType === 'rural').length, [destinationProfiles]);

  useEffect(() => {
    setHeroPhotoIndex(0);
  }, [heroPhotos]);

  useEffect(() => {
    if (heroPhotos.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const interval = window.setInterval(() => {
      setHeroPhotoIndex((current) => (current + 1) % heroPhotos.length);
    }, 7000);
    return () => window.clearInterval(interval);
  }, [heroPhotos]);

  return (
    <div className="space-y-8">
      <section className="kaku-origins-hero relative isolate min-h-[580px] overflow-hidden rounded-[1.5rem] bg-[#07364D] text-white shadow-[0_30px_90px_-35px_rgba(4,35,49,.65)] sm:min-h-[650px]">
        <div className="absolute inset-0 -z-10">
          {heroPhoto?.url && (
            <img
              key={heroPhoto.url}
              src={heroPhoto.url}
              alt={heroPhoto.alt || `Ethiopian destination: ${heroPhoto.destinationTitle}`}
              className="kaku-tourism-hero-image h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#041D2B]/90 via-[#062F43]/58 to-[#062F43]/10" />
          <div className="kaku-origins-contours absolute inset-0 pointer-events-none" aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#061F2B]/85 via-transparent to-[#061F2B]/10" />
        </div>
        <div className="relative flex min-h-[580px] flex-col justify-between px-6 py-7 sm:min-h-[650px] sm:px-14 sm:py-11">
          <div className="flex items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#062F43]/45 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.24em] text-white backdrop-blur-md"><Sparkles className="h-4 w-4 text-[#F0CD7A]" /> The cradle of humankind</p>
            <span className="hidden rounded-full border border-white/25 bg-[#062F43]/40 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/90 backdrop-blur-md sm:inline-flex">KAKU Ethiopia · Independent discovery</span>
          </div>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
            <div className="max-w-3xl kaku-tourism-reveal">
              <p className="mb-3 text-sm font-semibold tracking-[0.04em] text-[#F3D58E] drop-shadow">Welcome to the</p>
              <h1 className="max-w-3xl font-editorial text-5xl font-semibold leading-[.98] tracking-[-.045em] text-white drop-shadow-lg sm:text-7xl lg:text-[5.6rem]">Land of<br className="hidden sm:block" /> Origins<span className="text-[#E7C477]">.</span></h1>
              <p className="mt-6 max-w-2xl text-base leading-7 text-white/90 drop-shadow sm:text-lg">Ancient stories. Living cultures. Extraordinary landscapes. Discover Ethiopia through real places, source-backed stories and journeys that go beyond the familiar.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => document.getElementById("tourism-search")?.focus()} className="inline-flex items-center gap-2 rounded-full bg-[#E8C477] px-6 py-3.5 text-sm font-bold text-[#07364D] shadow-lg transition hover:-translate-y-0.5 hover:bg-white"><Search className="h-4 w-4" /> Explore destinations</button>
                <button type="button" onClick={() => onAskAssistant('Help me discover Ethiopia. Ask about my interests, travel dates and starting point, then suggest source-backed destinations and experiences. Clearly label unknowns and never invent services or current conditions.')} className="inline-flex items-center gap-2 rounded-full border border-white/55 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20">Find your journey <ArrowUpRight className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="rounded-2xl border border-white/25 bg-[#062F43]/55 p-4 shadow-xl backdrop-blur-md kaku-tourism-reveal-delay">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F0CD7A]">A closer look</p>
              <p className="mt-2 text-lg font-bold leading-snug">{heroPhoto?.destinationTitle || 'Ethiopia'}</p>
              <p className="mt-1 text-xs leading-5 text-white/80">{heroPhoto?.caption || 'Explore the stories, places and cultures of Ethiopia through the records currently available in KAKU.'}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/20 pt-3">
                <div><p className="text-2xl font-extrabold">{destinationProfiles.length}</p><p className="text-[10px] text-white/75">Destination places</p></div>
                <div><p className="text-2xl font-extrabold">{regionsCovered}</p><p className="text-[10px] text-white/75">Regions represented</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="grid gap-3 rounded-2xl border border-[#dce8eb] bg-white p-4 shadow-sm sm:grid-cols-3">
          <div><p className="text-2xl font-extrabold text-[#07384b]">{destinationProfiles.length}</p><p className="text-xs text-slate-500">Destination place profiles</p></div>
          <div><p className="text-2xl font-extrabold text-[#07384b]">{photoReadyCount}</p><p className="text-xs text-slate-500">Profiles with at least one image</p><p className="mt-1 text-[10px] text-slate-400">{photoRecordCount} images total · {twoPhotoProfileCount} profiles have two or more</p></div>
          <div><p className="text-2xl font-extrabold text-[#07384b]">{ruralCount}</p><p className="text-xs text-slate-500">Rural profiles currently listed</p></div>
        </div>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_190px_190px_160px]">
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="tourism-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Where would you like to go? Search places, nature, culture…" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#2592B1]" aria-label="Search tourism destinations" />
          </label>
          <select value={region} onChange={(event) => setRegion(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm" aria-label="Filter by region">
            <option value="all">All regions & cities</option>
            {regionOptions.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm" aria-label="Filter by destination type">
            <option value="all">All destination types</option>
            {categories.filter((item) => item !== 'all').map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}
          </select>
          <select value={settlement} onChange={(event) => setSettlement(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm" aria-label="Filter urban or rural destinations">
            <option value="all">Urban & rural</option>
            <option value="urban">Cities & towns</option>
            <option value="rural">Rural places</option>
            <option value="mixed">Mixed / area-wide</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>{filteredDestinations.length} of {destinationProfiles.length} destination places · {filteredGuidanceProfiles.length} travel guidance profiles</span>
          <span>Historical records remain searchable; age alone does not remove a destination.</span>
        </div>
        <div className="rounded-2xl border border-[#c9dfe4] bg-[#edf6f7] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#1685a0]">KAKU travel intelligence</p><h2 className="mt-1 text-lg font-bold text-[#07384b]">Make your next Ethiopian journey a better-informed one.</h2><p className="mt-1 text-xs leading-5 text-slate-600">Ask the KAKU assistant to plan a route, compare destinations or discover smaller places. Answers should identify sources and flag information that needs local confirmation.</p></div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onAskAssistant('Act as KAKU Ethiopia travel intelligence assistant. Help me plan an Ethiopia trip. Ask for my dates, starting point, interests, budget range and travel constraints before proposing a source-backed itinerary. Clearly distinguish verified facts, estimates and unknowns.')} className="rounded-full bg-[#07384b] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0b536d]">Plan a trip <ArrowUpRight className="ml-1 inline h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onAskAssistant('Compare Ethiopian destinations for a visitor. Compare access, seasonality, experiences, available evidence, known limitations and safety-advisory freshness. Do not invent road distances, hotel prices or current safety conditions.')} className="rounded-full border border-[#b8d4da] bg-white px-4 py-2.5 text-xs font-semibold text-[#07384b]">Compare places</button>
              <button type="button" onClick={() => onAskAssistant('Find lesser-known rural and community-based tourism places in Ethiopia. Organize by region and provide source links, location confidence, access information and clearly marked evidence gaps. Do not fabricate destinations or services.')} className="rounded-full border border-[#b8d4da] bg-white px-4 py-2.5 text-xs font-semibold text-[#07384b]">Discover hidden places</button>
              <button type="button" onClick={() => { setPartnerFormOpen((open) => !open); setPartnerError(''); setPartnerSuccess(''); }} className="rounded-full border border-[#b8d4da] bg-white px-4 py-2.5 text-xs font-semibold text-[#07384b]">Suggest a local partner</button>
              <button type="button" onClick={() => { setDestinationFormOpen((open) => !open); setDestinationError(''); setDestinationSuccess(''); }} className="rounded-full border border-[#b8d4da] bg-white px-4 py-2.5 text-xs font-semibold text-[#07384b]">Suggest a destination</button>
            </div>
          </div>
        </div>
        {destinationFormOpen && <section className="rounded-2xl border border-[#c9dfe4] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#1685a0]">Grow Ethiopia’s destination map</p><h3 className="mt-1 text-lg font-bold text-[#07384b]">Suggest a place for KAKU to research</h3><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-600">Suggest a major attraction or a small rural place. A public source is required. Suggestions remain unpublished until editorial review.</p></div><button type="button" onClick={() => setDestinationFormOpen(false)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500" aria-label="Close destination suggestion form"><X className="h-4 w-4" /></button></div>
          {destinationSuccess && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">{destinationSuccess}</p>}
          {destinationError && <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">{destinationError}</p>}
          <form onSubmit={submitDestinationSuggestion} className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">Destination name<input required minLength={4} maxLength={200} value={destinationSubmission.title} onChange={(e) => updateDestinationField('title', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Type<select value={destinationSubmission.category} onChange={(e) => updateDestinationField('category', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="nature">Nature</option><option value="heritage">Heritage</option><option value="culture">Culture</option><option value="adventure">Adventure</option><option value="wildlife">Wildlife</option><option value="water">Lake / river / waterfall</option><option value="city">City</option><option value="community">Community tourism</option><option value="other">Other</option></select></label>
            <label className="block text-xs font-medium text-slate-700">Region / chartered city<input required list="kaku-destination-regions" value={destinationSubmission.region} onChange={(e) => updateDestinationField('region', e.target.value)} placeholder="Enter region or chartered city" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /><datalist id="kaku-destination-regions">{regionOptions.map((item) => <option key={item} value={item} />)}</datalist></label>
            <label className="block text-xs font-medium text-slate-700">Zone<input value={destinationSubmission.zone} onChange={(e) => updateDestinationField('zone', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Woreda<input value={destinationSubmission.woreda} onChange={(e) => updateDestinationField('woreda', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Town / locality<input value={destinationSubmission.locality} onChange={(e) => updateDestinationField('locality', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Kebele<input value={destinationSubmission.kebele} onChange={(e) => updateDestinationField('kebele', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Village<input value={destinationSubmission.village} onChange={(e) => updateDestinationField('village', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Settlement<select value={destinationSubmission.settlementType} onChange={(e) => updateDestinationField('settlementType', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="unknown">Not sure</option><option value="urban">Urban</option><option value="rural">Rural</option><option value="mixed">Mixed</option></select></label>
            <label className="block text-xs font-medium text-slate-700">Latitude<input type="number" step="any" value={destinationSubmission.latitude} onChange={(e) => updateDestinationField('latitude', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Longitude<input type="number" step="any" value={destinationSubmission.longitude} onChange={(e) => updateDestinationField('longitude', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">Coordinate source URL<input type="url" value={destinationSubmission.coordinateSourceUrl} onChange={(e) => updateDestinationField('coordinateSourceUrl', e.target.value)} placeholder="https://…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">Description<textarea required minLength={15} maxLength={1500} rows={3} value={destinationSubmission.summary} onChange={(e) => updateDestinationField('summary', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Source publisher<input required value={destinationSubmission.sourceName} onChange={(e) => updateDestinationField('sourceName', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Source date (if known)<input value={destinationSubmission.sourcePublishedAt} onChange={(e) => updateDestinationField('sourcePublishedAt', e.target.value)} placeholder="YYYY-MM-DD or unknown" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">Original source URL<input required type="url" value={destinationSubmission.sourceUrl} onChange={(e) => updateDestinationField('sourceUrl', e.target.value)} placeholder="https://…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">Evidence notes<textarea value={destinationSubmission.evidenceNotes} onChange={(e) => updateDestinationField('evidenceNotes', e.target.value)} rows={2} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Your name<input required minLength={2} value={destinationSubmission.submitterName} onChange={(e) => updateDestinationField('submitterName', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Your email<input required type="email" value={destinationSubmission.submitterEmail} onChange={(e) => updateDestinationField('submitterEmail', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="flex items-start gap-2 text-[11px] text-slate-500 sm:col-span-2"><input required type="checkbox" className="mt-0.5" /><span>I understand this is a research suggestion, not a published listing, and it will be reviewed before publication.</span></label>
            <div className="flex items-center gap-3 sm:col-span-2"><button type="submit" disabled={destinationSubmitting} className="rounded-full bg-[#07384b] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{destinationSubmitting ? 'Submitting…' : 'Submit destination for review'}</button><span className="text-[11px] text-slate-500">Possible duplicates are flagged for review.</span></div>
          </form>
        </section>}
        {partnerFormOpen && <section className="rounded-2xl border border-[#c9dfe4] bg-white p-5 shadow-sm sm:p-6"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#1685a0]">Build the local tourism network</p><h3 className="mt-1 text-lg font-bold text-[#07384b]">Suggest a hotel, guide or travel service</h3><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-600">Send a public-facing provider for editorial review. Suggestions are not published automatically, and KAKU does not imply endorsement or confirm credentials until checks are completed.</p></div><button type="button" onClick={() => setPartnerFormOpen(false)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500" aria-label="Close partner suggestion form"><X className="h-4 w-4" /></button></div>
          {partnerSuccess && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">{partnerSuccess}</p>}
          {partnerError && <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">{partnerError}</p>}
          <form onSubmit={submitPartnerSuggestion} className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">Provider / business name<input required minLength={4} maxLength={160} value={partnerSubmission.providerName} onChange={(event) => updatePartnerField('providerName', event.target.value)} placeholder="Name of hotel, guide or operator" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Service type<select value={partnerSubmission.serviceType} onChange={(event) => updatePartnerField('serviceType', event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option>Tour operator</option><option>Local guide</option><option>Hotel, lodge or guesthouse</option><option>Transport provider</option><option>Visitor information / support</option><option>Community tourism group</option></select></label>
            <label className="block text-xs font-medium text-slate-700">Region / city<input required list="kaku-partner-regions" value={partnerSubmission.region} onChange={(event) => updatePartnerField('region', event.target.value)} placeholder="Enter region or city" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /><datalist id="kaku-partner-regions">{regionOptions.map((item) => <option key={item} value={item} />)}</datalist></label>
            <label className="block text-xs font-medium text-slate-700">Town / locality<input required minLength={2} maxLength={160} value={partnerSubmission.locality} onChange={(event) => updatePartnerField('locality', event.target.value)} placeholder="Town, woreda or locality" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">Public website or source URL (recommended)<input type="url" value={partnerSubmission.website} onChange={(event) => updatePartnerField('website', event.target.value)} placeholder="https://…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">What should visitors know?<textarea required minLength={15} maxLength={1200} rows={3} value={partnerSubmission.description} onChange={(event) => updatePartnerField('description', event.target.value)} placeholder="Describe the service and any public information that can help KAKU verify it." className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Your name<input required minLength={2} maxLength={120} value={partnerSubmission.submitterName} onChange={(event) => updatePartnerField('submitterName', event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-medium text-slate-700">Your email<input required type="email" maxLength={160} value={partnerSubmission.submitterEmail} onChange={(event) => updatePartnerField('submitterEmail', event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label>
            <label className="flex items-start gap-2 text-[11px] leading-5 text-slate-500 sm:col-span-2"><input required type="checkbox" className="mt-0.5" /><span>I confirm this is a public-facing service suggestion and understand it will be reviewed before publication.</span></label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><button type="submit" disabled={partnerSubmitting} className="rounded-full bg-[#07384b] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{partnerSubmitting ? 'Submitting…' : 'Submit for editorial review'}</button><span className="text-[11px] text-slate-500">All submissions enter the pending-review queue.</span></div>
          </form>
        </section>}
      </section>

      <section className="space-y-4 rounded-2xl border border-[#dce8eb] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#1685a0]">One national discovery network</p>
            <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#07384b]">Ethiopia’s tourism knowledge, connected</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">KAKU is building one searchable destination experience from national, regional, city, heritage and protected-area sources. These publishers remain the original sources; open them to check their latest information and attribution.</p>
          </div>
          <span className="rounded-full bg-[#edf6f7] px-3 py-1.5 text-[11px] font-semibold text-[#07516a]">{tourismSources.length} source portals</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tourismSources.map((source) => (
            <article key={source.name} className="flex min-w-0 flex-col rounded-xl border border-slate-200 p-4 transition hover:border-[#9ccbd7] hover:shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#1685a0]">{source.group}</span>
                <span className="text-[10px] text-slate-400">{source.jurisdiction}</span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-[#07384b]">{source.name}</h3>
              <p className="mt-1 flex-1 text-xs leading-5 text-slate-600">{source.description}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{source.integrationStatus.replaceAll('_', ' ')}</span><a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#084868]">Open original source <ArrowUpRight className="h-3 w-3" /></a></div>
            </article>
          ))}
        </div>
        <p className="text-[11px] leading-5 text-slate-500">All {tourismSources.length} entries are currently discovery-only: no automated connector or content-rights clearance is claimed. A source becomes integrated only after access, permitted-use, provenance and editorial-review checks. These links do not imply partnership or endorsement.</p>
      </section>
      {error && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</div>}
      {loading && <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading the national destination catalogue…</div>}
      {!loading && !error && destinations.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-7">
          <h2 className="font-semibold text-slate-900">The tourism catalogue is ready for verified destination records</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">No destination profiles are currently returned by the database. KAKU will not fill this page with invented places, coordinates, road distances or visitor fees. Existing research and source records remain available through the Research and Evidence sections.</p>
        </div>
      )}

      {!loading && destinations.length > 0 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#267D98]">The journey starts here</p>
              <h2 className="mt-1 font-editorial text-2xl font-semibold text-slate-900 sm:text-3xl">Find a journey that feels like yours</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">From iconic heritage to lesser-known rural places, explore Ethiopia at your own pace.</p>
            </div>
            <span className="text-xs text-slate-500">{filteredDestinations.length} destination places to explore</span>
          </div>
          <div className="grid gap-5 lg:grid-cols-12">
            {filteredDestinations.map((place, index) => (
              <button
                key={place.slug}
                type="button"
                onClick={() => setSelectedSlug(place.slug)}
                className={`kaku-tourism-card group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-all hover:border-[#9CCBD7] hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2592B1] focus-visible:ring-offset-2 ${index === 0 ? 'lg:col-span-7 lg:row-span-2' : 'lg:col-span-5'}`}
                style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
              >
                <div className={`relative overflow-hidden bg-[#EAF2F3] ${index === 0 ? 'h-72 sm:h-96' : 'h-56'}`}>
                  {place.details?.photos?.[0]?.url ? (
                    <img src={place.details.photos[0].url} alt={place.details.photos[0].alt || place.title} loading="lazy" className="kaku-tourism-card-image h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center border-b border-dashed border-slate-300 px-5 text-center text-xs text-slate-500">A verified destination photograph is being sourced</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#062F43]/75 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 rounded-full border border-white/30 bg-[#062F43]/65 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">{place.category.replaceAll('_', ' ')}</span>
                  <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-medium text-slate-700">{evidenceStatusLabel(place.verificationStatus)}</span>
                </div>
                <div className="p-5">
                  <h3 className={`font-editorial font-semibold leading-snug text-slate-900 ${index === 0 ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>{place.title}</h3>
                  <p className="mt-2 text-xs text-slate-500">{[place.village, place.kebele, place.locality, place.woreda, place.zoneOrCity, place.region].filter(Boolean).join(' · ')}</p>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{place.summary}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#084868]">Explore destination <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" /></span>
                </div>
              </button>
            ))}
          </div>
          {filteredDestinations.length === 0 && filteredGuidanceProfiles.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">No destination matches these filters. Try another search or region.</div>}
          {filteredGuidanceProfiles.length > 0 && <section className="rounded-2xl border border-[#dce8eb] bg-white p-5 sm:p-6"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#1685a0]">Travel planning resources</p><h3 className="mt-1 text-lg font-bold text-[#07384b]">Routes, circuits & visitor guidance</h3><p className="mt-1 text-xs leading-5 text-slate-500">These are national travel-planning resources, not individual destination places.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{filteredGuidanceProfiles.map((place) => <button key={place.slug} type="button" onClick={() => setSelectedSlug(place.slug)} className="rounded-xl border border-slate-200 p-4 text-left transition hover:border-[#9ccbd7] hover:bg-[#f7fbfc]"><span className="text-[10px] font-bold uppercase tracking-wider text-[#1685a0]">{place.category.replaceAll('_', ' ')}</span><span className="mt-1 block text-sm font-semibold text-[#07384b]">{place.title}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{place.summary}</span><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#084868]">Open guidance <ArrowUpRight className="h-3 w-3" /></span></button>)}</div></section>}

          {selected && <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-5"><button type="button" aria-label="Close destination details" onClick={() => setSelectedSlug("")} className="absolute inset-0 bg-[#061F2B]/70 backdrop-blur-sm" /><aside ref={dialogRef} role="dialog" aria-modal="true" aria-label="Destination details" tabIndex={-1} className="relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl outline-none sm:max-w-3xl sm:rounded-3xl sm:p-7">
            {selected ? (
              <div className="space-y-5">
                <div>
                  <div className="sticky top-0 z-20 -mx-5 -mt-5 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-3 backdrop-blur sm:-mx-7 sm:-mt-7 sm:px-7"><span className="text-xs font-semibold uppercase tracking-wider text-[#267D98]">Destination details</span><button type="button" onClick={() => setSelectedSlug("")} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600" aria-label="Close details"><X className="h-4 w-4" /></button></div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2592B1]">Destination dossier</p>
                  {selected.details?.photos?.length ? (
                    <div className="grid grid-cols-2 gap-2">
                      {selected.details.photos.slice(0, 2).map((photo, index) => (
                        <figure key={photo.url} className="min-w-0">
                          <img src={photo.url} alt={photo.alt || selected.title} loading="lazy" className="h-36 w-full rounded-xl object-cover" />
                          <figcaption className="mt-1 text-[10px] leading-4 text-slate-500">
                            {photo.caption || ("View " + (index + 1))}{photo.photographer ? " · " + photo.photographer : ""}{photo.license ? " · " + photo.license : ""}
                            {photo.sourceUrl && <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="ml-1 font-semibold text-[#084868]">Image source ↗</a>}
                            {photo.licenseUrl && <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" className="ml-1 font-semibold text-[#084868]">License ↗</a>}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs leading-5 text-slate-600">No documentary photograph has been added yet. KAKU requires at least one genuine, destination-matched image (two preferred), with photographer/source and reuse-license information recorded before publication.</div>
                  )}
                  <h2 className="mt-2 font-editorial text-2xl font-semibold text-slate-900">{selected.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{selected.summary}</p>
                  <button type="button" onClick={() => onAskAssistant(`Give me a source-backed visitor briefing using this KAKU destination record. Destination: ${selected.title}. Region: ${selected.region}. Zone / nearest town: ${selected.zoneOrCity || "not recorded"}. Woreda: ${selected.woreda || "not recorded"}. Locality: ${selected.locality || selected.kebele || selected.village || "not recorded"}. Summary: ${selected.summary}. Coordinates: ${hasCoordinates(selected) ? `${selected.latitude}, ${selected.longitude}` : "not recorded"}. Primary source: ${selected.sourceName} — ${selected.sourceUrl}. Cover history, access, road-route evidence, nearby attractions, seasonality, accommodation and local guides only when supported by sources. Clearly distinguish this record from new research, cite sources, and list information gaps. Never invent distances, prices, businesses or current safety conditions.`)} className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#07384b] px-4 py-2.5 text-xs font-semibold text-white">Ask KAKU about this place <Sparkles className="h-3.5 w-3.5" /></button>
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F6F9FA] p-4 text-xs">
                  <div><span className="block text-slate-500">Region</span><strong className="mt-1 block text-slate-900">{selected.region}</strong></div>
                  <div><span className="block text-slate-500">Zone / nearest town</span><strong className="mt-1 block text-slate-900">{textValue(selected.zoneOrCity) || 'Not recorded'}</strong></div>
                  <div><span className="block text-slate-500">Woreda</span><strong className="mt-1 block text-slate-900">{textValue(selected.woreda) || 'Not recorded'}</strong></div>
                  <div><span className="block text-slate-500">Locality / kebele / village</span><strong className="mt-1 block text-slate-900">{[selected.locality, selected.kebele, selected.village].filter(Boolean).join(' · ') || 'Not recorded'}</strong></div>
                  <div className="col-span-2"><span className="block text-slate-500">GPS coordinates</span><strong className="mt-1 block font-mono text-slate-900">{hasCoordinates(selected) ? `${selected.latitude!.toFixed(5)}, ${selected.longitude!.toFixed(5)}` : 'Not recorded'}</strong></div>
                </div>

                {hasCoordinates(selected) && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <h3 className="text-xs font-semibold text-slate-800">Destination map</h3>
                      <span className="text-[10px] text-slate-500">OpenStreetMap</span>
                    </div>
                    <iframe
                      title={`Map showing ${selected.title}`}
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${selected.longitude! - 0.035}%2C${selected.latitude! - 0.025}%2C${selected.longitude! + 0.035}%2C${selected.latitude! + 0.025}&layer=mapnik&marker=${selected.latitude}%2C${selected.longitude}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-64 w-full border-0"
                    />
                    <p className="px-3 py-2 text-[10px] leading-4 text-slate-500">Map pin uses the destination coordinates recorded in KAKU. Check the location with the cited source before travel.</p>
                  </div>
                )}

                {hasCoordinates(selected) && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-600" htmlFor="tourism-route-origin">Route starting point</label>
                    <input id="tourism-route-origin" value={origin} onChange={(event) => setOrigin(event.target.value)} placeholder="Enter city, airport or location" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2592B1]" />
                    <div className="flex flex-wrap gap-2">
                    <a href={`https://www.openstreetmap.org/?mlat=${selected.latitude}&mlon=${selected.longitude}#map=13/${selected.latitude}/${selected.longitude}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-[#084868] px-3 py-2.5 text-xs font-semibold text-white"><MapPin className="h-4 w-4" /> Open map <ArrowUpRight className="h-3 w-3" /></a>
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}${origin.trim() ? `&origin=${encodeURIComponent(origin.trim())}` : ''}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-[#084868]"><Route className="h-4 w-4" /> Directions <ArrowUpRight className="h-3 w-3" /></a>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <h3 className="text-xs font-semibold text-amber-950">Road access & distance</h3>
                  <p className="mt-1 text-xs leading-5 text-amber-900">{textValue(selected.details?.transportAccess) || 'A verified road description and route distance have not yet been recorded for this destination.'}</p>
                  <p className="mt-2 text-[11px] leading-5 text-amber-900">KAKU does not substitute straight-line distance for road distance. Use the live directions link for a current route estimate; actual access and journey time can change.</p>
                </div>

                {selected.details?.historicalSignificance && <div><h3 className="text-xs font-semibold text-slate-900">History & significance</h3><p className="mt-1 text-sm leading-6 text-slate-600">{selected.details.historicalSignificance}</p></div>}
                {selected.details?.culturalSignificance && <div><h3 className="text-xs font-semibold text-slate-900">Culture & community</h3><p className="mt-1 text-sm leading-6 text-slate-600">{selected.details.culturalSignificance}</p></div>}
                {selected.details?.naturalAttractions?.length ? <div><h3 className="text-xs font-semibold text-slate-900">Natural features</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{selected.details.naturalAttractions.map((item) => <li key={item}>{item}</li>)}</ul></div> : null}
                {selected.details?.thingsToDo?.length ? <div><h3 className="text-xs font-semibold text-slate-900">Things to experience</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{selected.details.thingsToDo.map((item) => <li key={item}>{item}</li>)}</ul></div> : null}
                {selected.details?.bestSeason && <div><h3 className="text-xs font-semibold text-slate-900">Seasonal guidance</h3><p className="mt-1 text-sm text-slate-600">{selected.details.bestSeason}</p></div>}
                {selected.details?.accommodationNote && <div><h3 className="text-xs font-semibold text-slate-900">Accommodation</h3><p className="mt-1 text-sm text-slate-600">{selected.details.accommodationNote}</p></div>}
                <div className="space-y-4 rounded-xl border border-slate-200 p-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Plan your stay in this city or area</h3>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Local transport, places to stay and guide services are shown when a source-backed listing is available. Listings are not endorsements; confirm availability, prices and credentials directly before booking.</p>
                  </div>
                  <LocalServiceGroup title="Getting around · transport" services={selected.details?.localServices?.transport} emptyText="Local taxis, public transport, airport transfers and intercity connections have not yet been documented for this area." />
                  <LocalServiceGroup title="Hotels & accommodation" services={selected.details?.localServices?.accommodation} emptyText="Source-backed hotels, guesthouses, lodges and camps have not yet been listed for this area." />
                  <LocalServiceGroup title="Local guides & tour operators" services={selected.details?.localServices?.guides} emptyText="No source-backed local guide or tour-operator listings have been added for this area yet. KAKU will not invent guide names or claim credentials without evidence." />
                  <LocalServiceGroup title="Tourist information & visitor support" services={selected.details?.localServices?.visitorSupport} emptyText="Tourist information desks and visitor-support contacts have not yet been documented for this area." />
                </div>
                {selected.details?.travelAdvisory && <div className="rounded-xl border border-amber-200 p-3"><h3 className="text-xs font-semibold text-amber-950">Travel advisory note</h3><p className="mt-1 text-xs leading-5 text-amber-900">{selected.details.travelAdvisory}</p></div>}
                {selected.details?.nearbyDestinations?.length ? <div><h3 className="text-xs font-semibold text-slate-900">Nearby places to explore</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{selected.details.nearbyDestinations.map((item) => <li key={item}>{item}</li>)}</ul></div> : null}

                <div className="border-t border-slate-100 pt-4 text-xs">
                  <p className="text-slate-500">Evidence & provenance</p>
                  <p className="mt-1 font-medium text-slate-800">{selected.sourceName}</p>
                  <p className="mt-1 text-slate-500">Last recorded check: {selected.lastVerifiedAt || 'Not recorded'} · {selected.dataOrigin.replaceAll('_', ' ')}</p>
                  {selected.sourceUrl && <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 font-semibold text-[#084868]">Open original source <ArrowUpRight className="h-3 w-3" /></a>}
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-slate-500">Choose a destination to inspect its profile.</div>
            )}
          </aside></div>}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-editorial text-xl font-semibold text-slate-900">National coverage, built carefully</h2>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">This directory shows regions with verified source records and regions represented by current destination records. Missing regions remain unlisted until evidence is collected and reviewed.</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{regionOptions.map((item) => {
          const count = regionCounts.get(normalizeRegionLabel(item)) || 0;
          const active = normalizeRegionLabel(region) === normalizeRegionLabel(item);
          return <button key={item} type="button" onClick={() => { setRegion(active ? 'all' : item); document.getElementById('tourism-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} aria-pressed={active} className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-[11px] transition ${active ? 'border-[#0b6077] bg-[#eaf4f6] text-[#07384b]' : 'border-slate-200 bg-white text-slate-600 hover:border-[#9ccbd7] hover:bg-[#f7fbfc]'}`}><span className="truncate font-medium">{item}</span><span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] tabular-nums ${count ? 'bg-[#e7f1f3] text-[#07516a]' : 'bg-slate-100 text-slate-400'}`}>{count}</span></button>;
        })}</div>
        <p className="mt-3 text-[11px] text-slate-500">Numbers show destination profiles currently stored for each region. A zero means KAKU has not yet published a profile there—not that the region has no places worth visiting.</p>
      </section>
    </div>
  );
}
