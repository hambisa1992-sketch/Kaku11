import { apiFetch } from '../lib/api';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  MapPin,
  Phone,
  PlusCircle,
  Search,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import { VerificationLabel } from './VerificationLabel';
import { EvidenceEmptyState } from './EvidenceEmptyState';

interface BusinessCategory {
  id: string;
  label: string;
}

interface BusinessItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  region: string;
  zone?: string | null;
  woreda?: string | null;
  cityTown: string;
  address: string;
  latitude: number;
  longitude: number;
  summary: string;
  description: string;
  servicesOffered: string[];
  contactPhone: string;
  contactEmail?: string | null;
  websiteUrl?: string | null;
  socialLinks?: { telegram?: string; facebook?: string; linkedin?: string; whatsapp?: string } | null;
  operatingHours?: { days?: string; hours?: string } | null;
  pricingNote?: string | null;
  verificationTier: string;
  verificationStatus: string;
  licenseInfo?: { issuedBy?: string; licenseNumber?: string; validityDate?: string } | null;
  ratingProvenance?: { score?: number; reviewCount?: number; sampleNote?: string } | null;
  bookingOptions?: { directBookingUrl?: string; supportsInquiry?: boolean; whatsappNumber?: string; confirmationType?: string } | null;
  isSponsored: boolean;
  disclosureLabel?: string | null;
  sourceName?: string;
  lastVerifiedAt: string;
}

interface AiSearchResult {
  query: string;
  matchedCategory: string | null;
  locationKeyword: string;
  recommendations: Array<{
    business: BusinessItem;
    matchExplanation: string;
    provenanceNote: string;
  }>;
  editorialNeutralityNotice: string;
}

