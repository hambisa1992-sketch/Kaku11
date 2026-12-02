import { useMemo, useState } from 'react';
import { ExternalLink, MapPin, Minus, Plus, RotateCcw, Search } from 'lucide-react';
import { MapMarkerItem, NationalProjectItem } from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';
import { EvidenceEmptyState } from './EvidenceEmptyState';

interface EthiopiaMapProps {
  markers: MapMarkerItem[];
  projects: NationalProjectItem[];
}

// The map viewport is calculated only from reviewed coordinates returned by the shared database.
// Pixel padding is a presentation concern; no national boundary or coordinate extent is hardcoded.
const SVG_W = 860;
const SVG_H = 620;
const MAP_PADDING = 48;

interface CoordinateBounds {
  minLatitude: number;
  maxLatitude: number;
  minLongitude: number;
  maxLongitude: number;
}

function project(
  latitude: number,
  longitude: number,
  bounds: CoordinateBounds,
): [number, number] {
  const x = ((longitude - bounds.minLongitude) / (bounds.maxLongitude - bounds.minLongitude)) *
    (SVG_W - MAP_PADDING * 2) + MAP_PADDING;
  const y = ((bounds.maxLatitude - latitude) / (bounds.maxLatitude - bounds.minLatitude)) *
    (SVG_H - MAP_PADDING * 2) + MAP_PADDING;
  return [x, y];
}

const LAYER_OPTIONS = [
  { id: 'all', label: 'All Layers' },
  { id: 'project', label: 'Development Projects' },
  { id: 'region_capital', label: 'Regional Capitals' },
  { id: 'tourism', label: 'Tourism & Heritage' },
  { id: 'industrial_park', label: 'Industrial Parks' },
  { id: 'agriculture', label: 'Agriculture' },
  { id: 'energy', label: 'Energy' },
];

const MARKER_COLOR: Record<string, string> = {
  project: '#BB9445',
  region_capital: '#084868',
  tourism: '#2592B1',
  industrial_park: '#0F766E',
  agriculture: '#4D7C0F',
  transport: '#475569',
  energy: '#B45309',
  business_hub: '#084868',
};

