import { useMemo, useState } from 'react';
import { ExternalLink, MapPin, Minus, Plus, RotateCcw, Search } from 'lucide-react';
import { MapMarkerItem, NationalProjectItem } from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';

interface EthiopiaMapProps {
  markers: MapMarkerItem[];
  projects: NationalProjectItem[];
}

// Geographic bounding box for Ethiopia (calibrated equirectangular projection around 9°N)
const LNG_MIN = 32.8;
const LNG_MAX = 48.2;
const LAT_MIN = 3.2;
const LAT_MAX = 15.0;
const SVG_W = 860;
const SVG_H = 620;

function project(lat: number, lng: number): [number, number] {
  const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (SVG_W - 80) + 40;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (SVG_H - 80) + 40;
  return [x, y];
}

// Calibrated simplified national perimeter polygon of Ethiopia from real lat/lng waypoints
const ETHIOPIA_OUTLINE_COORDS: Array<[number, number]> = [
  [14.88, 37.9],
  [14.55, 39.2],
  [13.6, 40.3],
  [12.7, 41.3],
  [12.4, 42.3],
  [11.7, 41.9],
  [11.0, 42.95],
  [10.0, 43.3],
  [8.98, 44.0],
  [8.0, 48.0],
  [6.7, 47.2],
  [5.0, 45.1],
  [4.2, 41.9],
  [3.9, 40.9],
  [3.5, 39.0],
  [4.4, 36.1],
  [4.6, 35.4],
  [5.4, 34.4],
  [6.3, 34.1],
  [7.7, 33.1],
  [8.4, 33.0],
  [9.4, 34.1],
  [10.7, 34.6],
  [11.3, 35.0],
  [12.7, 36.0],
  [13.8, 36.5],
  [14.5, 36.6],
  [14.88, 37.9],
];

// Major verified transport & logistics corridors
const CORRIDORS: Array<{ name: string; points: Array<[number, number]>; type: string }> = [
  {
    name: 'Addis Ababa–Djibouti Railway Corridor',
    type: 'railway',
    points: [
      [8.9806, 38.7578],
      [8.54, 39.27],
      [9.5931, 41.8661],
      [11.0, 42.9],
    ],
  },
  {
    name: 'Modjo–Hawassa Expressway Spine',
    type: 'road',
    points: [
      [8.5867, 39.1211],
      [7.9267, 38.7167],
      [7.0621, 38.4763],
    ],
  },
];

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

  const linkedProject = useMemo(() => {
    if (!selectedMarker || !selectedMarker.id.startsWith('project-')) return null;
    const pid = Number(selectedMarker.id.replace('project-', ''));
    return projects.find((p) => p.id === pid) || null;
  }, [selectedMarker, projects]);

  const outlinePath = useMemo(() => {
    return (
      ETHIOPIA_OUTLINE_COORDS.map(([lat, lng], idx) => {
        const [x, y] = project(lat, lng);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      }).join(' ') + ' Z'
    );
  }, []);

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
            Verified coordinates for regional capitals, UNESCO destinations, industrial parks,
            agricultural zones, and national development corridors.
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
              {filteredMarkers.length} verified locations · 3.2°N–15.0°N, 32.8°E–48.2°E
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
              aria-label="Interactive Intelligence Map of Ethiopia"
            >
              {/* Subtle latitude/longitude graticule */}
              {[5, 7, 9, 11, 13].map((lat) => {
                const [, y] = project(lat, LNG_MIN);
                return (
                  <g key={`lat-${lat}`}>
                    <line
                      x1={40}
                      y1={y}
                      x2={SVG_W - 40}
                      y2={y}
                      stroke="#CBD5E1"
                      strokeDasharray="3 4"
                      strokeWidth="0.7"
                    />
                    <text x={10} y={y + 4} className="fill-slate-400 text-[10px] font-mono">
                      {lat}°N
                    </text>
                  </g>
                );
              })}
              {[35, 38, 41, 44, 47].map((lng) => {
                const [x] = project(LAT_MIN, lng);
                return (
                  <g key={`lng-${lng}`}>
                    <line
                      x1={x}
                      y1={40}
                      x2={x}
                      y2={SVG_H - 40}
                      stroke="#CBD5E1"
                      strokeDasharray="3 4"
                      strokeWidth="0.7"
                    />
                    <text x={x - 12} y={SVG_H - 18} className="fill-slate-400 text-[10px] font-mono">
                      {lng}°E
                    </text>
                  </g>
                );
              })}

              {/* Ethiopia territory perimeter */}
              <path
                d={outlinePath}
                fill="#FFFFFF"
                stroke="#084868"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />

              {/* Major verified corridors */}
              {CORRIDORS.map((corridor) => {
                const d = corridor.points
                  .map(([lat, lng], idx) => {
                    const [x, y] = project(lat, lng);
                    return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <path
                    key={corridor.name}
                    d={d}
                    fill="none"
                    stroke={corridor.type === 'railway' ? '#BB9445' : '#2592B1'}
                    strokeWidth="2.2"
                    strokeDasharray={corridor.type === 'railway' ? '6 4' : undefined}
                    opacity={0.75}
                  />
                );
              })}

              {/* Markers */}
              {filteredMarkers.map((marker) => {
                const [x, y] = project(marker.latitude, marker.longitude);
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
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-[#BB9445]" /> Addis–Djibouti Rail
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
            <div className="py-12 text-center text-sm text-slate-500">
              <MapPin className="w-5 h-5 mx-auto mb-2 text-slate-400" />
              Select any point on the Ethiopia map to inspect verified details.
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500 mb-2">Quick jump to mapped points</p>
            <div className="max-h-36 overflow-y-auto divide-y divide-slate-100">
              {filteredMarkers.slice(0, 8).map((m) => (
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
