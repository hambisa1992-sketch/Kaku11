import { apiFetch } from '../lib/api';
import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Globe,
  Loader2,
  Mic,
  MicOff,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AiResearchResult } from '../types/kaku';
import { VerificationLabel } from './VerificationLabel';

const EXAMPLE_QUESTIONS = [
  'How can I invest in Ethiopia?',
  "What are Ethiopia's major exports?",
  "Discover Ethiopia's tourism destinations.",
  'What national development projects are underway?',
  'Compare perspectives on Ethiopia’s 2024 exchange rate reform.',
];

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function SafeMarkdownView({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-700">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-base font-semibold text-slate-900 pt-2 font-editorial">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="text-lg font-semibold text-[#084868] pt-3 font-editorial">
              {line.slice(3)}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h3 key={idx} className="text-xl font-semibold text-[#084868] pt-3 font-editorial">
              {line.slice(2)}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#2592B1] shrink-0" />
              <span>{renderInlineFormatting(line.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(line)) {
          const match = line.match(/^(\d+\.)\s+(.*)$/);
          if (match) {
            return (
              <div key={idx} className="flex items-start gap-2.5 pl-1">
                <span className="font-mono text-xs font-semibold text-[#084868] mt-1 shrink-0 tabular-nums">
                  {match[1]}
                </span>
                <span>{renderInlineFormatting(match[2])}</span>
              </div>
            );
          }
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function ResearchAssistant({
  externalPrompt,
}: {
  externalPrompt?: { text: string; key: number } | null;
}) {
  const { getIdToken } = useAuth();
  const [question, setQuestion] = useState('');
  const [language, setLanguage] = useState<'en' | 'am' | 'om'>('en');
  const [useWebGrounding, setUseWebGrounding] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiResearchResult | null>(null);
  const [listening, setListening] = useState(false);

  const runQuery = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (trimmed.length < 3) {
      setError('Please enter at least 3 characters.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getIdToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await apiFetch('/api/ai/research', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          question: trimmed,
          language,
          useWebGrounding,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Research request failed.');
      }

      setResult(data as AiResearchResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach KAKU AI Engine.');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (externalPrompt && externalPrompt.text) {
      setQuestion(externalPrompt.text);
      runQuery(externalPrompt.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt?.key]);

  const speechAvailable =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const handleVoiceInput = () => {
    if (!speechAvailable || listening) return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition;

    if (!SpeechRec) return;

    const recognition = new SpeechRec();
    recognition.lang = language === 'am' ? 'am-ET' : language === 'om' ? 'om-ET' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuestion(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runQuery(question);
  };

  return (
    <div id="ai-research-workspace" className="space-y-6">
      <section aria-labelledby="kaku-research-resources" className="rounded-xl border border-[#C19A52]/35 bg-[#FBF8F0] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="kaku-research-resources" className="text-sm font-semibold text-[#142B45]">Research Intelligence Network</h3>
            <p className="mt-1 text-xs text-slate-600">Use specialist research tools alongside KAKU's evidence review. External findings are not automatically verified or published.</p>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#26745A] border border-[#26745A]/20">Free-access tools · limits apply</span>
        </div>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <a href="https://www.perplexity.ai/" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 bg-white p-3 hover:border-[#C19A52]">
            <span className="block text-xs font-semibold text-slate-900">Perplexity</span><span className="mt-1 block text-[11px] text-slate-600">Current web discovery · manual research</span>
          </a>
          <a href="https://notebooklm.google.com/" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 bg-white p-3 hover:border-[#C19A52]">
            <span className="block text-xs font-semibold text-slate-900">NotebookLM</span><span className="mt-1 block text-[11px] text-slate-600">Analyse uploaded reports and source collections</span>
          </a>
          <a href="https://elicit.com/" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 bg-white p-3 hover:border-[#C19A52]">
            <span className="block text-xs font-semibold text-slate-900">Elicit</span><span className="mt-1 block text-[11px] text-slate-600">Academic literature discovery and review</span>
          </a>
          <a href="https://openalex.org/" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 bg-white p-3 hover:border-[#C19A52]">
            <span className="block text-xs font-semibold text-slate-900">OpenAlex</span><span className="mt-1 block text-[11px] text-slate-600">Automatic scholarly discovery in KAKU</span>
          </a>
        </div>
        <p className="mt-3 text-[10px] text-slate-500">Gemini is KAKU's existing synthesis engine. Perplexity API access is not included in its free web plan; NotebookLM and Elicit are researcher workspaces, not connected APIs.</p>
      </section>
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label htmlFor="kaku-ai-input" className="text-sm font-semibold text-slate-900">
              Ask KAKU Ethiopia Research Assistant
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg text-xs">
                {(
                  [
                    { id: 'en', label: 'English' },
                    { id: 'am', label: 'አማርኛ' },
                    { id: 'om', label: 'Afaan Oromoo' },
                  ] as const
                ).map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setLanguage(lang.id)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      language === lang.id
                        ? 'bg-white text-[#084868] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setUseWebGrounding((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  useWebGrounding
                    ? 'border-[#2592B1]/40 bg-[#2592B1]/10 text-[#084868]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{useWebGrounding ? 'Request Live Web Search' : 'Database Only'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="kaku-ai-input"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="What would you like to know about Ethiopia?"
                className="w-full pl-10 pr-12 py-3 text-sm sm:text-base bg-[#F8FAFB] border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#084868]"
              />
              {speechAvailable && (
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  title="Voice search"
                  aria-label="Voice input"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-500 hover:text-[#084868] hover:bg-slate-100 cursor-pointer"
                >
                  {listening ? (
                    <MicOff className="w-4 h-4 text-amber-600" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#084868] text-white text-sm font-semibold rounded-lg hover:bg-[#06364F] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Researching...</span>
                </>
              ) : (
                <>
                  <span>Research</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Example queries:</span>
            {EXAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setQuestion(q);
                  runQuery(q);
                }}
                className="text-left text-[#084868] hover:text-[#2592B1] underline underline-offset-4 decoration-slate-300 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </form>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <VerificationLabel status={result.confidenceLabel} />
              {result.answerClassification && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium capitalize">
                    {result.answerClassification.replace(/_/g, ' ')}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="capitalize">Domain: {result.domainDetected}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {result.evidenceMatchedCount} KAKU records matched
              </span>
              <span aria-hidden="true">·</span>
              <span className={result.providerModel === 'evidence-only-fallback' ? 'text-amber-700 font-medium' : result.usedWebGrounding ? 'text-[#084868] font-medium' : 'text-slate-600 font-medium'}>
                {result.providerModel === 'evidence-only-fallback'
                  ? 'Evidence-only response · AI provider unavailable'
                  : result.usedWebGrounding
                    ? 'Live web sources used'
                    : 'No live web sources used · KAKU records only'}
              </span>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {result.latencyMs} ms
            </span>
          </div>

          {result.providerModel === 'evidence-only-fallback' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <strong className="font-semibold">AI service fallback: </strong>
              KAKU is showing retrieved evidence and known information gaps without generative synthesis. This is not a completed AI research answer.
            </div>
          )}

          {result.contradictionsOrGaps && (
            <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-3.5 text-xs sm:text-sm text-amber-900">
              <strong className="font-semibold">Verification Notice: </strong>
              {result.contradictionsOrGaps}
            </div>
          )}

          {result.missingInformationNote && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1">
              <div>
                <strong className="font-semibold text-slate-900">Coverage & Missing Information Note: </strong>
                {result.missingInformationNote}
              </div>
              {result.responsibleInstitutions && result.responsibleInstitutions.length > 0 && (
                <div>
                  <strong className="font-semibold text-slate-900">Authoritative Institutions to Check: </strong>
                  {result.responsibleInstitutions.join(' · ')}
                </div>
              )}
            </div>
          )}

          <div className="max-w-3xl">
            <SafeMarkdownView content={result.answer} />
          </div>

          {result.epistemicBreakdown &&
            (result.epistemicBreakdown.documentedFacts.length > 0 ||
              result.epistemicBreakdown.evidenceBasedInferences.length > 0 ||
              result.epistemicBreakdown.aiHypotheses.length > 0 ||
              result.epistemicBreakdown.missingInformation.length > 0) && (
              <div className="border-t border-slate-100 pt-5 space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Epistemic Evidence Separation
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {result.epistemicBreakdown.documentedFacts.length > 0 && (
                    <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-1">
                      <span className="font-semibold text-emerald-900 block uppercase tracking-wide text-[11px]">
                        Documented Facts
                      </span>
                      <ul className="space-y-1 text-emerald-950">
                        {result.epistemicBreakdown.documentedFacts.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.epistemicBreakdown.evidenceBasedInferences.length > 0 && (
                    <div className="p-3.5 rounded-lg bg-sky-50/70 border border-sky-200 space-y-1">
                      <span className="font-semibold text-sky-900 block uppercase tracking-wide text-[11px]">
                        Evidence-Based Inferences
                      </span>
                      <ul className="space-y-1 text-sky-950">
                        {result.epistemicBreakdown.evidenceBasedInferences.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.epistemicBreakdown.aiHypotheses.length > 0 && (
                    <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1">
                      <span className="font-semibold text-amber-900 block uppercase tracking-wide text-[11px]">
                        AI-Generated Hypotheses (Unverified)
                      </span>
                      <ul className="space-y-1 text-amber-950">
                        {result.epistemicBreakdown.aiHypotheses.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.epistemicBreakdown.missingInformation.length > 0 && (
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                      <span className="font-semibold text-slate-900 block uppercase tracking-wide text-[11px]">
                        Missing Information & Gaps
                      </span>
                      <ul className="space-y-1 text-slate-700">
                        {result.epistemicBreakdown.missingInformation.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                {result.governanceNotice && (
                  <p className="text-[11px] text-slate-500">{result.governanceNotice}</p>
                )}
              </div>
            )}

          {result.graphRelationships && result.graphRelationships.length > 0 && (
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Cross-Domain Knowledge Graph Connections ({result.graphRelationships.length})
              </h4>
              {result.matchedEntities && result.matchedEntities.length > 0 && (
                <p className="text-xs text-slate-600">
                  Resolved Canonical Entities:{' '}
                  <span className="font-medium text-[#084868]">
                    {result.matchedEntities.map((e) => e.name).join(' · ')}
                  </span>
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {result.graphRelationships.slice(0, 6).map((rel, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-[#F8FAFB] border border-slate-200 text-xs space-y-1"
                  >
                    <div className="font-medium text-slate-900">
                      {rel.fromName}{' '}
                      <span className="font-mono text-[#2592B1]">
                        ({rel.relationType.replace('_', ' ')})
                      </span>{' '}
                      {rel.toName}
                    </div>
                    <p className="text-slate-600">{rel.evidenceSummary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.citations.length > 0 && (
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Traced Sources & Publication Dates ({result.citations.length})
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.citations.map((cit, index) => (
                  <a
                    key={`${cit.url}-${index}`}
                    href={cit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-3 p-3.5 rounded-lg border border-slate-200 hover:border-[#2592B1] bg-[#F8FAFB] transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-900 line-clamp-1">
                        [{index + 1}] {cit.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {cit.sourceName} · {cit.publishedAt} · {cit.verificationStatus}
                      </p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {result.nextSteps.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Recommended Next Steps
              </p>
              <ul className="space-y-1 text-xs sm:text-sm text-slate-600">
                {result.nextSteps.map((step, i) => (
                  <li key={i}>• {step}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
