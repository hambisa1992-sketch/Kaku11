import { apiFetch } from '../lib/api';
import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  CommunitySubmissionItem,
  IngestionJobItem,
  KnowledgeRecordItem,
  NationalProjectItem,
  SourceRegistryItem,
  UserProfile,
} from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';
import { EvidenceIncompleteNotice } from './EvidenceEmptyState';

type CommercialListingAdminItem = {
  id: number;
  name: string;
  listingType: string;
  sector: string;
  region: string;
  summary: string;
  websiteUrl: string | null;
  isSponsored: boolean;
  disclosureLabel: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  sourcePublishedAt: string | null;
  geographicScope: string | null;
  status: string;
  verificationStatus: string;
  createdAt: string | null;
};

interface AdminDashboardPayload {
  sources: SourceRegistryItem[];
  jobs: IngestionJobItem[];
  pendingRecords: KnowledgeRecordItem[];
  disputedRecords: KnowledgeRecordItem[];
  projects: NationalProjectItem[];
  announcements: KnowledgeRecordItem[];
  recentQueries: Array<{
    id: number;
    question: string;
    language: string;
    domainDetected: string | null;
    citationsCount: number;
    latencyMs: number;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: number;
    actorEmail: string;
    action: string;
    targetType: string;
    targetId: string;
    createdAt: string;
  }>;
}

interface TourismIntakeItem {
  id: number;
  title: string;
  category: string;
  region: string;
  zone: string | null;
  woreda: string | null;
  locality: string | null;
  kebele: string | null;
  village: string | null;
  settlementType: string;
  latitude: number | null;
  longitude: number | null;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  sourcePublishedAt: string | null;
  evidenceNotes: string | null;
  submitterName: string;
  submitterEmail: string;
  status: string;
  duplicateCandidateId: number | null;
  duplicateCandidateType: string | null;
  reviewerNotes: string | null;
  createdAt: string;
}

interface QaBenchmarkResult {
  passed: number;
  total: number;
  results: Array<{
    question: string;
    matchedCount: number;
    passedRetrieval: boolean;
    topSources: Array<{
      title: string;
      sourceName: string;
      verificationStatus: string;
      publishedAt: string;
    }>;
  }>;
}