export function EthiopiaMap({ markers, projects }: EthiopiaMapProps) {
  const [layer, setLayer] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(markers[0]?.id || null);

  const filteredMarkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return markers.filter((m) => {
      const layerMatch = layer === 'all' || m.category === layer;
      const searchMatch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.region.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q);
      return layerMatch && searchMatch;
    });
  }, [markers, layer, search]);

  const selectedMarker = useMemo(
    () =>
      filteredMarkers.find((m) => m.id === selectedId) ||
      filteredMarkers[0] ||
      markers[0] ||
      null,
    [filteredMarkers, selectedId, markers]
  );

  const mapBounds = useMemo<CoordinateBounds | null>(() => {
    const coordinates = markers.filter((marker) =>
      Number.isFinite(marker.latitude) && Number.isFinite(marker.longitude)
    );
    if (coordinates.length === 0) return null;

    const latitudes = coordinates.map((marker) => marker.latitude);
    const longitudes = coordinates.map((marker) => marker.longitude);
    const latitudeMidpoint = (Math.min(...latitudes) + Math.max(...latitudes)) / 2;
    const longitudeMidpoint = (Math.min(...longitudes) + Math.max(...longitudes)) / 2;
    const latitudeSpan = Math.max(Math.max(...latitudes) - Math.min(...latitudes), 0.05);
    const longitudeSpan = Math.max(Math.max(...longitudes) - Math.min(...longitudes), 0.05);
    const latitudePadding = latitudeSpan * 0.08;
    const longitudePadding = longitudeSpan * 0.08;

    return {
      minLatitude: latitudeMidpoint - latitudeSpan / 2 - latitudePadding,
      maxLatitude: latitudeMidpoint + latitudeSpan / 2 + latitudePadding,
      minLongitude: longitudeMidpoint - longitudeSpan / 2 - longitudePadding,
      maxLongitude: longitudeMidpoint + longitudeSpan / 2 + longitudePadding,
    };
  }, [markers]);



  const linkedProject = useMemo(() => {
    if (!selectedMarker || !selectedMarker.id.startsWith('project-')) return null;
    const pid = Number(selectedMarker.id.replace('project-', ''));
    return projects.find((p) => p.id === pid) || null;
  }, [selectedMarker, projects]);



  return (
    <section className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#2592B1] mb-1">
            Geographic Intelligence
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Ethiopia Live Intelligence Map
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Only evidence-reviewed coordinates from KAKU’s shared database are plotted. The visible extent is derived from those records; no fixed national boundary or coordinate perimeter is drawn.
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter city, region, or project..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
        {LAYER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLayer(opt.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layer === opt.id
                ? 'bg-white text-[#084868] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              {filteredMarkers.length} evidence-reviewed locations
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums px-1.5">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset map zoom"
                onClick={() => setZoom(1)}
                className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="relative bg-[#F4F8FA] flex-1 min-h-[420px] overflow-auto">
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-full min-h-[420px] transition-transform duration-200 origin-center"
              style={{ transform: `scale(${zoom})` }}
              role="img"
              aria-label="Map of source-reviewed KAKU locations"
            >
              {/* Markers */}
              {filteredMarkers.map((marker) => {
                if (!mapBounds) return null;
                const [x, y] = project(marker.latitude, marker.longitude, mapBounds);
                const isSelected = selectedMarker?.id === marker.id;
                const fill = MARKER_COLOR[marker.category] || '#084868';
                return (
                  <g
                    key={marker.id}
                    transform={`translate(${x}, ${y})`}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(marker.id)}
                  >
                    {isSelected && (
                      <circle r={14} fill={fill} opacity={0.18} stroke={fill} strokeWidth="1.2" />
                    )}
                    <circle
                      r={isSelected ? 7.5 : 5.5}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                    />
                    <text
                      x={10}
                      y={4}
                      className={`text-[11px] font-sans select-none ${
                        isSelected ? 'fill-slate-950 font-semibold' : 'fill-slate-700 font-medium'
                      }`}
                    >
                      {marker.name.split('(')[0].trim().slice(0, 22)}
                    </text>
                  </g>
                );
              })}
            </svg>
            {filteredMarkers.length === 0 && (
              <div className="absolute inset-4 flex items-center justify-center">
                <div className="max-w-lg">
                  <EvidenceEmptyState
                    title={markers.length === 0 ? 'No reviewed coordinates have been collected yet' : 'No mapped locations match this filter'}
                    description={markers.length === 0
                      ? 'The map will plot a place only after its coordinates and geographic scope have traceable evidence and pass review. An empty map is not evidence that a place does not exist.'
                      : 'Clear the search or choose another map layer. Locations without reviewed coordinates remain off the map.'}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-100 bg-white flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#BB9445]" /> Development Project
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#084868]" /> Regional Capital / Hub
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2592B1]" /> Tourism & Heritage
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" /> Industrial Park
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          {selectedMarker ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <VerificationLabel status={selectedMarker.verificationStatus} />
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {selectedMarker.latitude.toFixed(4)}° N, {selectedMarker.longitude.toFixed(4)}° E
                </span>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-slate-900 font-editorial">
                  {selectedMarker.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedMarker.region} · {selectedMarker.status}
                </p>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{selectedMarker.summary}</p>

              {linkedProject && (
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Organization</span>
                      <span className="font-medium text-slate-900">
                        {linkedProject.responsibleOrg}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Last Verified</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {linkedProject.lastVerifiedAt}
                      </span>
                    </div>
                  </div>
                  {linkedProject.completionSummary && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <strong className="text-slate-800">Implementation Reality:</strong>{' '}
                      {linkedProject.completionSummary}
                    </p>
                  )}
                  {linkedProject.disputeNotes && (
                    <p className="text-xs text-amber-900 bg-amber-50/70 p-3 rounded-lg border border-amber-200/70">
                      <strong>Reporting & Context Note:</strong> {linkedProject.disputeNotes}
                    </p>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Source: {selectedMarker.sourceName}</span>
                {selectedMarker.sourceUrl ? (
                  <a
                    href={selectedMarker.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#084868] hover:text-[#2592B1]"
                  >
                    <span>Verify Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-slate-400">Source link unavailable</span>
                )}
              </div>
            </div>
          ) : (
            <div className="py-8">
              <EvidenceEmptyState
                title="No location selected"
                description={markers.length === 0
                  ? 'There are no evidence-reviewed map locations to inspect yet.'
                  : 'Choose a visible map point or clear the current filters to inspect a location.'}
              />
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500 mb-2">Quick jump to mapped points</p>
            <div className="max-h-36 overflow-y-auto divide-y divide-slate-100">
              {filteredMarkers.length === 0 ? (
                <p className="py-3 text-xs text-slate-500">No mapped locations in this view.</p>
              ) : filteredMarkers.slice(0, 8).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`w-full text-left py-2 px-2 text-xs flex items-center justify-between hover:bg-slate-50 rounded cursor-pointer ${
                    selectedMarker?.id === m.id ? 'font-semibold text-[#084868]' : 'text-slate-700'
                  }`}
                >
                  <span className="truncate pr-2">{m.name}</span>
                  <span className="text-slate-400 shrink-0">{m.region.split('/')[0]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