export function BusinessMarketplaceView() {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [query, setQuery] = useState<string>('');

  // AI Discovery Bar
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<AiSearchResult | null>(null);

  // Modals
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessItem | null>(null);
  const [registerModalOpen, setRegisterModalOpen] = useState<boolean>(false);
  const [inquiryOpen, setInquiryOpen] = useState<boolean>(false);
  const [inquirySubmitting, setInquirySubmitting] = useState<boolean>(false);
  const [inquiryResult, setInquiryResult] = useState<string | null>(null);
  const [inquiryForm, setInquiryForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    serviceRequested: '',
    datesOrTimeline: '',
    partySizeOrDetails: '',
    specialRequests: '',
  });

  const [registerSubmitting, setRegisterSubmitting] = useState<boolean>(false);
  const [registerResult, setRegisterResult] = useState<string | null>(null);
  const [registerForm, setRegisterForm] = useState({
    name: '',
    category: 'hotels_lodges',
    region: '',
    cityTown: '',
    address: '',
    summary: '',
    description: '',
    servicesOfferedString: '',
    contactPhone: '',
    contactEmail: '',
    websiteUrl: '',
    verificationTier: 'self_submitted',
  });

  const loadMarketplace = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (selectedRegion !== 'all') params.set('region', selectedRegion);
      if (query.trim()) params.set('q', query.trim());

      const res = await apiFetch(`/api/business-marketplace?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load business marketplace directory.');
      const data = (await res.json()) as { categories: BusinessCategory[]; businesses: BusinessItem[] };
      setCategories(data.categories || []);
      setBusinesses(data.businesses || []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load marketplace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarketplace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, selectedRegion]);

  useEffect(() => {
    const timer = setTimeout(loadMarketplace, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await apiFetch('/api/businesses/ai-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      if (res.ok) {
        setAiResult(await res.json());
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBusiness) return;
    setInquirySubmitting(true);
    setInquiryResult(null);
    try {
      const res = await apiFetch(`/api/businesses/${selectedBusiness.id}/inquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inquiryForm),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setInquiryResult(json.error || 'Inquiry submission failed.');
        return;
      }
      setInquiryResult(json.message || 'Inquiry successfully routed.');
      setInquiryForm({
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        serviceRequested: '',
        datesOrTimeline: '',
        partySizeOrDetails: '',
        specialRequests: '',
      });
    } catch {
      setInquiryResult('Network error submitting inquiry.');
    } finally {
      setInquirySubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterSubmitting(true);
    setRegisterResult(null);
    try {
      const services = registerForm.servicesOfferedString
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiFetch('/api/businesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...registerForm,
          servicesOffered: services,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setRegisterResult(json.error || 'Registration failed.');
        return;
      }
      setRegisterResult(json.message || 'Business successfully registered.');
      await loadMarketplace();
      setRegisterForm({
        name: '',
        category: 'hotels_lodges',
        region: '',
        cityTown: '',
        address: '',
        summary: '',
        description: '',
        servicesOfferedString: '',
        contactPhone: '',
        contactEmail: '',
        websiteUrl: '',
        verificationTier: 'self_submitted',
      });
    } catch {
      setRegisterResult('Network error registering business.');
    } finally {
      setRegisterSubmitting(false);
    }
  };

  const availableRegions = useMemo(() => {
    const set = new Set<string>();
    for (const b of businesses) {
      if (b.region) set.add(b.region);
    }
    return ['all', ...Array.from(set).sort()];
  }, [businesses]);

  return (
    <section className="space-y-10">
      {/* Editorial Header & AI Natural Language Discovery */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-[#BB9445]">
              Commercial & Services Discovery Engine
            </p>
            <h1 className="text-2xl sm:text-4xl font-semibold text-slate-900 font-editorial mt-1">
              KAKU Ethiopia Business & Services Marketplace
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
              Discover 17 verified Ethiopian business categories—from hotels, restaurants, and tour operators
              to construction, technology, healthcare, and manufacturing. Ask natural-language questions or
              browse structured profiles with provenance badges.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setRegisterResult(null);
              setRegisterModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#084868] text-white text-xs font-semibold rounded-lg hover:bg-[#06364F] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Register / Claim Business Profile</span>
          </button>
        </div>

        {/* AI Natural Language Business Discovery Bar */}
        <form onSubmit={handleAiSearch} className="bg-[#F8FAFB] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#084868]">
            <Sparkles className="w-4 h-4 text-[#BB9445]" />
            <span>Ask KAKU AI Business Discovery</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Describe the type of verified business or supplier you need, and any location stated in your request..."
                className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
              />
            </div>
            <button
              type="submit"
              disabled={aiLoading}
              className="px-5 py-2.5 bg-[#084868] text-white text-xs font-semibold rounded-lg hover:bg-[#06364F] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {aiLoading ? 'Analyzing...' : 'Discover with AI'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 pt-1">
            <span className="font-medium text-slate-700">Try asking:</span>
            {[
              'Find evidence-reviewed providers in a selected category',
              'Compare available suppliers using their published records',
              'Search for services in a location present in the directory',
            ].map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setAiPrompt(q);
                }}
                className="hover:text-[#084868] underline cursor-pointer"
              >
                "{q}"
              </button>
            ))}
          </div>
        </form>

        {/* AI Search Results Panel */}
        {aiResult && (
          <div className="bg-white border-2 border-[#2592B1]/40 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold text-[#2592B1] uppercase tracking-wider">
                  AI Discovery Synthesis · Query: "{aiResult.query}"
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Filtered by category: {aiResult.matchedCategory || 'General'}, Location: {aiResult.locationKeyword}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAiResult(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {aiResult.recommendations.map((rec, i) => (
                <div key={i} className="p-4 bg-[#F8FAFB] border border-slate-200 rounded-lg space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#084868]">{rec.business.name}</span>
                    <span className="font-mono tabular-nums text-slate-500">{rec.business.cityTown}, {rec.business.region}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed font-medium">{rec.matchExplanation}</p>
                  <p className="text-[11px] text-slate-500">{rec.provenanceNote}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setAiResult(null);
                      setSelectedBusiness(rec.business);
                    }}
                    className="text-xs font-semibold text-[#084868] hover:text-[#2592B1] cursor-pointer"
                  >
                    View Full Profile & Booking Options →
                  </button>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-100">
              {aiResult.editorialNeutralityNotice}
            </p>
          </div>
        )}
      </div>

      {/* Category & Region Filter Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-white text-[#084868] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Categories (17)
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-white text-[#084868] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search business name, city, service..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
              />
            </div>

            {availableRegions.length > 2 && (
              <select
                aria-label="Filter by region"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#084868]"
              >
                {availableRegions.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg === 'all' ? 'All Regions' : reg}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Business Directory Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 bg-white border border-slate-200 rounded-xl p-6 animate-pulse" />
            ))}
          </div>
        ) : businesses.length === 0 ? (
          <div className="py-2">
            <EvidenceEmptyState
              title={selectedCategory === 'all' && selectedRegion === 'all' && !query.trim() ? 'No source-reviewed business listings are available yet' : 'No businesses match these filters'}
              description={selectedCategory === 'all' && selectedRegion === 'all' && !query.trim()
                ? 'Business profiles are shown only after their identity, location and relevant verification evidence have been reviewed. New registrations remain pending review and are not presented as verified suppliers.'
                : 'Try another category, region or search term. Pending or unsupported listings are not promoted into public discovery.'}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {businesses.map((biz) => (
              <article
                key={biz.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-[#2592B1] transition-colors relative"
              >
                {biz.isSponsored && (
                  <span className="absolute top-4 right-4 text-[10px] font-semibold bg-[#BB9445]/15 text-[#BB9445] px-2 py-0.5 rounded-full">
                    Featured Partner
                  </span>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold uppercase tracking-wide text-[#084868]">
                      {categories.find((c) => c.id === biz.category)?.label.split(',')[0] || biz.category}
                    </span>
                    <VerificationLabel status={biz.verificationStatus} />
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 font-editorial leading-snug">
                      <button
                        type="button"
                        onClick={() => setSelectedBusiness(biz)}
                        className="text-left hover:text-[#084868] cursor-pointer"
                      >
                        {biz.name}
                      </button>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {biz.cityTown}, {biz.region} · Verified Tier:{' '}
                      <strong className="text-slate-700 capitalize">{biz.verificationTier.replace('_', ' ')}</strong>
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {biz.summary}
                  </p>

                  {biz.ratingProvenance && biz.ratingProvenance.score && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{biz.ratingProvenance.score}</span>
                      <span className="text-slate-400 font-normal">
                        ({biz.ratingProvenance.reviewCount || 0} reviews)
                      </span>
                    </div>
                  )}

                  {biz.pricingNote && (
                    <p className="text-xs font-mono tabular-nums text-[#084868] bg-[#F8FAFB] p-2 rounded border border-slate-100">
                      {biz.pricingNote}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-mono">{biz.contactPhone}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedBusiness(biz)}
                    className="font-semibold text-[#084868] hover:text-[#2592B1] cursor-pointer whitespace-nowrap"
                  >
                    View Profile & Booking →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Business Profile Detail Modal */}
      {selectedBusiness && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-[#084868] uppercase tracking-wide">
                    {selectedBusiness.category.replace(/_/g, ' ')}
                  </span>
                  <span>·</span>
                  <VerificationLabel status={selectedBusiness.verificationStatus} />
                  <span>·</span>
                  <span className="capitalize">{selectedBusiness.verificationTier.replace('_', ' ')}</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">Verified {selectedBusiness.lastVerifiedAt}</span>
                </div>
                <h3 className="text-2xl font-semibold text-slate-900 font-editorial">
                  {selectedBusiness.name}
                </h3>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#2592B1]" />
                  <span>{selectedBusiness.address}, {selectedBusiness.cityTown}, {selectedBusiness.region}</span>
                </p>
              </div>

              <button
                type="button"
                aria-label="Close profile"
                onClick={() => setSelectedBusiness(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-700">
              <p className="text-base font-medium text-slate-900 leading-relaxed">
                {selectedBusiness.summary}
              </p>
              <p className="leading-relaxed whitespace-pre-line text-xs sm:text-sm">
                {selectedBusiness.description}
              </p>

              {selectedBusiness.servicesOffered.length > 0 && (
                <div className="bg-[#F8FAFB] border border-slate-200 rounded-lg p-4 space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Services & Offerings
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedBusiness.servicesOffered.map((svc, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700"
                      >
                        {svc}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {selectedBusiness.operatingHours && (
                  <div className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                    <strong className="text-slate-900 block">Operating Hours</strong>
                    <p className="text-slate-600">
                      {selectedBusiness.operatingHours.days || 'Mon - Sun'} · {selectedBusiness.operatingHours.hours || 'Standard Hours'}
                    </p>
                  </div>
                )}

                {selectedBusiness.pricingNote && (
                  <div className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                    <strong className="text-slate-900 block">Pricing & Tariff Note</strong>
                    <p className="font-mono text-[#084868]">{selectedBusiness.pricingNote}</p>
                  </div>
                )}
              </div>

              {selectedBusiness.licenseInfo && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 text-xs text-emerald-950 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold">Official Registration & License Evidence</strong>
                    <p className="mt-0.5">
                      Issued by {selectedBusiness.licenseInfo.issuedBy} (License #{selectedBusiness.licenseInfo.licenseNumber}, Valid until {selectedBusiness.licenseInfo.validityDate}).
                    </p>
                  </div>
                </div>
              )}

              {/* Booking & Inquiry Options */}
              <div className="border-t border-slate-100 pt-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Flexible Booking & Reservation Integration
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Confirmation source: <strong className="text-[#084868] capitalize">{(selectedBusiness.bookingOptions?.confirmationType || 'business_direct').replace('_', ' ')}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedBusiness.bookingOptions?.directBookingUrl && (
                      <a
                        href={selectedBusiness.bookingOptions.directBookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#084868] text-white text-xs font-semibold rounded-lg hover:bg-[#06364F]"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Official Booking Link</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {selectedBusiness.bookingOptions?.whatsappNumber && (
                      <a
                        href={`https://wa.me/${selectedBusiness.bookingOptions.whatsappNumber.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>WhatsApp Contact</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setInquiryOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#084868] text-[#084868] text-xs font-semibold rounded-lg hover:bg-[#084868] hover:text-white transition-colors cursor-pointer"
                    >
                      <span>Request Quotation / Inquiry</span>
                    </button>
                  </div>
                </div>

                {inquiryOpen && (
                  <form onSubmit={handleInquirySubmit} className="bg-[#F8FAFB] border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>Send Direct Reservation / Quotation Inquiry</span>
                      <button type="button" onClick={() => setInquiryOpen(false)} className="text-slate-400 hover:text-slate-700">
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {inquiryResult && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded">
                        {inquiryResult}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        type="text"
                        placeholder="Your Full Name"
                        value={inquiryForm.customerName}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, customerName: e.target.value })}
                        className="px-3 py-2 bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        required
                        type="email"
                        placeholder="Email Address"
                        value={inquiryForm.customerEmail}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, customerEmail: e.target.value })}
                        className="px-3 py-2 bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        type="text"
                        placeholder="Phone Number (e.g., +251 9...)"
                        value={inquiryForm.customerPhone}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, customerPhone: e.target.value })}
                        className="px-3 py-2 bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        required
                        type="text"
                        placeholder="Service / Room / Dates (e.g. Dec 10-15)"
                        value={inquiryForm.datesOrTimeline}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, datesOrTimeline: e.target.value })}
                        className="px-3 py-2 bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <input
                      required
                      type="text"
                      placeholder="Service Requested (e.g. Deluxe Room / 4x4 Rental / Table for 4)"
                      value={inquiryForm.serviceRequested}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, serviceRequested: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
                    />
                    <textarea
                      rows={2}
                      placeholder="Special requests or party size details..."
                      value={inquiryForm.specialRequests}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, specialRequests: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
                    />
                    <button
                      type="submit"
                      disabled={inquirySubmitting}
                      className="w-full py-2 bg-[#084868] text-white font-semibold rounded-lg hover:bg-[#06364F] cursor-pointer"
                    >
                      {inquirySubmitting ? 'Routing Inquiry...' : 'Submit Inquiry to Business'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Primary Contact: {selectedBusiness.contactPhone} {selectedBusiness.contactEmail ? `· ${selectedBusiness.contactEmail}` : ''}</span>
              <span className="font-mono">Attribution: {selectedBusiness.sourceName}</span>
            </div>
          </div>
        </div>
      )}

      {/* Register / Claim Business Modal */}
      {registerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#2592B1]">
                  Business Marketplace Registration
                </p>
                <h3 className="text-xl font-semibold text-slate-900 font-editorial mt-0.5">
                  Register or Claim Your Business Profile
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  List your business in KAKU Ethiopia's verified marketplace. Free basic tier includes public
                  search indexing and inquiry routing.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close registration form"
                onClick={() => setRegisterModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {registerResult && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg text-xs">
                {registerResult}
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Business Name</span>
                  <input
                    required
                    type="text"
                    placeholder="Official Enterprise Name"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Category (17 Sectors)</span>
                  <select
                    value={registerForm.category}
                    onChange={(e) => setRegisterForm({ ...registerForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Region</span>
                  <input
                    required
                    type="text"
                    placeholder="Enter the region stated in your business evidence"
                    value={registerForm.region}
                    onChange={(e) => setRegisterForm({ ...registerForm, region: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">City / Town</span>
                  <input
                    required
                    type="text"
                    placeholder="Enter the city or town stated in your business evidence"
                    value={registerForm.cityTown}
                    onChange={(e) => setRegisterForm({ ...registerForm, cityTown: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="font-medium text-slate-700">Street Address</span>
                <input
                  required
                  type="text"
                  placeholder="e.g., Bole Road near Mega Building"
                  value={registerForm.address}
                  onChange={(e) => setRegisterForm({ ...registerForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </label>

              <label className="space-y-1 block">
                <span className="font-medium text-slate-700">Short Summary (max 400 chars)</span>
                <textarea
                  required
                  rows={2}
                  placeholder="Concise overview of your services..."
                  value={registerForm.summary}
                  onChange={(e) => setRegisterForm({ ...registerForm, summary: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </label>

              <label className="space-y-1 block">
                <span className="font-medium text-slate-700">Detailed Description</span>
                <textarea
                  required
                  rows={3}
                  placeholder="Full description of operations, specialties, and value proposition..."
                  value={registerForm.description}
                  onChange={(e) => setRegisterForm({ ...registerForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </label>

              <label className="space-y-1 block">
                <span className="font-medium text-slate-700">Services Offered (comma separated)</span>
                <input
                  type="text"
                  placeholder="e.g. Conference Hall, Airport Shuttle, Free Wi-Fi"
                  value={registerForm.servicesOfferedString}
                  onChange={(e) => setRegisterForm({ ...registerForm, servicesOfferedString: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Contact Phone</span>
                  <input
                    required
                    type="text"
                    placeholder="+251 11..."
                    value={registerForm.contactPhone}
                    onChange={(e) => setRegisterForm({ ...registerForm, contactPhone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Contact Email</span>
                  <input
                    type="email"
                    placeholder="contact@business.et"
                    value={registerForm.contactEmail}
                    onChange={(e) => setRegisterForm({ ...registerForm, contactEmail: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Website URL (Optional)</span>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={registerForm.websiteUrl}
                    onChange={(e) => setRegisterForm({ ...registerForm, websiteUrl: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-slate-700">Verification Tier</span>
                  <select
                    value={registerForm.verificationTier}
                    onChange={(e) => setRegisterForm({ ...registerForm, verificationTier: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="self_submitted">Self Submitted Profile</option>
                    <option value="identity_verified">Identity Verified</option>
                    <option value="service_verified">Service Verified</option>
                  </select>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRegisterModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={registerSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#084868] text-white font-semibold rounded-lg hover:bg-[#06364F] disabled:opacity-50 cursor-pointer"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>{registerSubmitting ? 'Registering...' : 'Submit Business Listing'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
