import { apiFetch } from '../lib/api';
import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  FileText, 
  TrendingUp, 
  Compass, 
  Layers, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  Send, 
  ExternalLink, 
  Building2, 
  MapPin, 
  DollarSign, 
  Award,
  BarChart3,
  Check,
  Plane,
  Briefcase,
  Users,
  Flag,
  Globe2,
  BookOpen,
  ArrowRight,
  Clock,
  Phone,
  Mail,
  FileCheck
} from 'lucide-react';
import { OpportunityGraphPayload } from '../types/kaku';

export function MarketplaceIntelligenceHub() {
  const [activeTab, setActiveTab] = useState<
    'market' | 'radar' | 'rfq' | 'copilot' | 'travel' | 'trust' | 'contribute' | 'coverage' | 'matrix'
  >('market');
  
  // Data states
  const [matrix, setMatrix] = useState<any[]>([]);
  const [prices, setPrices] = useState<any[]>([]);
  const [marketWarning, setMarketWarning] = useState<string>('');
  const [marketCategoryFilter, setMarketCategoryFilter] = useState<string>('all');
  const [leads, setLeads] = useState<any[]>([]);
  const [opportunityGraph, setOpportunityGraph] = useState<OpportunityGraphPayload | null>(null);
  const [rfqs, setRfqs] = useState<any[]>([]);
  const [coverageData, setCoverageData] = useState<any>(null);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [contributions, setContributions] = useState<any[]>([]);
  const [destinationsData, setDestinationsData] = useState<any>(null);
  const [businessOptions, setBusinessOptions] = useState<any[]>([]);

  // Business Copilot state
  const [copilotBizId, setCopilotBizId] = useState<number>(0);
  const [copilotData, setCopilotData] = useState<any>(null);
  const [newLeadForm, setNewLeadForm] = useState({
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    serviceRequested: '',
    estimatedValue: '',
    notes: ''
  });
  const [showLeadModal, setShowLeadModal] = useState(false);

  // Travel Companion state
  const [travelDays, setTravelDays] = useState<number>(5);
  const [travelProfile, setTravelProfile] = useState<'culture_nature' | 'adventure' | 'heritage' | 'business_leisure'>('culture_nature');
  const [generatedItinerary, setGeneratedItinerary] = useState<any>(null);
  const [generatingTravel, setGeneratingTravel] = useState(false);

  // Trust & Verification dimensions state
  const [selectedBizId, setSelectedBizId] = useState<number>(0);
  const [dimensions, setDimensions] = useState<any[]>([]);
  const [showFraudModal, setShowFraudModal] = useState(false);
  const [showAppealModal, setShowAppealModal] = useState(false);
  const [fraudForm, setFraudForm] = useState({
    targetType: 'business' as const,
    targetId: '',
    reportType: 'suspicious_listing' as const,
    reporterEmail: '',
    reporterPhone: '',
    description: '',
    evidenceUrl: ''
  });
  const [appealForm, setAppealForm] = useState({
    businessId: 0,
    appealReason: '',
    justification: ''
  });

  // Open Knowledge Submission state
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [contributeForm, setContributeForm] = useState({
    submissionType: 'research_paper' as const,
    domain: 'agriculture',
    region: '',
    title: '',
    organizationName: '',
    summary: '',
    sourceUrl: '',
    sourcePublisher: '',
    sourcePublishedAt: '',
    geographicScope: '',
    submitterName: '',
    submitterEmail: '',
    contributorRole: 'Academic Researcher',
    contentRightsNotice: 'Standard Academic Fair-Use Attribution'
  });

  // RFQ Creation state
  const [showRfqModal, setShowRfqModal] = useState(false);
  const [rfqForm, setRfqForm] = useState({
    buyerName: '',
    buyerEmail: '',
    buyerPhone: '',
    category: 'Construction & Materials',
    title: '',
    requirements: '',
    deliveryLocation: '',
    deadline: '',
    budget: ''
  });

  // Global UI feedback state
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchActiveData();
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    apiFetch('/api/business-marketplace')
      .then((response) => response.ok ? response.json() : { businesses: [] })
      .then((data) => {
        if (!active) return;
        const verifiedBusinesses = data.businesses || [];
        setBusinessOptions(verifiedBusinesses);
        if (verifiedBusinesses.length > 0) {
          setCopilotBizId((current) => current || verifiedBusinesses[0].id);
          setSelectedBizId((current) => current || verifiedBusinesses[0].id);
          setAppealForm((current) => ({ ...current, businessId: current.businessId || verifiedBusinesses[0].id }));
        }
      })
      .catch(() => {
        if (active) setBusinessOptions([]);
      });
    return () => { active = false; };
  }, []);

  const fetchActiveData = async () => {
    try {
      if (activeTab === 'market') {
        const res = await apiFetch('/api/market-intelligence');
        const data = await res.json();
        setPrices(data.prices || []);
        setMarketWarning(data.nationalAverageWarning || '');
      } else if (activeTab === 'radar') {
        const [radarRes, graphRes] = await Promise.all([
          apiFetch('/api/opportunity-radar'),
          apiFetch('/api/opportunity-graph'),
        ]);
        if (radarRes.ok) {
          const data = await radarRes.json();
          setLeads(data.leads || []);
        }
        if (graphRes.ok) {
          setOpportunityGraph(await graphRes.json());
        }
      } else if (activeTab === 'rfq') {
        const res = await apiFetch('/api/rfqs');
        const data = await res.json();
        setRfqs(data.rfqs || []);
      } else if (activeTab === 'copilot') {
        loadCopilotData(copilotBizId);
      } else if (activeTab === 'travel') {
        const res = await apiFetch('/api/travel/destinations');
        const data = await res.json();
        setDestinationsData(data);
      } else if (activeTab === 'trust') {
        loadVerificationDimensions(selectedBizId);
      } else if (activeTab === 'contribute') {
        const res = await apiFetch('/api/knowledge-contributions');
        const data = await res.json();
        setContributions(data.contributions || []);
      } else if (activeTab === 'coverage') {
        const [covRes, payRes] = await Promise.all([
          apiFetch('/api/coverage/analytics'),
          apiFetch('/api/coverage/payment-providers')
        ]);
        if (covRes.ok) setCoverageData((await covRes.json()).analytics);
        if (payRes.ok) setPaymentData(await payRes.json());
      } else if (activeTab === 'matrix') {
        const res = await apiFetch('/api/competitive-matrix');
        const data = await res.json();
        setMatrix(data.matrix || []);
      }
    } catch (err) {
      if (!(err instanceof Error) || !err.message.includes('isolated from the production API')) console.error('Failed to load tab data:', err);
    }
  };

  const loadCopilotData = async (bizId: number) => {
    if (!bizId) { setCopilotData(null); return; }
    try {
      const res = await apiFetch(`/api/businesses/${bizId}/workspace`);
      if (res.ok) {
        setCopilotData(await res.json());
      }
    } catch (err) {
      console.error('Failed to load copilot workspace:', err);
    }
  };

  const loadVerificationDimensions = async (bizId: number) => {
    if (!bizId) { setDimensions([]); return; }
    try {
      const res = await apiFetch(`/api/businesses/${bizId}/dimensions`);
      if (res.ok) {
        const data = await res.json();
        setDimensions(data.dimensions || []);
      }
    } catch (err) {
      console.error('Failed to load verification dimensions:', err);
    }
  };

  const handleGenerateItinerary = async () => {
    setGeneratingTravel(true);
    try {
      const res = await apiFetch('/api/travel/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          days: travelDays,
          profile: travelProfile,
          regionsOfInterest: Array.from(new Set((destinationsData?.destinations || []).map((destination: any) => destination.region).filter(Boolean)))
        })
      });
      if (res.ok) {
        setGeneratedItinerary(await res.json());
      }
    } catch (err) {
      console.error('Itinerary generation failed:', err);
    } finally {
      setGeneratingTravel(false);
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch(`/api/businesses/${copilotBizId}/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLeadForm)
      });
      if (res.ok) {
        setSuccessMsg('New business lead registered in Copilot pipeline!');
        setShowLeadModal(false);
        setNewLeadForm({
          contactName: '',
          contactEmail: '',
          contactPhone: '',
          serviceRequested: '',
          estimatedValue: '',
          notes: ''
        });
        loadCopilotData(copilotBizId);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateLeadStage = async (leadId: number, stage: any) => {
    try {
      const res = await apiFetch(`/api/business-leads/${leadId}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage, note: `Stage transitioned to ${stage}`, actor: 'Manager' })
      });
      if (res.ok) {
        loadCopilotData(copilotBizId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/rfqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rfqForm)
      });
      if (res.ok) {
        setSuccessMsg('RFQ successfully published to KAKU Request Network & matched with eligible suppliers!');
        setShowRfqModal(false);
        setRfqForm({
          buyerName: '',
          buyerEmail: '',
          buyerPhone: '',
          category: 'Construction & Materials',
          title: '',
          requirements: '',
          deliveryLocation: '',
          deadline: '',
          budget: ''
        });
        fetchActiveData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFraudSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/fraud-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fraudForm)
      });
      if (res.ok) {
        setSuccessMsg('Report submitted to KAKU Trust & Safety Desk for immediate audit review.');
        setShowFraudModal(false);
        setFraudForm({
          targetType: 'business',
          targetId: '1',
          reportType: 'suspicious_listing',
          reporterEmail: '',
          reporterPhone: '',
          description: '',
          evidenceUrl: ''
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAppealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/business-appeals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: selectedBizId,
          appealReason: appealForm.appealReason,
          justification: appealForm.justification
        })
      });
      if (res.ok) {
        setSuccessMsg('Business appeal submitted with supporting documentation for review.');
        setShowAppealModal(false);
        setAppealForm({ businessId: selectedBizId, appealReason: '', justification: '' });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleContributeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/knowledge-contributions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contributeForm)
      });
      if (res.ok) {
        setSuccessMsg('Contribution received and entered into KAKU editorial validation queue!');
        setShowContributeModal(false);
        setContributeForm({
          submissionType: 'research_paper',
          domain: 'agriculture',
          region: '',
          title: '',
          organizationName: '',
          summary: '',
          sourceUrl: '',
          sourcePublisher: '',
          sourcePublishedAt: '',
          geographicScope: '',
          submitterName: '',
          submitterEmail: '',
          contributorRole: 'Academic Researcher',
          contentRightsNotice: 'Standard Academic Fair-Use Attribution'
        });
        fetchActiveData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-cyan-950 text-white rounded-3xl p-8 shadow-2xl border border-emerald-700/40">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-4 h-4" /> KAKU Phase 3C Trust, Marketplace & Opportunity Network
            </div>
            <h1 style={{ color: "#FFFFFF" }} className="text-3xl md:text-5xl font-extrabold tracking-tight !text-white">
              Ethiopia Intelligence & Opportunity Network
            </h1>
            <p className="text-emerald-100/90 mt-2 max-w-3xl text-sm md:text-base leading-relaxed">
              An evidence-led workspace for reviewed business profiles, source-attributed market observations, cross-domain opportunity research, travel planning and structured procurement.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setShowRfqModal(true)}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-lg transition flex items-center gap-2 text-sm"
            >
              <Send className="w-4 h-4" /> Submit RFQ
            </button>
            <button
              onClick={() => setShowContributeModal(true)}
              className="px-5 py-2.5 bg-teal-700 hover:bg-teal-600 text-white font-bold rounded-xl shadow-lg transition flex items-center gap-2 text-sm border border-teal-500/50"
            >
              <BookOpen className="w-4 h-4" /> Contribute Knowledge
            </button>
          </div>
        </div>

        {/* Navigation Tabs Strip */}
        <div className="flex flex-wrap gap-2 mt-8 border-t border-emerald-800/60 pt-6">
          {[
            { id: 'market', label: 'Market Intelligence', icon: TrendingUp },
            { id: 'radar', label: 'Opportunity Radar', icon: Compass },
            { id: 'rfq', label: 'Request Network (RFQs)', icon: FileText },
            { id: 'copilot', label: 'Business Copilot', icon: Briefcase },
            { id: 'travel', label: 'Travel Companion', icon: Plane },
            { id: 'trust', label: 'Trust & Verification', icon: ShieldCheck },
            { id: 'contribute', label: 'Open Knowledge', icon: BookOpen },
            { id: 'coverage', label: 'Coverage & Payments', icon: Globe2 },
            { id: 'matrix', label: 'Competitive Matrix', icon: Layers },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl font-medium text-xs md:text-sm transition-all flex items-center gap-2 ${
                  active 
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-md' 
                    : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-800/50 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-xl text-emerald-800 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
            <span className="font-medium text-sm">{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-700 hover:text-emerald-900 font-bold text-lg">×</button>
        </div>
      )}

      {/* 1. Live Market Intelligence */}
      {activeTab === 'market' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Market & Cost-of-Living Intelligence</h2>
              <p className="text-slate-600 text-sm mt-1">
                Strictly distinguishing official statistics, wholesale quotes, supplier submissions, and macro projections with collection method, sample size, and geographic scope.
              </p>
            </div>
            <select
              aria-label="Filter market indicators by category"
              value={marketCategoryFilter}
              onChange={(e) => setMarketCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
            >
              <option value="all">All Market Categories</option>
              {Array.from(new Set(prices.map((p) => p.category))).map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Scope & National Average Guardrail: </strong>
              {marketWarning || 'Single-market, corridor, and distributor-quoted prices reflect localized observations and MUST NOT be presented as representative national averages.'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {prices
              .filter((p) => marketCategoryFilter === 'all' || p.category === marketCategoryFilter)
              .map((p) => (
              <div key={p.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                        {p.category}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          p.isRepresentativeNationalAverage
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                        }`}
                      >
                        {p.isRepresentativeNationalAverage ? 'National Macro Reference' : 'Localized Scope · Not National Avg'}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-2">{p.itemName}</h3>
                    <div className="flex items-center gap-2 text-slate-500 text-xs mt-1">
                      <MapPin className="w-3.5 h-3.5" /> {p.region}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                      {p.priceValue?.toLocaleString()} <span className="text-xs font-normal text-slate-500">{p.currency}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">per {p.unit}</div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium text-slate-700">Source Classification:</span>
                    <span className="capitalize font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                      {p.sourceType?.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="font-medium text-slate-700">Observed Date:</span>
                    <span className="font-mono tabular-nums">{p.observedDate}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="font-medium text-slate-700">Publisher / Registry:</span>
                    <span className="truncate max-w-[240px]" title={p.sourceName}>{p.sourceName}</span>
                  </div>
                  {p.collectionMethod && (
                    <div className="flex justify-between gap-2">
                      <span className="font-medium text-slate-700 shrink-0">Collection Method:</span>
                      <span className="text-right text-slate-700">{p.collectionMethod}</span>
                    </div>
                  )}
                  {p.sampleSize && (
                    <div className="flex justify-between gap-2">
                      <span className="font-medium text-slate-700 shrink-0">Sample Scope:</span>
                      <span className="text-right text-slate-700">{p.sampleSize}</span>
                    </div>
                  )}
                  <p className="text-slate-600 italic mt-2 bg-slate-50 p-3 rounded-xl border border-slate-200/60 leading-relaxed">
                    "{p.evidenceNotes}"
                  </p>
                  {p.regionalComparisonNote && (
                    <p className="text-[11px] text-slate-600 bg-slate-50/70 px-3 py-2 rounded-lg border border-slate-200/60">
                      <strong>Regional Variance:</strong> {p.regionalComparisonNote}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Opportunity Radar */}
      {activeTab === 'radar' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Ethiopia Opportunity Graph & Cross-Domain Intelligence</h2>
            <p className="text-slate-600 text-sm mt-1">
              Connects national challenges, natural & economic assets, skills demand, infrastructure, and investment opportunities with strict separation between documented facts, evidence-based inferences, AI hypotheses, and missing data.
            </p>
          </div>

          {opportunityGraph && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                    Canonical Ethiopia Opportunity Graph
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                    Cross-Domain Nodes & Epistemic Reasoning Layer
                  </h3>
                </div>
                <div className="flex flex-wrap gap-4 text-xs font-mono tabular-nums">
                  <div><span className="text-slate-400 block">Graph Nodes</span><strong className="text-slate-900 text-base">{opportunityGraph.summary.totalNodes}</strong></div>
                  <div><span className="text-slate-400 block">Graph Links</span><strong className="text-slate-900 text-base">{opportunityGraph.summary.totalEdges}</strong></div>
                  <div><span className="text-slate-400 block">Challenges</span><strong className="text-amber-700 text-base">{opportunityGraph.summary.challengesCount}</strong></div>
                  <div><span className="text-slate-400 block">Skills</span><strong className="text-teal-700 text-base">{opportunityGraph.summary.skillsCount}</strong></div>
                  <div><span className="text-slate-400 block">Opportunities</span><strong className="text-indigo-700 text-base">{opportunityGraph.summary.opportunitiesCount}</strong></div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-1.5">
                  <h4 className="font-bold text-emerald-900 uppercase tracking-wider text-[11px]">Documented Facts</h4>
                  <ul className="space-y-1 text-emerald-950 list-disc list-inside">
                    {opportunityGraph.epistemicSynthesis.documentedFacts.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4 space-y-1.5">
                  <h4 className="font-bold text-sky-900 uppercase tracking-wider text-[11px]">Evidence-Based Inferences</h4>
                  <ul className="space-y-1 text-sky-950 list-disc list-inside">
                    {opportunityGraph.epistemicSynthesis.evidenceBasedInferences.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-1.5">
                  <h4 className="font-bold text-amber-900 uppercase tracking-wider text-[11px]">AI-Generated Hypotheses (Unverified)</h4>
                  <ul className="space-y-1 text-amber-950 list-disc list-inside">
                    {opportunityGraph.epistemicSynthesis.aiHypotheses.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">Missing Information</h4>
                  <ul className="space-y-1 text-slate-700 list-disc list-inside">
                    {opportunityGraph.epistemicSynthesis.missingInformation.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Sample Cross-Domain Graph Linkages ({opportunityGraph.edges.length} total)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  {opportunityGraph.edges.slice(0, 8).map((edge) => (
                    <div key={edge.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <div className="font-semibold text-slate-900">
                        {edge.fromName} <span className="font-mono text-teal-700">({edge.relationType.replace(/_/g, ' ')})</span> {edge.toName}
                      </div>
                      <p className="text-slate-600">{edge.evidenceSummary}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900 text-slate-100 rounded-xl p-3.5 text-xs">
                <strong>National Data Governance Guardrail:</strong> {opportunityGraph.governanceGuardrail}
              </div>
            </div>
          )}

          <div className="space-y-6">
            {leads.map((l) => (
              <div key={l.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
                        {l.sector}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {l.region}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mt-2">{l.title}</h3>
                  </div>
                  <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl">
                    <div className="text-right">
                      <div className="text-xs font-semibold text-emerald-800 uppercase">Confidence Score</div>
                      <div className="text-lg font-black text-emerald-700">{l.confidenceScore}%</div>
                    </div>
                  </div>
                </div>

                <p className="text-slate-700 text-sm mt-4 leading-relaxed">{l.summary}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-600" /> Supporting Evidence
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
                      {l.evidence?.map((item: string, i: number) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" /> Identified Commercial Risks
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
                      {l.risks?.map((item: string, i: number) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-600" /> Recommended Verification
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
                      {l.recommendedVerificationSteps?.map((item: string, i: number) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Request Network (RFQs) */}
      {activeTab === 'rfq' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">KAKU Request Network (RFQs & Procurement)</h2>
              <p className="text-slate-600 text-sm mt-1">
                Connect institutional and private buyers with verified suppliers across Ethiopia with transparent, competitive quotation matching.
              </p>
            </div>
            <button
              onClick={() => setShowRfqModal(true)}
              className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl shadow transition text-sm flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Post New Procurement RFQ
            </button>
          </div>

          <div className="space-y-6">
            {rfqs.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-900">No active RFQs posted yet</h3>
                <p className="text-slate-500 text-sm mt-1">Post your procurement requirements to receive competitive supplier quotations.</p>
                <button
                  onClick={() => setShowRfqModal(true)}
                  className="mt-4 px-5 py-2.5 bg-emerald-700 text-white font-bold rounded-xl text-sm"
                >
                  Create First RFQ
                </button>
              </div>
            ) : (
              rfqs.map((rfq) => (
                <div key={rfq.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider bg-amber-50 text-amber-800 px-2.5 py-1 rounded">
                          {rfq.category}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">Status: <strong className="text-emerald-700 uppercase">{rfq.status}</strong></span>
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 mt-2">{rfq.title}</h3>
                      <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Delivery: {rfq.deliveryLocation}</span>
                        <span>Deadline: {rfq.deadline}</span>
                        {rfq.budget && <span>Budget: {rfq.budget}</span>}
                      </div>
                    </div>
                  </div>

                  <p className="text-slate-700 text-sm mt-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {rfq.requirements}
                  </p>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
                      Supplier Quotations Received ({rfq.quotations?.length || 0})
                    </h4>
                    {(!rfq.quotations || rfq.quotations.length === 0) ? (
                      <p className="text-xs text-slate-500 italic">Awaiting supplier proposals and verified quotations from matching businesses.</p>
                    ) : (
                      <div className="space-y-3">
                        {rfq.quotations.map((q: any, i: number) => (
                          <div key={i} className="bg-teal-50/50 border border-teal-200/60 p-4 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                              <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-teal-700" /> {q.supplierName}
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">
                                  {q.verificationStatus}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 mt-1 space-x-3">
                                <span>Specs: {q.specifications}</span>
                                <span>Delivery: {q.deliveryTerms}</span>
                                <span>Warranty: {q.warranty}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-black text-slate-900">{q.price}</div>
                              <div className="text-xs text-slate-500">Qty: {q.quantity} · Valid: {q.validityPeriod}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 4. Business Copilot */}
      {activeTab === 'copilot' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">KAKU Business Copilot Workspace</h2>
              <p className="text-slate-600 text-sm mt-1">
                Manage your enterprise profile, lead pipeline, Request Network invitations, and authentic conversion analytics.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-600">Select Enterprise Workspace:</label>
              <select
                value={copilotBizId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setCopilotBizId(id);
                  loadCopilotData(id);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value={0}>Select an evidence-reviewed business</option>
                {businessOptions.map((business) => <option key={business.id} value={business.id}>{business.name} — {business.cityTown}</option>)}
              </select>
              <button
                onClick={() => setShowLeadModal(true)}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5"
              >
                <Briefcase className="w-3.5 h-3.5" /> + New Lead
              </button>
            </div>
          </div>

          {copilotData && (
            <div className="space-y-6">
              {/* Analytics Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500 uppercase">Catalog Views</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{copilotData.analytics?.listingViews}</div>
                  <div className="text-[11px] text-emerald-600 font-medium mt-1">Verified organic impressions</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500 uppercase">Customer Inquiries</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{copilotData.analytics?.totalInquiries}</div>
                  <div className="text-[11px] text-teal-600 font-medium mt-1">Direct inquiries & bookings</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500 uppercase">Conversion Rate</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{copilotData.analytics?.conversionRate}%</div>
                  <div className="text-[11px] text-indigo-600 font-medium mt-1">Confirmed engagements</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500 uppercase">Avg Response Time</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{copilotData.analytics?.averageResponseTimeHours} hrs</div>
                  <div className="text-[11px] text-amber-600 font-medium mt-1">Audited response metric</div>
                </div>
              </div>

              {/* Lead Management Pipeline */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-600" /> Commercial Lead Pipeline
                  </h3>
                  <span className="text-xs text-slate-500">
                    {copilotData.leads?.length || 0} Total Active Deals
                  </span>
                </div>

                {(!copilotData.leads || copilotData.leads.length === 0) ? (
                  <p className="text-xs text-slate-500 italic py-4">No leads recorded yet. Click "+ New Lead" to begin tracking commercial opportunities.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <th className="p-3 font-semibold">Contact / Company</th>
                          <th className="p-3 font-semibold">Service Requested</th>
                          <th className="p-3 font-semibold">Est. Value</th>
                          <th className="p-3 font-semibold">Stage</th>
                          <th className="p-3 font-semibold">Update Stage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {copilotData.leads.map((lead: any) => (
                          <tr key={lead.id} className="hover:bg-slate-50">
                            <td className="p-3">
                              <div className="font-bold text-slate-900">{lead.contactName}</div>
                              <div className="text-[11px] text-slate-500">{lead.contactPhone} · {lead.contactEmail}</div>
                            </td>
                            <td className="p-3 text-slate-700">{lead.serviceRequested}</td>
                            <td className="p-3 font-bold text-slate-900">{lead.estimatedValue || 'Undisclosed'}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                lead.stage === 'won' ? 'bg-emerald-100 text-emerald-800' :
                                lead.stage === 'negotiation' ? 'bg-amber-100 text-amber-800' :
                                lead.stage === 'contacted' ? 'bg-teal-100 text-teal-800' :
                                'bg-slate-100 text-slate-700'
                              }`}>
                                {lead.stage.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="p-3">
                              <select
                                value={lead.stage}
                                onChange={(e) => handleUpdateLeadStage(lead.id, e.target.value)}
                                className="px-2 py-1 rounded border border-slate-300 text-[11px] bg-white font-medium"
                              >
                                <option value="new_lead">New Lead</option>
                                <option value="contacted">Contacted</option>
                                <option value="negotiation">Negotiation</option>
                                <option value="won">Won</option>
                                <option value="lost">Lost</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Travel Companion */}
      {activeTab === 'travel' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-teal-900 via-cyan-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-teal-700/50">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Plane className="w-6 h-6 text-cyan-300" /> KAKU Ethiopia Travel Companion
            </h2>
            <p className="text-teal-100 text-sm mt-1 max-w-2xl leading-relaxed">
              Connect Ethiopia's UNESCO cultural treasures, national parks, and Great Rift Valley escarpments with verified local hotels, lodges, registered guides, and car rentals.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <div>
                <label className="block text-xs font-bold uppercase text-teal-200 mb-1">Duration of Visit</label>
                <select
                  value={travelDays}
                  onChange={(e) => setTravelDays(Number(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl bg-slate-900/80 text-white border border-teal-500/50 text-sm font-semibold"
                >
                  <option value={3}>3 Days (Addis & Escarpment)</option>
                  <option value={5}>5 Days</option>
                  <option value={7}>7 Days (Grand Northern Circuit)</option>
                  <option value={10}>10 Days (Complete Heritage & Rift Valley)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-teal-200 mb-1">Traveler Experience Profile</label>
                <select
                  value={travelProfile}
                  onChange={(e) => setTravelProfile(e.target.value as any)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-900/80 text-white border border-teal-500/50 text-sm font-semibold"
                >
                  <option value="culture_nature">Culture & Nature Exploration</option>
                  <option value="heritage">UNESCO Heritage & Pilgrimage</option>
                  <option value="adventure">Highland Trekking & Wildlife</option>
                  <option value="business_leisure">Diplomatic & Business Leisure</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={handleGenerateItinerary}
                  disabled={generatingTravel}
                  className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shadow transition text-sm flex items-center justify-center gap-2"
                >
                  <Compass className="w-4 h-4" /> {generatingTravel ? 'Generating...' : 'Build Custom Itinerary'}
                </button>
              </div>
            </div>
          </div>

          {generatedItinerary && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
              <div className="border-b border-slate-100 pb-4 flex justify-between items-start">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded">
                    {generatedItinerary.itinerary?.travelerProfile?.replace('_', ' ')}
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 mt-2">{generatedItinerary.itinerary?.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{generatedItinerary.itinerary?.summary}</p>
                </div>
              </div>

              {/* Day-by-Day Route Itinerary */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Day-by-Day Daily Circuit</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {generatedItinerary.routeDetails?.map((step: any) => (
                    <div key={step.day} className="bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center">
                          {step.day}
                        </span>
                        <h5 className="font-bold text-slate-900 text-sm">{step.location}</h5>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-600 mt-2 list-disc list-inside">
                        {step.activities?.map((act: string, j: number) => (
                          <li key={j}>{act}</li>
                        ))}
                      </ul>
                      {step.travelDistanceNote && (
                        <div className="mt-2 text-[11px] text-teal-800 font-medium bg-teal-50 px-2 py-0.5 rounded">
                          Route Transit: {step.travelDistanceNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Connected Verified Businesses */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Connected Verified Service Providers along Circuit
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {generatedItinerary.connectedBusinesses?.slice(0, 4).map((b: any) => (
                    <div key={b.id} className="p-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-500 transition">
                      <div className="font-bold text-slate-900 text-xs truncate">{b.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{b.category}</div>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {b.cityTown}, {b.region}
                      </div>
                      <div className="mt-2 text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> {b.verificationTier?.replace('_', ' ')}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-amber-900 text-xs flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
                  <span>{generatedItinerary.integrityNotice}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Trust & Verification Network */}
      {activeTab === 'trust' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">KAKU Multi-Dimensional Trust & Verification Network</h2>
              <p className="text-slate-600 text-sm mt-1">
                Audited evidence separating listing existence from official registration, physical premises validation, and regulatory compliance.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowFraudModal(true)}
                className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" /> Report Listing / Fraud
              </button>
              <button
                onClick={() => setShowAppealModal(true)}
                className="px-4 py-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
              >
                <FileCheck className="w-3.5 h-3.5" /> Submit Business Appeal
              </button>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-600">Inspect Business Verification Dossier:</label>
              <select
                value={selectedBizId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setSelectedBizId(id);
                  loadVerificationDimensions(id);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value={0}>Select an evidence-reviewed business</option>
                {businessOptions.map((business) => <option key={business.id} value={business.id}>{business.name} — {business.cityTown}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {dimensions.map((dim) => (
                <div key={dim.id} className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm capitalize">
                        {dim.dimension?.replace('_', ' ')}
                      </h4>
                      <div className="text-[11px] text-slate-500">{dim.evidenceType}</div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                      dim.status === 'verified' ? 'bg-emerald-100 text-emerald-800' :
                      dim.status === 'under_review' ? 'bg-amber-100 text-amber-800' :
                      dim.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {dim.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1 pt-1 border-t border-slate-200/50">
                    <div className="flex justify-between">
                      <span className="font-medium text-slate-500">Method:</span>
                      <span className="truncate max-w-[200px]">{dim.verificationMethod}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-slate-500">Reference:</span>
                      <span className="font-mono text-[11px]">{dim.evidenceReference}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-slate-500">Valid Through:</span>
                      <span>{dim.expirationDate || 'Pending'}</span>
                    </div>
                    <p className="text-slate-500 italic text-[11px] mt-1 bg-white p-2 rounded border border-slate-200/60">
                      "{dim.reviewNotes || 'Verification audit in progress.'}"
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 7. Open Knowledge Contribution Network */}
      {activeTab === 'contribute' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">KAKU Open Knowledge Contribution Network</h2>
              <p className="text-slate-600 text-sm mt-1">
                Enabling universities, researchers, regional bureaus, and community experts to submit evidence-backed information with transparent editorial review.
              </p>
            </div>
            <button
              onClick={() => setShowContributeModal(true)}
              className="px-4 py-2.5 bg-teal-700 hover:bg-teal-600 text-white font-bold rounded-xl shadow transition text-sm flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" /> Submit Knowledge Record
            </button>
          </div>

          <div className="space-y-4">
            {contributions.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-900">No public submissions pending</h3>
                <p className="text-slate-500 text-sm mt-1">Submit research papers, regional statistics, or cultural updates to help build Ethiopia's knowledge ecosystem.</p>
                <button
                  onClick={() => setShowContributeModal(true)}
                  className="mt-4 px-5 py-2.5 bg-teal-700 text-white font-bold rounded-xl text-sm"
                >
                  Submit First Contribution
                </button>
              </div>
            ) : (
              contributions.map((c) => (
                <div key={c.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider bg-teal-50 text-teal-800 px-2 py-0.5 rounded">
                          {c.submissionType?.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-slate-500">Region: {c.region}</span>
                      </div>
                      <h4 className="text-lg font-bold text-slate-900 mt-1">{c.title}</h4>
                      <p className="text-xs text-slate-500">Submitted by: {c.submitterName} ({c.organizationName || 'Independent'})</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                      c.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                      c.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {c.status?.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-2 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                    {c.summary}
                  </p>
                  {c.reviewerNotes && (
                    <div className="text-[11px] text-slate-500 italic mt-2">
                      Reviewer Notes: {c.reviewerNotes}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 8. Coverage & Payment Strategy */}
      {activeTab === 'coverage' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Ethiopia-Wide Geographical Hierarchy & Payment Landscape</h2>
            <p className="text-slate-600 text-sm mt-1">
              Administrative hierarchy and offline collection workflows are supported. Regional coverage and payment information appear only after source-backed records are reviewed.
            </p>
          </div>

          {/* Regional Coverage Distribution */}
          {coverageData && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-emerald-600" /> Evidence-Reviewed Regional Records
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {coverageData.byRegion?.length ? coverageData.byRegion.map((r: any) => (
                  <div key={r.region} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-slate-900 text-xs">{r.region}</div>
                      <div className="text-[10px] text-slate-500">Capital: {r.capital}</div>
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        r.coverageTier === 'well_covered' ? 'bg-emerald-100 text-emerald-800' :
                        r.coverageTier === 'partial' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-200 text-slate-700'
                      }`}>
                        {r.coverageTier?.replace('_', ' ')}
                      </span>
                      <div className="text-xs font-bold text-slate-900 mt-1">{r.count} verified listings</div>
                    </div>
                  </div>
                )) : <p className="col-span-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">{coverageData.coverageNotice || 'Regional coverage has not yet been collected from evidence-reviewed records.'}</p>}
              </div>
            </div>
          )}

          {/* Payment Provider Evaluation */}
          {paymentData && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-teal-600" /> Payment Provider Evidence Coverage
              </h3>
              {paymentData.providers?.length ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paymentData.providers.map((p: any) => (
                  <div key={p.providerName} className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-slate-900 text-sm">{p.providerName}</h4>
                      <span className="text-[10px] font-bold text-teal-800 bg-teal-100 px-2 py-0.5 rounded">
                        {p.type}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 space-y-1">
                      <div><strong className="text-slate-700">Reach:</strong> {p.userBase}</div>
                      <div><strong className="text-slate-700">Fees:</strong> {p.transactionFees}</div>
                      <div><strong className="text-slate-700">Settlement:</strong> {p.settlementTime}</div>
                      <div className="text-[11px] bg-white p-2 rounded border border-slate-200 text-slate-600 mt-1">
                        <strong className="text-slate-800">Integration Status:</strong> {p.kakuStatus}
                      </div>
                    </div>
                  </div>
                ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                  {paymentData.coverageNotice || 'No evidence-reviewed payment provider records have been collected yet.'}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* 9. Competitive Capability Matrix */}
      {activeTab === 'matrix' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Competitive Capability Matrix</h2>
            <p className="text-slate-600 text-sm mt-1">Comparing KAKU Ethiopia with local directories and global discovery platforms.</p>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs md:text-sm">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="p-4 font-bold">Platform</th>
                    <th className="p-4 font-bold">Core Focus</th>
                    <th className="p-4 font-bold text-center">AI Search</th>
                    <th className="p-4 font-bold text-center">Trust Network</th>
                    <th className="p-4 font-bold text-center">RFQ Engine</th>
                    <th className="p-4 font-bold text-center">Market Intel</th>
                    <th className="p-4 font-bold">KAKU Differentiation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matrix.length === 0 ? (
                    <tr><td colSpan={7} className="p-6 text-center text-sm text-slate-500">No source-reviewed competitor comparison records have been collected yet. KAKU will not invent provider names, features or rankings.</td></tr>
                  ) : matrix.map((m, i) => (
                    <tr key={i} className={m.platformName?.includes('KAKU') ? 'bg-emerald-50/70 font-semibold' : 'hover:bg-slate-50'}>
                      <td className="p-4 font-bold text-slate-900">{m.platformName}</td>
                      <td className="p-4 text-slate-600">{m.coreFocus}</td>
                      <td className="p-4 text-center">
                        {m.aiNaturalLanguageSearch ? <Check className="w-5 h-5 text-emerald-600 mx-auto" /> : <span className="text-slate-300">-</span>}
                      </td>
                      <td className="p-4 text-center">
                        {m.trustVerificationNetwork ? <Check className="w-5 h-5 text-emerald-600 mx-auto" /> : <span className="text-slate-300">-</span>}
                      </td>
                      <td className="p-4 text-center">
                        {m.requestForQuotationEngine ? <Check className="w-5 h-5 text-emerald-600 mx-auto" /> : <span className="text-slate-300">-</span>}
                      </td>
                      <td className="p-4 text-center">
                        {m.liveMarketIntelligence ? <Check className="w-5 h-5 text-emerald-600 mx-auto" /> : <span className="text-slate-300">-</span>}
                      </td>
                      <td className="p-4 text-slate-600">{m.kakuAdvantage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* RFQ Creation Modal */}
      {showRfqModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">Submit Procurement Request (RFQ)</h3>
              <button onClick={() => setShowRfqModal(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleCreateRfq} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Your Name / Organization</label>
                  <input
                    type="text"
                    required
                    value={rfqForm.buyerName}
                    onChange={(e) => setRfqForm({ ...rfqForm, buyerName: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500"
                    placeholder="e.g. Habesha Construction Plc"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Category</label>
                  <select
                    value={rfqForm.category}
                    onChange={(e) => setRfqForm({ ...rfqForm, category: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Construction & Materials">Construction & Materials</option>
                    <option value="Agricultural Suppliers">Agricultural Suppliers</option>
                    <option value="IT & Digital Services">IT & Digital Services</option>
                    <option value="Logistics & Transport">Logistics & Transport</option>
                    <option value="Hotels & Conference">Hotels & Conference</option>
                    <option value="General Supplies">General Supplies</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={rfqForm.buyerEmail}
                    onChange={(e) => setRfqForm({ ...rfqForm, buyerEmail: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500"
                    placeholder="buyer@example.et"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={rfqForm.buyerPhone}
                    onChange={(e) => setRfqForm({ ...rfqForm, buyerPhone: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500"
                    placeholder="+251 911 ..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Request Title</label>
                <input
                  type="text"
                  required
                  value={rfqForm.title}
                  onChange={(e) => setRfqForm({ ...rfqForm, title: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500"
                  placeholder="e.g. 100 Laptops delivered to Nekemte"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Detailed Requirements</label>
                <textarea
                  rows={4}
                  required
                  value={rfqForm.requirements}
                  onChange={(e) => setRfqForm({ ...rfqForm, requirements: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500"
                  placeholder="Specify quantities, technical standards, delivery timeline, warranty requirements..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Delivery Location</label>
                  <input
                    type="text"
                    required
                    value={rfqForm.deliveryLocation}
                    onChange={(e) => setRfqForm({ ...rfqForm, deliveryLocation: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Deadline</label>
                  <input
                    type="date"
                    required
                    value={rfqForm.deadline}
                    onChange={(e) => setRfqForm({ ...rfqForm, deadline: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Estimated Budget (ETB)</label>
                  <input
                    type="text"
                    value={rfqForm.budget}
                    onChange={(e) => setRfqForm({ ...rfqForm, budget: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Source Publisher</label>
                  <input required value={contributeForm.sourcePublisher} onChange={(e) => setContributeForm({ ...contributeForm, sourcePublisher: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm" placeholder="Publisher named on the source" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Publication Date</label>
                  <input required type="date" value={contributeForm.sourcePublishedAt} onChange={(e) => setContributeForm({ ...contributeForm, sourcePublishedAt: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Geographic Scope</label>
                  <input required value={contributeForm.geographicScope} onChange={(e) => setContributeForm({ ...contributeForm, geographicScope: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm" placeholder="As stated by the source" />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRfqModal(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm shadow flex items-center gap-2"
                >
                  {loading ? 'Publishing...' : 'Publish RFQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Lead Modal */}
      {showLeadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">Record Commercial Lead</h3>
              <button onClick={() => setShowLeadModal(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Contact Name / Entity</label>
                <input
                  type="text"
                  required
                  value={newLeadForm.contactName}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, contactName: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Name of the contact or organization"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={newLeadForm.contactPhone}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, contactPhone: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                    placeholder="Include country code"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={newLeadForm.contactEmail}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, contactEmail: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                    placeholder="Contact email address"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Service Requested</label>
                <input
                  type="text"
                  required
                  value={newLeadForm.serviceRequested}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, serviceRequested: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Describe the requested product or service"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Estimated Value (ETB)</label>
                <input
                  type="text"
                  value={newLeadForm.estimatedValue}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, estimatedValue: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Optional; enter the value supplied by the lead"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLeadModal(false)}
                  className="px-5 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm shadow"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fraud Report Modal */}
      {showFraudModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">Report Listing or Suspicious Activity</h3>
              <button onClick={() => setShowFraudModal(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleFraudSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Report Category</label>
                <select
                  value={fraudForm.reportType}
                  onChange={(e) => setFraudForm({ ...fraudForm, reportType: e.target.value as any })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="suspicious_listing">Suspicious / Inaccurate Listing</option>
                  <option value="duplicate_listing">Duplicate Business Profile</option>
                  <option value="fake_review">Fake Review or Manipulated Rating</option>
                  <option value="impersonation">Business Impersonation</option>
                  <option value="customer_complaint">Unresolved Transaction Dispute</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Your Email</label>
                <input
                  type="email"
                  required
                  value={fraudForm.reporterEmail}
                  onChange={(e) => setFraudForm({ ...fraudForm, reporterEmail: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Detailed Description</label>
                <textarea
                  rows={4}
                  required
                  value={fraudForm.description}
                  onChange={(e) => setFraudForm({ ...fraudForm, description: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Provide specific details of the incident or discrepancy..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFraudModal(false)}
                  className="px-5 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-red-700 hover:bg-red-600 text-white font-bold rounded-xl text-sm shadow"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Business Appeal Modal */}
      {showAppealModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">Submit Business Appeal</h3>
              <button onClick={() => setShowAppealModal(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleAppealSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Appeal Reason</label>
                <input
                  type="text"
                  required
                  value={appealForm.appealReason}
                  onChange={(e) => setAppealForm({ ...appealForm, appealReason: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="e.g. Reinstatement of verified status with renewed license"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Detailed Justification</label>
                <textarea
                  rows={4}
                  required
                  value={appealForm.justification}
                  onChange={(e) => setAppealForm({ ...appealForm, justification: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Explain why the status should be updated, referencing official records..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAppealModal(false)}
                  className="px-5 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-indigo-700 hover:bg-indigo-600 text-white font-bold rounded-xl text-sm shadow"
                >
                  Submit Appeal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Open Knowledge Contribution Modal */}
      {showContributeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">Contribute Verified Knowledge to KAKU</h3>
              <button onClick={() => setShowContributeModal(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleContributeSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Contribution Type</label>
                  <select
                    value={contributeForm.submissionType}
                    onChange={(e) => setContributeForm({ ...contributeForm, submissionType: e.target.value as any })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    <option value="research_paper">Academic Research / Working Paper</option>
                    <option value="regional_public_data">Regional Public Data & Indicators</option>
                    <option value="destination_update">Tourism Destination / Route Update</option>
                    <option value="cultural_heritage">Cultural Heritage & Historical Evidence</option>
                    <option value="business_profile_claim">Enterprise Official Information Claim</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Region</label>
                  <input
                    required
                    value={contributeForm.region}
                    onChange={(e) => setContributeForm({ ...contributeForm, region: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                    placeholder="Enter the geographic scope stated by the source"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Title of Knowledge Record</label>
                <input
                  type="text"
                  required
                  value={contributeForm.title}
                  onChange={(e) => setContributeForm({ ...contributeForm, title: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Enter the title exactly as stated in the source"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Executive Summary & Findings</label>
                <textarea
                  rows={4}
                  required
                  value={contributeForm.summary}
                  onChange={(e) => setContributeForm({ ...contributeForm, summary: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Summarize the verified data, methodology, and empirical evidence..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Contributor Name</label>
                  <input
                    type="text"
                    required
                    value={contributeForm.submitterName}
                    onChange={(e) => setContributeForm({ ...contributeForm, submitterName: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Institution / Affiliation</label>
                  <input
                    type="text"
                    value={contributeForm.organizationName}
                    onChange={(e) => setContributeForm({ ...contributeForm, organizationName: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                    placeholder="Enter the publisher or institution named in the source"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={contributeForm.submitterEmail}
                    onChange={(e) => setContributeForm({ ...contributeForm, submitterEmail: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Source / Publication URL</label>
                  <input
                    type="url"
                    required
                    value={contributeForm.sourceUrl}
                    onChange={(e) => setContributeForm({ ...contributeForm, sourceUrl: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowContributeModal(false)}
                  className="px-5 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-teal-700 hover:bg-teal-600 text-white font-bold rounded-xl text-sm shadow"
                >
                  Submit for Editorial Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