export function AdminConsole({ onDataChanged }: { onDataChanged: () => void }) {
  const { profile, getIdToken } = useAuth();
  const [tab, setTab] = useState<
    'sources' | 'editorial' | 'verification' | 'announcements' | 'commercial' | 'submissions' | 'tourism' | 'projects' | 'memory' | 'qa' | 'users' | 'audit'
  >('sources');
  const [memoryIdInput, setMemoryIdInput] = useState('');
  const [revisionReason, setRevisionReason] = useState('');
  const [revisionStatus, setRevisionStatus] = useState<'VERIFIED' | 'CORROBORATED' | 'PUBLISHED' | 'DISPUTED' | 'OUTDATED'>('CORROBORATED');
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [submissions, setSubmissions] = useState<CommunitySubmissionItem[]>([]);
  const [tourismIntake, setTourismIntake] = useState<TourismIntakeItem[]>([]);
  const [tourismStatus, setTourismStatus] = useState<'pending_review' | 'needs_more_evidence' | 'possible_duplicate' | 'approved_for_editorial_import' | 'rejected'>('pending_review');
  const [commercialListings, setCommercialListings] = useState<CommercialListingAdminItem[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [qaResult, setQaResult] = useState<QaBenchmarkResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [jobFilter, setJobFilter] = useState<'all' | 'failed' | 'completed'>('all');
  const [sourceDraft, setSourceDraft] = useState({
    name: '', domain: '', feedUrl: '', publisher: '', country: 'Ethiopia',
    language: 'en', sourceType: 'web_public', integrationMethod: 'Manual editorial review',
    accessNotes: 'Content rights and reuse permissions not assessed.',
  });

  const [announcementDraft, setAnnouncementDraft] = useState({
    title: '',
    summary: '',
    content: '',
    sourcePublisher: '',
    sourceUrl: '',
    publishedAt: '',
    geographicScope: '',
  });

  const [newRecord, setNewRecord] = useState({
    title: '',
    summary: '',
    content: '',
    domain: 'economy',
    recordType: 'briefing',
    verificationStatus: 'PENDING',
    region: '',
    geographicCoverage: '',
    sourceName: '',
    sourceUrl: '',
    publishedAt: '',
  });

  const handleRegisterTourismSource = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionBusy('register-tourism-source');
    setFeedback(null);
    try {
      const token = await getIdToken();
      const response = await apiFetch('/api/admin/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...sourceDraft, category: 'tourism', collectionFrequencyMinutes: 360 }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Source registration failed.');
      setFeedback('Tourism source registered. It is a discovery lead; rights and factual claims remain unverified.');
      setSourceDraft({ name: '', domain: '', feedUrl: '', publisher: '', country: 'Ethiopia', language: 'en', sourceType: 'web_public', integrationMethod: 'Manual editorial review', accessNotes: 'Content rights and reuse permissions not assessed.' });
      await loadAdminData();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to register tourism source.');
    } finally {
      setActionBusy(null);
    }
  };

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const [res, subRes, listingRes] = await Promise.all([
        apiFetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        apiFetch('/api/admin/submissions', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        apiFetch('/api/admin/commercial/listings', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (res.ok) {
        setData(await res.json());
      }
      if (subRes.ok) {
        const subJson = (await subRes.json()) as { submissions: CommunitySubmissionItem[] };
        setSubmissions(subJson.submissions || []);
      }
      if (listingRes.ok) {
        const listingJson = (await listingRes.json()) as { listings: CommercialListingAdminItem[] };
        setCommercialListings(listingJson.listings || []);
      }
      if (profile?.role === 'admin' || profile?.role === 'editor') {
        const tourismRes = await apiFetch(`/api/admin/tourism/intake?status=${tourismStatus}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (tourismRes.ok) {
          const tourismJson = (await tourismRes.json()) as { submissions: TourismIntakeItem[] };
          setTourismIntake(tourismJson.submissions || []);
        }
      }
      if (profile?.role === 'admin') {
        const uRes = await apiFetch('/api/admin/users', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (uRes.ok) {
          const uData = (await uRes.json()) as { users: UserProfile[] };
          setUsersList(uData.users);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid]);

  const handleRunSource = async (sourceId: number) => {
    setActionBusy(`source-${sourceId}`);
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await apiFetch(`/api/admin/sources/${sourceId}/collect`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Collection failed');
      setFeedback(
        `Source #${sourceId} job ${json.job.status}: fetched ${json.job.itemsFetched}, inserted ${json.job.itemsInserted}, duplicates ${json.job.duplicatesSkipped}${
          json.job.errorMessage ? ` — Error: ${json.job.errorMessage}` : ''
        }`
      );
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Collection error');
    } finally {
      setActionBusy(null);
    }
  };

  const handleCollectAll = async () => {
    setActionBusy('collect-all');
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await apiFetch('/api/admin/collect-all', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Batch run failed');
      const totalInserted = (json.jobs as IngestionJobItem[]).reduce(
        (acc, j) => acc + j.itemsInserted,
        0
      );
      setFeedback(
        `Batch run finished across ${json.jobs.length} active sources (${totalInserted} new records inserted).`
      );
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Batch error');
    } finally {
      setActionBusy(null);
    }
  };

  const handleVerifyRecord = async (
    id: number,
    verificationStatus: string,
    reviewStatus: string
  ) => {
    const changeReason = window.prompt('Explain the editorial decision and evidence reviewed:');
    if (!changeReason?.trim()) return;

    const evidence: Record<string, string> = {};
    if (verificationStatus === 'VERIFIED' || verificationStatus === 'CORROBORATED' || verificationStatus === 'PUBLISHED') {
      const sourcePublisher = window.prompt('New corroborating source publisher:');
      if (!sourcePublisher?.trim()) return;
      const sourceUrl = window.prompt('New corroborating source URL:');
      if (!sourceUrl?.trim()) return;
      const publishedAt = window.prompt('Source publication date (YYYY-MM-DD):');
      if (!publishedAt?.trim()) return;
      const geographicCoverage = window.prompt('Geographic scope stated by the source:');
      if (!geographicCoverage?.trim()) return;
      evidence.sourcePublisher = sourcePublisher.trim();
      evidence.sourceUrl = sourceUrl.trim();
      evidence.publishedAt = publishedAt.trim();
      evidence.geographicCoverage = geographicCoverage.trim();
    }

    setActionBusy(`verify-${id}`);
    try {
      const token = await getIdToken();
      const res = await apiFetch(`/api/admin/knowledge/${id}/verify`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ verificationStatus, reviewStatus, changeReason: changeReason.trim(), ...evidence }),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || 'Verification update failed.');
      }
      await loadAdminData();
      onDataChanged();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Verification update failed.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBusy('create-record');
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await apiFetch('/api/admin/knowledge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newRecord),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Publish failed');
      setFeedback(`Saved ${json.record.title} to National Memory with status ${json.record.verificationStatus}.`);
      setNewRecord({
        title: '',
        summary: '',
        content: '',
        domain: 'economy',
        recordType: 'briefing',
        verificationStatus: 'PENDING',
        region: '',
        geographicCoverage: '',
        sourceName: '',
        sourceUrl: '',
        publishedAt: '',
      });
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to publish briefing');
    } finally {
      setActionBusy(null);
    }
  };

  const handleReviewCommercialListing = async (
    listing: CommercialListingAdminItem,
    status: 'active' | 'rejected' | 'archived' | 'pending_review'
  ) => {
    const reviewNotes = window.prompt(
      status === 'active'
        ? 'Explain the evidence review supporting publication. This remains source-reported, not independently verified:'
        : 'Record the reason for this listing decision:'
    );
    if (!reviewNotes?.trim()) return;
    setActionBusy(`commercial-listing-${listing.id}`);
    setFeedback(null);
    try {
      const token = await getIdToken();
      const response = await apiFetch(`/api/admin/commercial/listings/${listing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status, reviewNotes: reviewNotes.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Listing review failed.');
      setFeedback(`Listing “${result.listing.name}” moved to ${result.listing.status}. Historical before/after state was recorded in the audit log.`);
      await loadAdminData();
      onDataChanged();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Listing review failed.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleCreateAnnouncement = async (event: React.FormEvent) => {
    event.preventDefault();
    setActionBusy('create-announcement');
    setFeedback(null);
    try {
      const token = await getIdToken();
      const response = await apiFetch('/api/admin/knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...announcementDraft,
          domain: 'news',
          recordType: 'official_announcement',
          verificationStatus: 'PUBLISHED',
          geographicCoverage: announcementDraft.geographicScope,
          sourceName: announcementDraft.sourcePublisher,
          region: announcementDraft.geographicScope,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Announcement could not be published.');
      setFeedback(`Announcement saved as source-reported content: ${result.record.title}. It is now available to the public platform.`);
      setAnnouncementDraft({ title: '', summary: '', content: '', sourcePublisher: '', sourceUrl: '', publishedAt: '', geographicScope: '' });
      await loadAdminData();
      onDataChanged();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Announcement publication failed.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleUpdateProjectStatus = async (project: NationalProjectItem, status: string) => {
    const sourcePublisher = window.prompt('Source publisher / institution for this update:');
    if (!sourcePublisher?.trim()) return;
    const sourceUrl = window.prompt('Public source URL for this update:');
    if (!sourceUrl?.trim()) return;
    const sourcePublishedAt = window.prompt('Source publication date (YYYY-MM-DD):');
    if (!sourcePublishedAt?.trim()) return;
    const geographicScope = window.prompt('Geographic scope stated by the source:', project.region);
    if (!geographicScope?.trim()) return;
    const changeReason = window.prompt('What changed, according to this source?');
    if (!changeReason?.trim()) return;

    setActionBusy(`proj-${project.id}`);
    try {
      const token = await getIdToken();
      const response = await apiFetch(`/api/admin/projects/${project.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          verificationStatus: project.verificationStatus,
          sourcePublisher: sourcePublisher.trim(),
          sourceUrl: sourceUrl.trim(),
          sourcePublishedAt: sourcePublishedAt.trim(),
          geographicScope: geographicScope.trim(),
          changeReason: changeReason.trim(),
        }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Project update failed.');
      }
      await loadAdminData();
      onDataChanged();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Project update failed.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleRunQaBenchmark = async () => {
    setActionBusy('qa-run');
    try {
      const token = await getIdToken();
      const res = await apiFetch('/api/admin/qa/run-evaluation', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setQaResult(await res.json());
      }
    } finally {
      setActionBusy(null);
    }
  };

  const handleUserTierUpdate = async (userId: number, role: string, tier: string) => {
    const token = await getIdToken();
    await apiFetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ role, tier }),
    });
    await loadAdminData();
  };

  const handleSyncBenchmarks = async () => {
    setActionBusy('sync-benchmarks');
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await apiFetch('/api/admin/benchmarks/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ topic: 'all' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Benchmark sync failed');
      setFeedback(`International benchmarks synced from World Bank API (${json.updatedCount} rows updated).`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to sync benchmarks.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleReviseMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    const idNum = Number(memoryIdInput);
    if (!Number.isInteger(idNum) || idNum <= 0 || revisionReason.trim().length < 5) {
      setFeedback('Provide a valid record ID and a revision reason (min 5 characters).');
      return;
    }
    const evidence: Record<string, string> = {};
    const promoting = revisionStatus === 'VERIFIED' || revisionStatus === 'CORROBORATED' || revisionStatus === 'PUBLISHED';
    if (promoting) {
      const sourcePublisher = window.prompt('New corroborating source publisher:');
      if (!sourcePublisher?.trim()) return;
      const sourceUrl = window.prompt('New corroborating source URL:');
      if (!sourceUrl?.trim()) return;
      const publishedAt = window.prompt('Source publication date (YYYY-MM-DD):');
      if (!publishedAt?.trim()) return;
      const geographicCoverage = window.prompt('Geographic scope stated by the source:');
      if (!geographicCoverage?.trim()) return;
      evidence.sourcePublisher = sourcePublisher.trim();
      evidence.sourceUrl = sourceUrl.trim();
      evidence.publishedAt = publishedAt.trim();
      evidence.geographicCoverage = geographicCoverage.trim();
    }

    setActionBusy('revise-memory');
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await apiFetch(`/api/admin/memory/${idNum}/revise`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          verificationStatus: revisionStatus,
          changeType: promoting ? 'source_corroboration' : 'status_update',
          changeReason: revisionReason.trim(),
          ...evidence,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Memory revision failed');
      setFeedback(`Record #${idNum} updated to v${json.version?.versionNumber} (${revisionStatus}) with immutable history preserved.`);
      setMemoryIdInput('');
      setRevisionReason('');
      await loadAdminData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Revision failed.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleReviewTourismIntake = async (
    id: number,
    status: 'needs_more_evidence' | 'possible_duplicate' | 'approved_for_editorial_import' | 'rejected',
    reviewerNotes: string
  ) => {
    setActionBusy(`tourism-${id}`);
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await apiFetch(`/api/admin/tourism/intake/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status, reviewerNotes }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Tourism destination review failed.');
      setFeedback(json.message || `Destination suggestion #${id} reviewed.`);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to review tourism destination.');
    } finally {
      setActionBusy(null);
    }
  };


  const handleReviewSubmission = async (
    id: number,
    status: 'approved' | 'rejected',
    reviewerNotes?: string
  ) => {
    setActionBusy(`sub-${id}`);
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await apiFetch(`/api/admin/submissions/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, reviewerNotes }),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || 'Submission review update failed');
      }
      setFeedback(`Submission #${id} marked ${status}.`);
      await loadAdminData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to review submission');
    } finally {
      setActionBusy(null);
    }
  };

  if (loading || !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
        Loading Editorial & Administration Console...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#BB9445] mb-1">
            Private Editorial & Operations Console
          </p>
          <h2 className="text-2xl font-semibold text-slate-900">
            KAKU Intelligence Control Center
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Signed in as {profile?.email} · Role: {profile?.role} · Tier: {profile?.tier}
          </p>
        </div>

        <button
          type="button"
          disabled={actionBusy === 'collect-all'}
          onClick={handleCollectAll}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#084868] text-white text-xs font-semibold rounded-lg hover:bg-[#06364F] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${actionBusy === 'collect-all' ? 'animate-spin' : ''}`} />
          <span>Run Scheduled Collectors Now</span>
        </button>
      </div>

      {feedback && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-800">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500 block">Registered Sources</span>
          <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1 block">
            {data.sources.length}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500 block">Pending Review Queue</span>
          <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1 block">
            {data.pendingRecords.length}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500 block">Disputed Claims</span>
          <span className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1 block">
            {data.disputedRecords.length}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500 block">Recent AI Queries</span>
          <span className="text-2xl font-semibold font-mono tabular-nums text-[#084868] mt-1 block">
            {data.recentQueries.length}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            { id: 'sources', label: 'Sources & Jobs' },
            { id: 'editorial', label: `Editorial Desk (${data.pendingRecords.length + data.disputedRecords.length})` },
            { id: 'verification', label: 'Verification & Publish' },
            { id: 'announcements', label: `Announcements (${data.announcements.length})` },
            { id: 'commercial', label: `Commercial Listings (${commercialListings.length})` },
            {
              id: 'submissions',
              label: `Submissions (${submissions.filter((s) => s.status === 'pending_review').length})`,
            },
            { id: 'tourism', label: `Tourism Intake (${tourismIntake.length})` },
            { id: 'projects', label: 'Project Tracker' },
            { id: 'memory', label: 'Memory & Benchmarks' },
            { id: 'qa', label: 'QA Benchmark' },
            { id: 'users', label: 'Users & Tiers' },
            { id: 'audit', label: 'Audit Logs' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id ? 'bg-white text-[#084868] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'sources' && (
        <div className="space-y-6">
          <form onSubmit={handleRegisterTourismSource} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Register a tourism source</h3>
              <p className="text-xs text-slate-500 mt-1">Registration creates a source lead only. It does not confirm partnership, content rights, reliability or independent verification.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
              <input required minLength={2} value={sourceDraft.name} onChange={(e) => setSourceDraft({ ...sourceDraft, name: e.target.value })} placeholder="Source / portal name" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <input required value={sourceDraft.domain} onChange={(e) => setSourceDraft({ ...sourceDraft, domain: e.target.value })} placeholder="Unique domain (example.org)" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <input required type="url" value={sourceDraft.feedUrl} onChange={(e) => setSourceDraft({ ...sourceDraft, feedUrl: e.target.value })} placeholder="Public source URL" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <input required value={sourceDraft.publisher} onChange={(e) => setSourceDraft({ ...sourceDraft, publisher: e.target.value })} placeholder="Publisher / issuing body" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <input required value={sourceDraft.country} onChange={(e) => setSourceDraft({ ...sourceDraft, country: e.target.value })} placeholder="Country / jurisdiction" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <input required value={sourceDraft.language} onChange={(e) => setSourceDraft({ ...sourceDraft, language: e.target.value })} placeholder="Language code" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <select value={sourceDraft.sourceType} onChange={(e) => setSourceDraft({ ...sourceDraft, sourceType: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white">
                <option value="web_public">Public website</option><option value="rss">RSS feed</option><option value="api">API</option><option value="institutional_report">Institutional report</option>
              </select>
            </div>
            <button type="submit" disabled={actionBusy === 'register-tourism-source'} className="rounded-lg bg-[#084868] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{actionBusy === 'register-tourism-source' ? 'Registering…' : 'Register tourism source'}</button>
          </form>
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Source</th>
                  <th className="py-3 px-4 font-semibold">Health State</th>
                  <th className="py-3 px-4 font-semibold">Method</th>
                  <th className="py-3 px-4 font-semibold text-right">Records</th>
                  <th className="py-3 px-4 font-semibold text-right">Score</th>
                  <th className="py-3 px-4 font-semibold">Last Sync</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.sources.map((src) => (
                  <tr key={src.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{src.name}</div>
                      <div className="text-slate-500 font-mono">{src.domain}</div>
                      {src.lastError && (
                        <div className="text-red-600 mt-0.5 truncate max-w-xs">{src.lastError}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <div className="font-medium capitalize">
                        {src.healthStatus.replace(/_/g, ' ')}
                      </div>
                      {src.consecutiveFailures > 0 && (
                        <div className="text-[11px] font-mono tabular-nums text-amber-700">
                          {src.consecutiveFailures} fails
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 uppercase font-mono">{src.sourceType}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                      {src.totalRecordsCollected}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                      {src.reliabilityScore}/100
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                      <div>
                        OK:{' '}
                        {src.lastSuccessfulCollection
                          ? new Date(src.lastSuccessfulCollection).toISOString().slice(0, 16)
                          : 'Never'}
                      </div>
                      {src.lastFailureAt && (
                        <div className="text-amber-700">
                          Fail: {new Date(src.lastFailureAt).toISOString().slice(0, 16)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={actionBusy === `source-${src.id}`}
                        onClick={() => handleRunSource(src.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-md hover:border-[#084868] text-[#084868] font-medium cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Collect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Recent Collection Jobs</h3>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md text-xs">
                {(['all', 'completed', 'failed'] as const).map((jf) => (
                  <button
                    key={jf}
                    type="button"
                    onClick={() => setJobFilter(jf)}
                    className={`px-2.5 py-1 rounded capitalize cursor-pointer ${
                      jobFilter === jf ? 'bg-white text-[#084868] font-medium shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {jf}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Job</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4 text-right">Retries</th>
                    <th className="py-2 pr-4 text-right">Fetched</th>
                    <th className="py-2 pr-4 text-right">Inserted</th>
                    <th className="py-2 pr-4 text-right">Duplicates</th>
                    <th className="py-2">Error / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.jobs
                    .filter((job) => jobFilter === 'all' || job.status === jobFilter)
                    .map((job) => (
                      <tr key={job.id}>
                        <td className="py-2 pr-4 font-mono tabular-nums">#{job.id}</td>
                        <td className="py-2 pr-4 text-slate-600">{job.jobType}</td>
                        <td
                          className={`py-2 pr-4 font-medium capitalize ${
                            job.status === 'failed' ? 'text-red-700' : 'text-[#084868]'
                          }`}
                        >
                          {job.status}
                        </td>
                        <td className="py-2 pr-4 text-right font-mono tabular-nums">{job.retryCount}</td>
                        <td className="py-2 pr-4 text-right font-mono tabular-nums">{job.itemsFetched}</td>
                        <td className="py-2 pr-4 text-right font-mono tabular-nums">{job.itemsInserted}</td>
                        <td className="py-2 pr-4 text-right font-mono tabular-nums">{job.duplicatesSkipped}</td>
                        <td className="py-2 text-slate-500 truncate max-w-md">
                          {job.errorMessage || 'Completed cleanly'}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'editorial' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#C19A52]/30 bg-[#FBF8F0] p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#142B45]">Research Editorial Desk</h3>
                <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-600">Review source-backed submissions before they enter public National Memory. AI summaries and scholarly discovery metadata are leads—not proof. Approval requires a human decision and recorded rationale.</p>
              </div>
              <span className="rounded-full border border-[#26745A]/20 bg-white px-3 py-1 text-[10px] font-semibold text-[#26745A]">{data.pendingRecords.length + data.disputedRecords.length} items in review</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white p-3"><div className="text-xl font-semibold tabular-nums text-[#142B45]">{data.pendingRecords.length}</div><div className="text-[11px] text-slate-500">Pending review</div></div>
              <div className="rounded-lg border border-slate-200 bg-white p-3"><div className="text-xl font-semibold tabular-nums text-amber-700">{data.disputedRecords.length}</div><div className="text-[11px] text-slate-500">Disputed</div></div>
              <div className="rounded-lg border border-slate-200 bg-white p-3"><div className="text-xl font-semibold text-[#142B45]">4</div><div className="text-[11px] text-slate-500">Required checks</div></div>
              <div className="rounded-lg border border-slate-200 bg-white p-3"><div className="text-xl font-semibold text-[#142B45]">Human</div><div className="text-[11px] text-slate-500">Final decision</div></div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {[
              { label: 'Original source', detail: 'Open the source URL and confirm it supports the specific claim.' },
              { label: 'Publisher and date', detail: 'Record the issuing organisation and actual publication date—not only the reporting period.' },
              { label: 'Geographic scope', detail: 'Confirm the source states the relevant country, region, city or other coverage.' },
              { label: 'Claim classification', detail: 'Distinguish verified fact, official announcement, estimate, forecast, opinion or disputed claim.' },
            ].map((item) => <div key={item.label} className="rounded-lg border border-slate-200 bg-white p-3"><div className="text-xs font-semibold text-[#142B45]">{item.label}</div><div className="mt-1 text-xs leading-5 text-slate-600">{item.detail}</div></div>)}
          </div>
          {data.pendingRecords.length + data.disputedRecords.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">The editorial queue is clear. New collected records will appear here only after they are saved to National Memory for review.</div>
          ) : [...data.disputedRecords, ...data.pendingRecords].map((rec) => {
            const missing = [!rec.sourceUrl && 'original source URL', !rec.sourceName && 'publisher', !rec.publishedAt && 'source publication date', !rec.geographicCoverage && 'geographic scope'].filter(Boolean) as string[];
            const ready = missing.length === 0;
            return (
              <article key={rec.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><VerificationLabel status={rec.verificationStatus} /><span className="text-[10px] text-slate-500">{rec.domain} · {rec.dataOrigin || 'origin unknown'}</span></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${ready ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{ready ? 'Metadata complete · inspect source' : 'Evidence incomplete'}</span></div>
                <h4 className="mt-3 text-sm font-semibold text-[#142B45]">{rec.title}</h4>
                <p className="mt-1 text-xs leading-5 text-slate-600">{rec.summary}</p>
                <dl className="mt-3 grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-2">
                  <div><dt className="text-slate-500">Publisher</dt><dd className="mt-0.5 font-medium text-slate-800">{rec.sourceName || 'Not recorded'}</dd></div>
                  <div><dt className="text-slate-500">Publication date</dt><dd className="mt-0.5 font-medium text-slate-800">{rec.publishedAt || 'Unknown'}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-slate-500">Original source</dt><dd className="mt-0.5 break-all">{rec.sourceUrl ? <a className="text-[#26745A] underline" href={rec.sourceUrl} target="_blank" rel="noreferrer">{rec.sourceUrl}</a> : 'Not recorded'}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-slate-500">Geographic scope</dt><dd className="mt-0.5 text-slate-800">{rec.geographicCoverage || 'Not recorded'}</dd></div>
                  {rec.reportingPeriod && <div className="sm:col-span-2"><dt className="text-slate-500">Reporting period (separate from publication date)</dt><dd className="mt-0.5 text-slate-800">{rec.reportingPeriod}</dd></div>}
                </dl>
                {missing.length > 0 && <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Before publication, obtain: {missing.join(', ')}. Reporting period cannot substitute for a missing publication date.</p>}
                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button type="button" onClick={() => handleVerifyRecord(rec.id, 'VERIFIED', 'published')} disabled={!ready || !!actionBusy} className="rounded-md bg-[#174C3C] px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Approve verified</button>
                  <button type="button" onClick={() => handleVerifyRecord(rec.id, 'CORROBORATED', 'published')} disabled={!ready || !!actionBusy} className="rounded-md border border-[#26745A]/40 px-3 py-2 text-xs font-semibold text-[#174C3C] disabled:cursor-not-allowed disabled:opacity-40">Publish corroborated</button>
                  <button type="button" onClick={() => handleVerifyRecord(rec.id, 'DISPUTED', 'published')} disabled={!!actionBusy} className="rounded-md border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-800 disabled:opacity-40">Flag disputed</button>
                  <button type="button" onClick={() => handleVerifyRecord(rec.id, 'UNVERIFIED', 'archived')} disabled={!!actionBusy} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Archive from review</button>
                </div>
              </article>
            );
          })}
          <p className="text-[11px] leading-5 text-slate-500">Every decision uses the existing authenticated admin verification endpoint and audit log. An editor must inspect the original source; metadata completeness alone is not proof.</p>
        </div>
      )}

      {tab === 'verification' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Pending & Disputed Verification Queue
            </h3>
            {data.pendingRecords.length === 0 && data.disputedRecords.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                No items awaiting editorial review. Run live collectors to ingest new items.
              </div>
            ) : (
              [...data.pendingRecords, ...data.disputedRecords].map((rec) => (
                <div key={rec.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <VerificationLabel status={rec.verificationStatus} />
                    <span className="font-mono tabular-nums text-slate-500">
                      {rec.dataOrigin || (rec.isSeedData ? 'seed_reference' : 'unknown')} · {rec.publishedAt}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">{rec.title}</h4>
                  <p className="text-xs text-slate-600">{rec.summary}</p>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                    <p>Publisher: {rec.sourceName || 'Unknown / not supplied'}</p>
                    <p>Source URL: {rec.sourceUrl || 'Not supplied'}</p>
                    <p>Publication date / reporting period: {rec.publishedAt || rec.reportingPeriod || 'Unknown / not supplied'}</p>
                    <p>Geographic scope: {rec.geographicCoverage || 'Unknown / not supplied'}</p>
                  </div>
                  {(!rec.sourceUrl || !rec.sourceName || !(rec.publishedAt || rec.reportingPeriod) || !rec.geographicCoverage) && (
                    <EvidenceIncompleteNotice
                      title="Evidence metadata is incomplete"
                      description="This item remains outside public factual retrieval. An editor must obtain and record the missing source details before publication."
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleVerifyRecord(rec.id, 'VERIFIED', 'published')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#084868] text-white text-xs rounded-md cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Approve Verified</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyRecord(rec.id, 'CORROBORATED', 'published')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 text-xs rounded-md cursor-pointer"
                    >
                      <span>Publish Corroborated</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyRecord(rec.id, 'DISPUTED', 'published')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-amber-300 text-amber-800 text-xs rounded-md cursor-pointer"
                    >
                      <span>Flag Disputed</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyRecord(rec.id, 'UNVERIFIED', 'archived')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-200 text-red-700 text-xs rounded-md cursor-pointer"
                    >
                      <XCircle className="w-3 h-3" />
                      <span>Archive</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleCreateRecord}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#084868]" />
              <span>Add Evidence-Backed Knowledge Record</span>
            </h3>
            <input
              required
              type="text"
              placeholder="Briefing title"
              value={newRecord.title}
              onChange={(e) => setNewRecord({ ...newRecord, title: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newRecord.domain}
                onChange={(e) => setNewRecord({ ...newRecord, domain: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              >
                <option value="discovery">Discovery & Culture</option>
                <option value="tourism">Tourism</option>
                <option value="economy">Economy</option>
                <option value="business">Business & Trade</option>
                <option value="investment">Investment</option>
                <option value="education">Education & Careers</option>
                <option value="health">Health & Society</option>
                <option value="living">Living & Working</option>
                <option value="news">News & Developments</option>
                <option value="infrastructure">Infrastructure & Projects</option>
                <option value="government">Government & Policy</option>
                <option value="agriculture">Agriculture & Resources</option>
              </select>
              <select
                value={newRecord.verificationStatus}
                onChange={(e) => setNewRecord({ ...newRecord, verificationStatus: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              >
                <option value="PENDING">PENDING REVIEW</option>
                <option value="PUBLISHED">SOURCE-REPORTED / PUBLISHED</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="text"
                placeholder="Region / geographic area"
                value={newRecord.region}
                onChange={(e) => setNewRecord({ ...newRecord, region: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                required
                type="text"
                placeholder="Geographic scope stated by source"
                value={newRecord.geographicCoverage}
                onChange={(e) => setNewRecord({ ...newRecord, geographicCoverage: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="Concise factual summary (min 20 chars)"
              value={newRecord.summary}
              onChange={(e) => setNewRecord({ ...newRecord, summary: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <textarea
              required
              rows={4}
              placeholder="Detailed evidence-based content (min 40 chars)"
              value={newRecord.content}
              onChange={(e) => setNewRecord({ ...newRecord, content: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="text"
                placeholder="Publisher / Source Name"
                value={newRecord.sourceName}
                onChange={(e) => setNewRecord({ ...newRecord, sourceName: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                required
                type="date"
                value={newRecord.publishedAt}
                onChange={(e) => setNewRecord({ ...newRecord, publishedAt: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <input
              required
              type="url"
              placeholder="https://official-source-url..."
              value={newRecord.sourceUrl}
              onChange={(e) => setNewRecord({ ...newRecord, sourceUrl: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <button
              type="submit"
              disabled={actionBusy === 'create-record'}
              className="w-full py-2 bg-[#084868] text-white text-xs font-semibold rounded-lg hover:bg-[#06364F] cursor-pointer"
            >
              Publish Record
            </button>
          </form>
        </div>
      )}

      {tab === 'announcements' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <form onSubmit={handleCreateAnnouncement} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Publish a platform announcement</h3>
              <p className="text-xs text-slate-500 mt-1">Announcements are stored in National Memory, retain source evidence and appear across the public KAKU platform after publication.</p>
            </div>
            <input required minLength={5} maxLength={240} value={announcementDraft.title} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, title: e.target.value })} placeholder="Announcement title" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
            <textarea required minLength={20} maxLength={600} rows={2} value={announcementDraft.summary} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, summary: e.target.value })} placeholder="Short announcement summary" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
            <textarea required minLength={40} maxLength={5000} rows={5} value={announcementDraft.content} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, content: e.target.value })} placeholder="Full announcement content" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              <input required minLength={2} value={announcementDraft.sourcePublisher} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, sourcePublisher: e.target.value })} placeholder="Publisher / issuing organization" className="px-3 py-2 text-xs border border-slate-200 rounded-lg" />
              <input required type="date" value={announcementDraft.publishedAt} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, publishedAt: e.target.value })} className="px-3 py-2 text-xs border border-slate-200 rounded-lg" />
            </div>
            <input required type="url" value={announcementDraft.sourceUrl} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, sourceUrl: e.target.value })} placeholder="Evidence source URL" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
            <input required minLength={2} value={announcementDraft.geographicScope} onChange={(e) => setAnnouncementDraft({ ...announcementDraft, geographicScope: e.target.value })} placeholder="Geographic scope (e.g. national / named region)" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
            <p className="text-[11px] text-slate-500">The announcement is labelled source-reported/published, not independently verified. Use the cited source as the evidence basis.</p>
            <button type="submit" disabled={actionBusy === 'create-announcement'} className="w-full py-2 bg-[#084868] text-white text-xs font-semibold rounded-lg disabled:opacity-50">{actionBusy === 'create-announcement' ? 'Publishing…' : 'Publish announcement'}</button>
          </form>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Published announcements</h3>
            {data.announcements.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No published announcements are recorded.</p>
            ) : data.announcements.map((item) => (
              <article key={item.id} className="border-b border-slate-100 pb-3 last:border-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wide text-[#084868]">Source-reported · {item.publishedAt}</span>
                  <button type="button" disabled={!!actionBusy} onClick={() => handleVerifyRecord(item.id, 'UNVERIFIED', 'archived')} className="text-[11px] text-red-700 border border-red-200 rounded px-2 py-1">Archive</button>
                </div>
                <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
                <p className="text-xs text-slate-600">{item.summary}</p>
                <p className="text-[11px] text-slate-500">{item.sourceName} · {item.geographicCoverage || 'Geographic scope unknown'}</p>
                <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-[11px] text-[#084868] underline break-all">Open evidence source</a>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'commercial' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900">Commercial listing review</h3>
            <p className="text-xs text-slate-500 mt-1">
              Listings remain private while pending. Publishing means source-reported and evidence-backed; it does not mean independently verified. Sponsored placements remain separately disclosed and excluded from factual rankings.
            </p>
          </div>
          {commercialListings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              No commercial listings have been submitted. New listings will appear here after an authorized evidence-backed submission.
            </div>
          ) : commercialListings.map((listing) => (
            <article key={listing.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">{listing.name}</h4>
                    <span className="text-[10px] rounded bg-slate-100 px-2 py-1 uppercase tracking-wide text-slate-600">{listing.status.replace(/_/g, ' ')}</span>
                    {listing.isSponsored && <span className="text-[10px] rounded bg-amber-50 px-2 py-1 text-amber-800">Sponsored · disclosed</span>}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{listing.listingType.replace(/_/g, ' ')} · {listing.sector} · {listing.region}</p>
                </div>
                <span className="text-[10px] text-slate-500">Record #{listing.id} · {listing.verificationStatus}</span>
              </div>
              <p className="text-xs text-slate-700">{listing.summary}</p>
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                <p>Publisher: {listing.sourceName || 'Unknown / not supplied'}</p>
                <p>Source publication date: {listing.sourcePublishedAt || 'Unknown / not supplied'}</p>
                <p>Geographic scope: {listing.geographicScope || 'Unknown / not supplied'}</p>
                <p>Disclosure: {listing.disclosureLabel || (listing.isSponsored ? 'Disclosure not supplied' : 'Not sponsored')}</p>
                {listing.sourceUrl ? <a href={listing.sourceUrl} target="_blank" rel="noreferrer" className="inline-block underline text-[#084868] break-all">Open evidence source</a> : <p>Evidence URL: Not supplied</p>}
                {listing.websiteUrl && <a href={listing.websiteUrl} target="_blank" rel="noreferrer" className="inline-block underline text-[#084868] break-all">Open listing website</a>}
              </div>
              <div className="flex flex-wrap gap-2">
                {listing.status !== 'active' && (
                  <button type="button" disabled={!!actionBusy} onClick={() => handleReviewCommercialListing(listing, 'active')} className="px-3 py-1.5 rounded-md bg-[#084868] text-white text-xs disabled:opacity-50">Publish with evidence</button>
                )}
                {listing.status !== 'rejected' && (
                  <button type="button" disabled={!!actionBusy} onClick={() => handleReviewCommercialListing(listing, 'rejected')} className="px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 text-xs disabled:opacity-50">Reject</button>
                )}
                {listing.status !== 'archived' && (
                  <button type="button" disabled={!!actionBusy} onClick={() => handleReviewCommercialListing(listing, 'archived')} className="px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 text-xs disabled:opacity-50">Archive</button>
                )}
                {(listing.status === 'rejected' || listing.status === 'archived') && (
                  <button type="button" disabled={!!actionBusy} onClick={() => handleReviewCommercialListing(listing, 'pending_review')} className="px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 text-xs disabled:opacity-50">Return to review</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'submissions' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Community, Institution & Regional Knowledge Submissions
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Submitted updates remain in pending review until an editor verifies external sources.
            </p>
          </div>
          {submissions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No community or institutional submissions received yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {submissions.map((sub) => (
                <div key={sub.id} className="py-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#084868] uppercase tracking-wide">
                      {sub.submissionType.replace('_', ' ')} · {sub.domain} · {sub.region}
                    </span>
                    <span
                      className={`font-mono font-semibold ${
                        sub.status === 'approved'
                          ? 'text-emerald-700'
                          : sub.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">{sub.title}</h4>
                  <p className="text-slate-600">{sub.summary}</p>
                  <p className="text-slate-500">
                    Submitted by {sub.submitterName} ({sub.submitterEmail})
                    {sub.organizationName ? ` · Org: ${sub.organizationName}` : ''}
                  </p>
                  <div className="rounded-md bg-slate-50 p-2 text-slate-600 space-y-1">
                    <p>Publisher: {sub.sourcePublisher || 'Unknown / not supplied'}</p>
                    <p>Source: {sub.sourceUrl || 'Not supplied'}</p>
                    <p>Publication date: {sub.sourcePublishedAt || 'Unknown / not supplied'}</p>
                    <p>Geographic scope: {sub.geographicScope || 'Unknown / not supplied'}</p>
                  </div>
                  {sub.status === 'pending_review' && (
                    <>
                    {sub.submissionType === 'business_listing' ? (
                      <p className="text-amber-800">Business listings must use the dedicated business verification workflow.</p>
                    ) : (!sub.sourceUrl || !sub.sourcePublisher || !sub.sourcePublishedAt || !sub.geographicScope) ? (
                      <p className="text-amber-800">Approval is blocked until source URL, publisher, publication date and geographic scope are supplied.</p>
                    ) : null}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={
                          actionBusy === `sub-${sub.id}` ||
                          sub.submissionType === 'business_listing' ||
                          !sub.sourceUrl || !sub.sourcePublisher ||
                          !sub.sourcePublishedAt || !sub.geographicScope
                        }
                        onClick={() =>
                          handleReviewSubmission(sub.id, 'approved', 'Evidence reviewed by editorial desk')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#084868] text-white rounded-md cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy === `sub-${sub.id}`}
                        onClick={() =>
                          handleReviewSubmission(sub.id, 'rejected', 'Insufficient verifiable source')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-200 text-red-700 rounded-md cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Reject</span>
                      </button>
                    </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'tourism' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">National Tourism Destination Intake</h3>
              <p className="text-xs text-slate-500 mt-0.5">Review source-backed suggestions. Approval authorizes a separate editorial import; it does not publish a destination.</p>
            </div>
            <div className="flex items-center gap-2">
              <select value={tourismStatus} onChange={(event) => setTourismStatus(event.target.value as typeof tourismStatus)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                <option value="pending_review">Pending review</option><option value="needs_more_evidence">Needs more evidence</option><option value="possible_duplicate">Possible duplicates</option><option value="approved_for_editorial_import">Approved for editorial import</option><option value="rejected">Rejected</option>
              </select>
              <button type="button" onClick={() => void loadAdminData()} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#084868]">Load queue</button>
            </div>
          </div>
          {tourismIntake.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">No pending tourism destination suggestions.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tourismIntake.map((item) => (
                <article key={item.id} className="py-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold uppercase tracking-wide text-[#084868]">{item.category} · {item.region}</span>
                    <span className="rounded-full bg-amber-50 px-2 py-1 font-semibold text-amber-800">{item.status}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
                  <p className="text-slate-600">{item.summary}</p>
                  <p className="text-slate-500">Location: {[item.zone, item.woreda, item.locality, item.kebele, item.village].filter(Boolean).join(' · ') || 'Administrative locality not yet supplied'} · Settlement: {item.settlementType}</p>
                  <p className="text-slate-500">Coordinates: {item.latitude != null && item.longitude != null ? `${item.latitude}, ${item.longitude}` : 'Not supplied'}</p>
                  <p className="text-slate-500">Evidence: {item.sourceName} · <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[#084868] underline break-all">Open original source</a>{item.sourcePublishedAt ? ` · Published: ${item.sourcePublishedAt}` : ''}</p>
                  {item.evidenceNotes && <p className="text-slate-600">Evidence notes: {item.evidenceNotes}</p>}
                  <p className="text-slate-500">Submitted by {item.submitterName} ({item.submitterEmail}) · {new Date(item.createdAt).toLocaleString()}</p>
                  {item.duplicateCandidateId != null && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-amber-900">Possible duplicate of {item.duplicateCandidateType === 'public_catalogue' ? 'an existing public destination profile' : 'another intake submission'} #{item.duplicateCandidateId}. Compare records before deciding.</p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" disabled={actionBusy === `tourism-${item.id}`} onClick={() => handleReviewTourismIntake(item.id, 'needs_more_evidence', 'Additional independent evidence is required before editorial import.')} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-slate-700 disabled:opacity-50">Request more evidence</button>
                    <button type="button" disabled={actionBusy === `tourism-${item.id}`} onClick={() => handleReviewTourismIntake(item.id, 'possible_duplicate', 'Possible duplicate flagged for manual comparison.')} className="rounded-md border border-amber-200 px-2.5 py-1.5 text-amber-800 disabled:opacity-50">Flag duplicate</button>
                    <button type="button" disabled={actionBusy === `tourism-${item.id}`} onClick={() => handleReviewTourismIntake(item.id, 'approved_for_editorial_import', 'Evidence reviewed. Approved for separate editorial import; not published.')} className="rounded-md bg-[#084868] px-2.5 py-1.5 text-white disabled:opacity-50">Approve for import</button>
                    <button type="button" disabled={actionBusy === `tourism-${item.id}`} onClick={() => handleReviewTourismIntake(item.id, 'rejected', 'The submitted evidence does not support inclusion at this time.')} className="rounded-md border border-red-200 px-2.5 py-1.5 text-red-700 disabled:opacity-50">Reject</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'projects' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Region</th>
                <th className="py-3 px-4">Controlled Status</th>
                <th className="py-3 px-4">Verified Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.projects.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-semibold text-slate-900">{p.name}</td>
                  <td className="py-3 px-4 text-slate-600">{p.region}</td>
                  <td className="py-3 px-4">
                    <select
                      value={p.status}
                      disabled={actionBusy === `proj-${p.id}`}
                      onChange={(e) => handleUpdateProjectStatus(p, e.target.value)}
                      className="px-2.5 py-1 border border-slate-200 rounded-md text-xs bg-white"
                    >
                      {[
                        'Proposed',
                        'Announced',
                        'Under review',
                        'Approved',
                        'Financing secured',
                        'Procurement',
                        'Construction started',
                        'Under construction',
                        'Suspended',
                        'Completed',
                        'Operational',
                        'Cancelled',
                        'Unknown or disputed',
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                    {p.lastVerifiedAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'memory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={handleReviseMemory} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Revise National Memory Record (Immutable History)</h3>
              <p className="text-xs text-slate-500 mt-1">
                Preserves the previous version in knowledge_record_versions before incrementing the record version.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <input
                type="number"
                min={1}
                value={memoryIdInput}
                onChange={(e) => setMemoryIdInput(e.target.value)}
                placeholder="Record ID (e.g. 1)"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <select
                value={revisionStatus}
                onChange={(e) => setRevisionStatus(e.target.value as typeof revisionStatus)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="VERIFIED">VERIFIED</option>
                <option value="CORROBORATED">CORROBORATED</option>
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="DISPUTED">DISPUTED</option>
                <option value="OUTDATED">OUTDATED</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={revisionReason}
              onChange={(e) => setRevisionReason(e.target.value)}
              placeholder="Audit reason for correction or status update..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <button
              type="submit"
              disabled={actionBusy === 'revise-memory'}
              className="px-4 py-2 text-xs font-semibold bg-[#084868] text-white rounded-lg cursor-pointer disabled:opacity-50"
            >
              {actionBusy === 'revise-memory' ? 'Archiving Revision...' : 'Record Versioned Update'}
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">International Benchmarking Sync (World Bank WDI)</h3>
              <p className="text-xs text-slate-500 mt-1">
                Refreshes Ethiopia (ETH) and peer countries (KEN, RWA, GHA, MAR, VNM) across compatible World Bank WDI indicators.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncBenchmarks}
              disabled={actionBusy === 'sync-benchmarks'}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#084868] text-white rounded-lg cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${actionBusy === 'sync-benchmarks' ? 'animate-spin' : ''}`} />
              <span>{actionBusy === 'sync-benchmarks' ? 'Syncing WDI Series...' : 'Sync World Bank Benchmarks Now'}</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'qa' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                10-Question Ethiopian Knowledge Retrieval Benchmark
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tests real database retrieval coverage, source diversity, and citation readiness.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunQaBenchmark}
              disabled={actionBusy === 'qa-run'}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#084868] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{actionBusy === 'qa-run' ? 'Running...' : 'Run Benchmark'}</span>
            </button>
          </div>

          {qaResult && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-[#084868] font-mono tabular-nums">
                Retrieval Pass Rate: {qaResult.passed} / {qaResult.total} questions matched verified
                evidence
              </p>
              <div className="divide-y divide-slate-100">
                {qaResult.results.map((r, i) => (
                  <div key={i} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                    <div>
                      <p className="font-medium text-slate-900">
                        {i + 1}. {r.question}
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        {r.topSources.map((s) => `${s.sourceName} (${s.verificationStatus})`).join(' · ') ||
                          'No internal match'}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        r.passedRetrieval ? 'text-[#084868]' : 'text-red-600'
                      }`}
                    >
                      {r.passedRetrieval ? `PASS (${r.matchedCount})` : 'MISS'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          {profile?.role !== 'admin' ? (
            <div className="p-6 text-xs text-slate-500">
              User role and commercial tier management requires Administrator privileges.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Commercial Tier</th>
                  <th className="py-3 px-4 text-right">Daily Usage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{u.email}</div>
                      <div className="text-slate-500">{u.displayName || u.uid}</div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleUserTierUpdate(u.id, e.target.value, u.tier)}
                        className="px-2 py-1 border border-slate-200 rounded bg-white"
                      >
                        <option value="public">public</option>
                        <option value="analyst">analyst</option>
                        <option value="editor">editor</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.tier}
                        onChange={(e) => handleUserTierUpdate(u.id, u.role, e.target.value)}
                        className="px-2 py-1 border border-slate-200 rounded bg-white"
                      >
                        <option value="KAKU_PUBLIC">KAKU_PUBLIC</option>
                        <option value="KAKU_PRO">KAKU_PRO</option>
                        <option value="KAKU_BUSINESS">KAKU_BUSINESS</option>
                        <option value="KAKU_TRADE">KAKU_TRADE</option>
                        <option value="KAKU_INVESTMENT">KAKU_INVESTMENT</option>
                        <option value="KAKU_ENTERPRISE">KAKU_ENTERPRISE</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {u.queriesUsedToday} / {u.dailyQueryLimit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Editorial & Security Audit Logs</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {data.auditLogs.length === 0 ? (
              <p className="text-slate-500 py-4">No editorial actions recorded yet.</p>
            ) : (
              data.auditLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-[#084868]">{log.action}</span>
                    <span className="text-slate-600">
                      {' '}
                      on {log.targetType} #{log.targetId} by {log.actorEmail}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-400">
                    {new Date(log.createdAt).toISOString().slice(0, 19).replace('T', ' ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
