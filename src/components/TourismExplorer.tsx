import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../lib/api';
import { ArrowUpRight, Compass, MapPin, Route, Search } from 'lucide-react';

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
};

type Destination = {
  id: number;
  slug: string;
  category: string;
  subcategory: string;
  title: string;
  alternativeNames?: string[];
  region: string;
  zoneOrCity?: string | null;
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

const ETHIOPIAN_REGIONS = [
  'Afar Region',
  'Amhara Region',
  'Benishangul-Gumuz Region',
  'Central Ethiopia Region',
  'Gambela Region',
  'Harari Region',
  'Oromia Region',
  'Sidama Region',
  'Somali Region',
  'South Ethiopia Region',
  'Southwest Ethiopia Peoples’ Region',
  'Tigray Region',
  'Addis Ababa',
  'Dire Dawa',
];

const textValue = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

function hasCoordinates(place: Destination) {
  return typeof place.latitude === 'number' && Number.isFinite(place.latitude) &&
    typeof place.longitude === 'number' && Number.isFinite(place.longitude);
}

export function TourismExplorer() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('all');
  const [category, setCategory] = useState('all');
  const [selectedSlug, setSelectedSlug] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch('/api/domains/tourism')
      .then(async (response) => {
        if (!response.ok) throw new Error('Tourism catalogue is temporarily unavailable.');
        return response.json() as Promise<TourismBundle>;
      })
      .then((bundle) => {
        if (!active) return;
        const profiles = Array.isArray(bundle.profiles) ? bundle.profiles : [];
        setDestinations(profiles);
        setSelectedSlug(profiles[0]?.slug || '');
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load tourism destinations.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(destinations.map((item) => item.category).filter(Boolean))).sort()],
    [destinations]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return destinations.filter((place) => {
      const regionMatch = region === 'all' || place.region === region;
      const categoryMatch = category === 'all' || place.category === category;
      const haystack = [
        place.title, place.summary, place.region, place.zoneOrCity || '',
        place.category, place.subcategory, ...(place.alternativeNames || []),
        ...(place.details?.naturalAttractions || []),
        ...(place.details?.thingsToDo || []),
        ...(place.details?.nearbyDestinations || []),
      ].join(' ').toLocaleLowerCase();
      return regionMatch && categoryMatch && (!q || haystack.includes(q));
    });
  }, [destinations, query, region, category]);

  const selected = filtered.find((place) => place.slug === selectedSlug) || filtered[0] || null;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-3xl bg-[#07364D] text-white">
        <div className="grid gap-8 px-6 py-9 sm:px-10 sm:py-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D9B96F]">KAKU · Places & journeys</p>
            <h1 className="mt-4 max-w-3xl font-editorial text-4xl font-semibold leading-tight sm:text-5xl">Discover Ethiopia, from hidden places to world heritage.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-200 sm:text-base">
              Explore destinations across Ethiopia’s regions, understand their history and landscape, and open map directions. Each profile keeps its source visible and separates documented facts from information still being collected.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-5">
            <div className="flex items-center gap-2 text-[#E6C982]"><Compass className="h-5 w-5" /><span className="text-sm font-semibold">National discovery catalogue</span></div>
            <p className="mt-3 text-3xl font-semibold tabular-nums">{destinations.length}</p>
            <p className="mt-1 text-xs leading-5 text-slate-300">Destination profiles currently stored in KAKU. This is a developing catalogue, not a claim of complete national coverage.</p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_220px_220px]">
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search waterfalls, caves, lakes, towns, heritage, activities…" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#2592B1]" aria-label="Search tourism destinations" />
          </label>
          <select value={region} onChange={(event) => setRegion(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm" aria-label="Filter by region">
            <option value="all">All regions & cities</option>
            {ETHIOPIAN_REGIONS.map((item) => <option key={item} value={item}>{item}</option>)}
            {Array.from(new Set(destinations.map((item) => item.region))).filter((item) => !ETHIOPIAN_REGIONS.includes(item)).sort().map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm" aria-label="Filter by destination type">
            <option value="all">All destination types</option>
            {categories.filter((item) => item !== 'all').map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>{filtered.length} of {destinations.length} stored profiles</span>
          <span>Historical records remain searchable; age alone does not remove a destination.</span>
        </div>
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
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)]">
          <div className="space-y-3">
            {filtered.map((place) => (
              <button key={place.slug} type="button" onClick={() => setSelectedSlug(place.slug)} className={`w-full rounded-2xl border p-5 text-left transition-colors ${selected?.slug === place.slug ? 'border-[#2592B1] bg-[#F0F8FA]' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#267D98]">{place.category.replaceAll('_', ' ')} · {place.subcategory.replaceAll('_', ' ')}</span>
                  <span className="text-[10px] text-slate-500">{place.verificationStatus}</span>
                </div>
                <h2 className="mt-2 font-editorial text-lg font-semibold text-slate-900">{place.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{place.zoneOrCity ? `${place.zoneOrCity} · ` : ''}{place.region}</p>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{place.summary}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#084868]">Explore destination <ArrowUpRight className="h-3.5 w-3.5" /></span>
              </button>
            ))}
            {filtered.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">No stored destination matches these filters. Try another search or region.</div>}
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 xl:sticky xl:top-28">
            {selected ? (
              <div className="space-y-5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2592B1]">Destination dossier</p>
                  <h2 className="mt-2 font-editorial text-2xl font-semibold text-slate-900">{selected.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{selected.summary}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F6F9FA] p-4 text-xs">
                  <div><span className="block text-slate-500">Region</span><strong className="mt-1 block text-slate-900">{selected.region}</strong></div>
                  <div><span className="block text-slate-500">Zone / nearest town</span><strong className="mt-1 block text-slate-900">{textValue(selected.zoneOrCity) || 'Not recorded'}</strong></div>
                  <div className="col-span-2"><span className="block text-slate-500">GPS coordinates</span><strong className="mt-1 block font-mono text-slate-900">{hasCoordinates(selected) ? `${selected.latitude!.toFixed(5)}, ${selected.longitude!.toFixed(5)}` : 'Not recorded'}</strong></div>
                </div>

                {hasCoordinates(selected) && (
                  <div className="flex flex-wrap gap-2">
                    <a href={`https://www.openstreetmap.org/?mlat=${selected.latitude}&mlon=${selected.longitude}#map=13/${selected.latitude}/${selected.longitude}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-[#084868] px-3 py-2.5 text-xs font-semibold text-white"><MapPin className="h-4 w-4" /> Open map <ArrowUpRight className="h-3 w-3" /></a>
                    <a href={`https://www.google.com/maps/dir/Addis+Ababa/${selected.latitude},${selected.longitude}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-[#084868]"><Route className="h-4 w-4" /> Directions from Addis <ArrowUpRight className="h-3 w-3" /></a>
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
          </aside>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-editorial text-xl font-semibold text-slate-900">National coverage, built carefully</h2>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">The region selector exposes Ethiopia’s regional states and chartered cities, including places where KAKU has not yet published a destination profile. A region appearing in the selector does not mean its attractions have already been comprehensively documented. New small and local places can be added as evidence is collected and reviewed.</p>
        <div className="mt-4 flex flex-wrap gap-2">{ETHIOPIAN_REGIONS.map((item) => <span key={item} className="rounded-full border border-slate-200 px-3 py-1.5 text-[11px] text-slate-600">{item}</span>)}</div>
      </section>
    </div>
  );
}
