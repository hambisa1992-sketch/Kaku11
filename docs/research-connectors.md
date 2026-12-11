# KAKU Ethiopia — Free Research Connectors

## Integration policy

KAKU is an evidence-led national knowledge and intelligence platform. External AI tools are research aids, not authorities. No model output or search result is automatically published as a KAKU fact.

## Connector readiness

| Tool | Role | Integration status | Cost boundary |
|---|---|---|---|
| Google Gemini | KAKU synthesis, multilingual answers, optional Google Search grounding | Existing server-side integration via GEMINI_API_KEY | Google AI Studio API has a limited free tier; quotas and model eligibility vary |
| OpenAlex | Scholarly work discovery and metadata | Direct server-side API connector; no API key required for basic use | Free API access, subject to rate limits and terms |
| NotebookLM | Researcher workspace for uploaded official reports and source collections | External researcher workflow; no public general-purpose API assumed | Free consumer access subject to account/product limits |
| Elicit | Literature discovery and structured paper review | External researcher workflow; no public general-purpose API assumed | Free tier is limited |
| Perplexity | Manual current-web research and source discovery | External researcher workflow; API not enabled | Web product has a free tier; API is separately priced |

## Research workflow

1. Search internal KAKU records and the Knowledge Graph.
2. Retrieve relevant scholarly discovery candidates from OpenAlex.
3. Use Gemini to synthesise the retrieved evidence; clearly label its model and grounding status.
4. Researchers may use NotebookLM for source-grounded document analysis, Elicit for literature review, and Perplexity for additional web discovery.
5. Capture original source URLs, publisher, actual publication date, reporting period and geographic scope.
6. Submit new records to editorial review. OpenAlex metadata and AI summaries remain UNVERIFIED until a human checks the original work.

## Free-tier and privacy rules

- Never put provider API keys in browser code or VITE_ variables.
- Keep Gemini credentials only in the server environment.
- OpenAlex is called server-side with a fixed HTTPS endpoint, bounded result count and timeout.
- Do not send private KAKU editorial records or personal data to consumer research tools.
- Do not silently fall back from live web grounding to an ungrounded answer. Report the capability used.
- Provider free tiers, quotas and terms can change; verify before enabling production workloads.

## Future API adapters

Perplexity API integration requires a separately provisioned API key and billing review. NotebookLM and Elicit are not treated as API providers unless their official public API availability and terms are confirmed. Do not automate their consumer websites or scrape logged-in sessions.
