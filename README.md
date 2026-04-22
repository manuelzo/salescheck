# SalesCheck — Sales Health Check Assessment

A free mini-assessment that evaluates the commercial health of SMEs across 5 dimensions (Strategy, Processes, Tools, Team, KPIs). Users answer 10 open-ended questions, and an AI pipeline scores their responses, analyses market context, and generates a personalized report delivered via email.

## Architecture

```
Frontend (Static SPA)  ──HTTP/JSON──>  n8n (self-hosted)  ──>  LLM APIs
       │                                      │                    │
       v                                      v              ┌─────┼─────────┐
  Supabase Auth SDK               Supabase REST API          │     │         │
  (client-side login)             (JWT validation,      Anthropic  Perplexity
                                   read/write)          (scoring   (market
                                                        + report)  research)
```

### AI Pipeline — Single LLM Call with Extended Thinking

1. **Perplexity Search** — 2 parallel web searches for market data and competitor analysis
2. **LLM Extended Thinking** (Claude Sonnet) — single call that produces:
   - Quantitative scoring (q1-q10, scale 1-5 with rubric)
   - Market context analysis (A1)
   - Strategic coherence analysis (A2)
   - Challenge diagnosis and blind spots (A3)
   - Qualitative Markdown report (500-800 words)
3. **Deterministic Scoring** — weighted averages per dimension, gap calculation, top 3 priorities
4. **HTML Email** — full report sent via Resend API

## Alternative Implementation: CrewAI

An alternative Python implementation of the same assessment pipeline is available in the [`crew-ai alternative implementation/`](./crew-ai%20alternative%20implementation/) folder.

### What is CrewAI

[CrewAI](https://www.crewai.com) is a Python framework for orchestrating multiple AI agents that collaborate to complete complex tasks. Instead of a single monolithic LLM call, you define a **crew** of specialized agents — each with a distinct role, backstory, and set of tools — and assign them tasks that execute sequentially or in parallel. Each agent reasons independently and passes its output as context to the next, building a cumulative chain of intelligence.

### Approach comparison

| Dimension | n8n (this repo) | CrewAI (alternative) |
|---|---|---|
| **Paradigm** | Visual workflow automation | Code-first multi-agent orchestration |
| **AI call strategy** | Single LLM call with extended thinking (Claude Sonnet) | 5 specialized agents, each with a focused prompt |
| **Orchestration** | n8n nodes wired visually; no Python required | Python codebase (`main.py`, `agents.py`, `tasks.py`) |
| **Market research** | 2 parallel Perplexity HTTP requests via n8n nodes | Perplexity tool injected into the Market Researcher agent |
| **Deterministic scoring** | JavaScript inside an n8n Code node | `calcolo.py` Python module with Pydantic validation |
| **Output** | HTML email via Resend + Supabase persistence | Timestamped JSON file + Markdown report on disk |
| **Ops model** | Requires a running n8n instance (self-hosted or cloud) | Runs locally with `python main.py` |
| **Best for** | Production deployments, non-technical operators | Research, prototyping, agent experimentation |

The n8n version is the **production pipeline** — it handles auth, database persistence, and email delivery end-to-end. The CrewAI version demonstrates how the same analytical logic can be expressed as an autonomous multi-agent system, and is useful for understanding the reasoning chain or experimenting with different models and agent configurations.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5 + Vanilla JS (ES modules), no build step |
| Styling | Tailwind CSS (Play CDN) |
| Charts | Chart.js (radar chart, progress bars) |
| Auth | Supabase Auth (JS SDK via CDN) |
| Backend/API | n8n (self-hosted, webhook nodes) |
| Database | Supabase PostgreSQL (with Row Level Security) |
| AI — Scoring + Report | Claude Sonnet (Anthropic API, extended thinking) |
| AI — Market Research | Perplexity sonar |
| Email | Resend API |

## Prerequisites

Before starting, you need accounts and credentials for:

- **[Supabase](https://supabase.com)** — free tier works. You need: project URL, anon key, and a database table
- **[n8n](https://n8n.io)** — self-hosted (Docker) or n8n Cloud. Must support webhook nodes
- **[Anthropic](https://console.anthropic.com)** — API key for Claude (used for scoring and report generation)
- **[Perplexity](https://www.perplexity.ai)** — API key for web search (market research)

---

## 0. Initial Configuration

### 0.1 Environment Variables

Create a `.env` file in the root directory by copying the example file:

```bash
cp .env.example .env
```

Open the `.env` file and fill in your API keys and secrets:

```text
# SERVICES API KEYS
ANTHROPIC_API_KEY=your-anthropic-api-key-here
OPENAI_API_KEY=your-openai-api-key-here
GOOGLE_API_KEY=your-google-api-key-here

# AUTHENTICATION
JWT_SECRET_KEY=your-super-secret-key-change-this-in-production
```

> **Note**: These variables are mainly used for the n8n workflow configuration and local environment setup. The frontend uses separate configuration files (see section 3).
- **[Resend](https://resend.com)** — API key for sending emails. Requires a verified domain
- **A web server** — any static file server (Nginx, Apache, Vercel, Netlify, or a local dev server)

---

## 1. Database Setup (Supabase)

### 1.1 Create the `assessments` Table

In the Supabase SQL Editor, run:

```sql
CREATE TABLE assessments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  schema_version VARCHAR(10) NOT NULL DEFAULT '1.0',
  answers JSONB NOT NULL,
  ai_evaluations JSONB,
  scores JSONB,
  ai_report TEXT,
  ai_model_eval VARCHAR(50),
  ai_model_report VARCHAR(50),
  language VARCHAR(5) DEFAULT 'it',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_see_own_data" ON assessments
  FOR ALL USING (auth.uid() = user_id);

CREATE INDEX idx_assessments_user ON assessments(user_id);
```

### 1.2 Configure Authentication

1. In Supabase Dashboard > Authentication > Settings:
   - Enable the **Email** provider
   - Set **Site URL** to your frontend URL (e.g. `https://yourdomain.com`)
   - Add your assessment page to **Redirect URLs**: `https://yourdomain.com/pages/assessment.html`
2. Note down your **Project URL** and **anon key** from Settings > API

---

## 2. n8n Workflow Setup

### 2.1 Import Workflows

Import the two delivery workflow files from the `workflows/` directory into your n8n instance:

| File | Description |
|---|---|
| `Auth-Validate-SalesCheck-delivery.json` | Sub-workflow: JWT validation + assessment limit (max 3) |
| `SalesCheckPMI_v3_email_delivery.json` | Main pipeline: Perplexity search, LLM analysis, scoring, email |

To import: in n8n, go to **Workflows > Import from File** and select each JSON file.

> Note: The main workflow (`SalesCheckPMI_v3_email_delivery.json`) handles both Italian and English outputs based on the input language.

### 2.2 Configure Credentials in n8n

After importing, create credentials in n8n (Settings > Credentials):

| Credential Type | Used By Node | What to Configure |
|---|---|---|
| **Anthropic API** | `LLM Extended Thinking` | Your Anthropic API key |
| **Perplexity API** | `Ricerca Mercato` + `Ricerca Competitor` | Your Perplexity API key |

Then open each node that shows a credential error and assign the credential you just created.

### 2.3 Configure the Main Workflow

#### Node: `Carica Dati e Configurazione`

This is the central configuration node. Open it and edit the JavaScript code:

| Constant | What to Set |
|---|---|
| `modelloLLM` | LLM model ID (default: `claude-sonnet-4-6`) |
| `effortLevel` | Extended thinking effort: `low`, `medium`, or `high` |
| `benchmarks` | Industry benchmark scores per dimension (defaults: all 3.0) |

#### Node: `Salva su Supabase`

Update the following fields:

| Field | Replace With |
|---|---|
| `url` | `https://YOUR_PROJECT.supabase.co/rest/v1/assessments` |
| `apikey` header | Your Supabase anon key |

#### Node: `HTTP Request` (Resend)

| Field | Replace With |
|---|---|
| Authorization header | `Bearer YOUR_RESEND_API_KEY` |

#### Node: `Genera HTML Email`

In the JavaScript code, update:

| Field | Replace With |
|---|---|
| `from` | `'YourApp <noreply@yourdomain.com>'` (must be a verified Resend sender) |
| CTA `href` | Your call-to-action URL |

### 2.4 Configure the Auth Sub-Workflow

Open the **Auth-Validate** sub-workflow and update two nodes:

#### Node: `Verify Supabase JWT`

| Field | Replace With |
|---|---|
| `url` | `https://YOUR_PROJECT.supabase.co/auth/v1/user` |
| `apikey` header | Your Supabase anon key |

#### Node: `Conta Assessment`

| Field | Replace With |
|---|---|
| `url` | `https://YOUR_PROJECT.supabase.co/rest/v1/assessments?select=count&user_id=eq.{{ ... }}` |
| `apikey` header | Your Supabase anon key |

> The assessment limit is hardcoded to **3** in the `Verifica Limite` node. Change the `rightValue` to modify the limit.

### 2.5 Link the Sub-Workflow

In the main workflow, open the **`Call 'Auth-Validate (Supabase)'`** node and select the Auth-Validate sub-workflow you imported in step 2.1.

### 2.6 Activate and Get the Webhook URL

1. **Activate** the main workflow (toggle in the top-right corner)
2. Open the **`webhookAnswers`** node and copy the **Production URL**
3. Save this URL — you will need it for the frontend configuration

---

## 3. Frontend Setup

### 3.1 Configure Supabase Connection

Edit `frontend/js/config.js` and replace the placeholder values:

```javascript
SUPABASE_URL: "https://YOUR_PROJECT.supabase.co",
SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
```

### 3.2 Configure Webhook URL

Edit `frontend/config.json` and set the webhook URL from step 2.6:

```json
"webhook_url": "https://your-n8n-host.com/webhook/your-webhook-id",
```

### 3.3 Application Settings

In `frontend/config.json`:

| Field | Default | Description |
|---|---|---|
| `dev_mode` | `true` | Shows a test data button on the assessment page. **Set to `false` for production** |
| `localization_mode` | `false` | Enables the language switcher (IT/EN). Set to `true` to allow users to switch language |

### 3.4 Configure Links and Translations

Edit `frontend/config_credentials.json`:

- **`links`** section — set URLs for Terms of Service, Privacy Policy, Feedback, and CTA (separate URLs for IT and EN)
- **`translations`** section — customize any UI text. These translations take priority over the fallback files in `locales/`

### 3.5 Serve the Frontend

The frontend is a static SPA with **no build step**. Serve the `frontend/` directory with any web server.

**Local development:**

```bash
# Python
cd frontend && python3 -m http.server 8080

# Node.js
npx serve frontend

# VS Code Live Server extension
# Right-click frontend/index.html > "Open with Live Server"
```

Open `http://localhost:8080` in your browser.

**Production with Nginx:**

Use the provided `deploy/nginx/salescheck.conf` as a starting point:
- Update the `server_name` directive with your domain
- The config includes security headers, no-cache rules for development, and SPA routing

**Production with Docker (Nginx behind Traefik):**

```yaml
# Add to your docker-compose.yml
salescheck:
  image: nginx:alpine
  restart: always
  volumes:
    - /path/to/salescheck/frontend:/usr/share/nginx/html:ro
    - /path/to/salescheck/deploy/nginx/salescheck.conf:/etc/nginx/conf.d/default.conf:ro
  labels:
    - "traefik.enable=true"
    - "traefik.http.routers.salescheck.rule=Host(`yourdomain.com`)"
    - "traefik.http.routers.salescheck.tls=true"
    - "traefik.http.routers.salescheck.entrypoints=websecure"
    - "traefik.http.routers.salescheck.tls.certresolver=letsencrypt"
```

**Static hosting (Vercel / Netlify):**

Deploy the `frontend/` directory directly — no configuration needed. Then update `webhook_url` in `config.json` with your n8n webhook URL and add the hosting domain to Supabase redirect URLs.

---

## 4. Verification

### 4.1 End-to-End Test

1. Set `dev_mode: true` in `config.json`
2. Open the frontend in your browser
3. Register a new account (use a real email — you will receive the report there)
4. On the assessment page, click the orange test button to load sample ACME data
5. Submit the assessment
6. Wait 2-3 minutes for the AI pipeline to process
7. Check your email for the HTML report with scores, charts, and analysis
8. Verify the dashboard displays correctly (scores, radar chart, priorities, AI report)

### 4.2 Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Login/register doesn't work | Supabase URL or anon key incorrect | Check values in `config.js` |
| "Impossibile caricare la configurazione" | `config.json` not reachable | Check web server is serving the `frontend/` directory |
| Assessment submit returns 401 | Webhook URL wrong, or Auth sub-workflow not linked | Verify `webhook_url` in `config.json` and sub-workflow link in n8n |
| Assessment submit hangs | n8n workflow not activated, or API credentials missing | Activate workflow, check credentials in n8n |
| No email received | Resend API key wrong, or sender domain not verified | Verify Resend credentials and domain |
| Dashboard shows no data | Results not in sessionStorage | Check browser console for errors |
| Assessment page stays in Italian when set to English | `LOCALIZATION_MODE` loaded after language check | Ensure `initWorkflowConfig()` runs before `getLinguaSalvata()` |

---

## 5. Internationalization (i18n)

The application supports Italian and English.

### How It Works

- **Translation loading** — two-tier system: `config_credentials.json` (primary) > `locales/*.json` (fallback)
- **Language detection** — localStorage (`salescheck_lang`) > browser language > Italian default
- **Language switching** — enabled when `localization_mode: true`. A toggle appears in the navbar
- **Assessment schema** — `config.json` uses inline i18n: `{ "it": "...", "en": "..." }` for all user-facing fields
- **AI output language** — controlled by the `language` field in the webhook payload. The LLM writes in the input language

### Adding or Modifying Translations

- Edit `config_credentials.json` > `translations` section for production overrides
- Edit `locales/it.json` or `locales/en.json` for fallback values
- Both use the same flat key format: `"section.key": "text"`

### Workflow Localization

The main workflow handles both Italian and English. The LLM writes in the input language and the email template has built-in IT/EN support. The `language` field sent by the frontend ensures the correct language is used for the analysis and the final report.

> **Note for Developers**: Each node in the n8n workflow contains a **"Notes"** field with specific instructions for English localization (translating schemas, rubrics, and query templates).

---

## 6. Project Structure

```
SalesCheckPMI/
├── frontend/
│   ├── index.html                          # Landing page
│   ├── config.json                         # Webhook URL, assessment schema, dev/localization flags
│   ├── config_credentials.json             # Links, translation overrides
│   ├── test-response-acme.json             # Test data (Italian)
│   ├── test-response-acme-en.json          # Test data (English)
│   ├── css/styles.css                      # Custom styles
│   ├── js/
│   │   ├── app.js                          # Landing page init + i18n
│   │   ├── config.js                       # Runtime config (Supabase URL, anon key)
│   │   ├── auth.js                         # Supabase Auth (login, register, logout)
│   │   ├── i18n.js                         # Internationalization module
│   │   ├── assessment.js                   # Assessment form logic
│   │   ├── dashboard.js                    # Results dashboard (schema-driven)
│   │   ├── confirmation.js                 # Post-submit confirmation page
│   │   ├── api.js                          # HTTP client for n8n webhook
│   │   ├── utils.js                        # Shared utilities (escapeHtml, resolveText)
│   │   └── components/
│   │       ├── input-factory.js            # Form input renderer (textarea, etc.)
│   │       ├── validators.js               # Input validation by type
│   │       ├── widget-factory.js           # Dashboard widget renderer
│   │       └── layout-engine.js            # Dashboard layout from config
│   ├── components/
│   │   └── navbar.js                       # Navigation bar component
│   ├── pages/
│   │   ├── login.html                      # Login / registration page
│   │   ├── assessment.html                 # Assessment form page
│   │   ├── dashboard.html                  # Results dashboard page
│   │   └── confirmation.html               # Submission confirmation page
│   └── locales/
│       ├── it.json                         # Italian translations (fallback)
│       └── en.json                         # English translations (fallback)
│
├── workflows/
│   ├── SalesCheckPMI_v3_email_delivery.json  # Main workflow (sanitized, ready to import)
│   └── Auth-Validate-SalesCheck-delivery.json # Auth sub-workflow (sanitized)
│
└── deploy/
    ├── nginx/salescheck.conf               # Nginx config template
    ├── setup.sh                            # Server setup script
    └── update.sh                           # Frontend update script
```

## 7. API Reference

### Request — POST to webhook URL

```json
{
  "schema_version": "1.0",
  "language": "it",
  "answers": {
    "q1": "Company description...",
    "q2": "Strategy description...",
    "q3": "...",
    "q10": "..."
  },
  "user_email": "user@company.com"
}
```

### Immediate Response

```json
{
  "status": "accepted",
  "message": "Assessment received. The report will be sent via email."
}
```

The pipeline runs asynchronously. Full results (scores, analysis, report) are saved to Supabase and sent via email.

### Result Format (saved to Supabase and displayed on dashboard)

```json
{
  "ai_evaluations": {
    "q1": { "score": 4, "motivazione": "Clear context with detailed company info" },
    "q2": { "score": 2, "motivazione": "Strategy present but not quantified" }
  },
  "scores": {
    "strategia": { "label": "Strategy", "score": 2.5, "benchmark": 3.0, "gap": -0.5, "dettagli": [...] }
  },
  "overall_score": 2.1,
  "overall_benchmark": 3.0,
  "top_3_priorities": [
    { "id": "strumenti", "label": "Tools", "score": 1.0, "benchmark": 3.0, "gap": -2.0 }
  ],
  "analisi_a1": { "r0_contesto_mercato": "...", "a1_coerenza": "media", "..." : "..." },
  "analisi_a2": { "a2_coerenza_strategia": "media", "..." : "..." },
  "analisi_a3": { "a3_diagnosi_corretta": "parzialmente", "..." : "..." },
  "ai_report": "### Your Commercial Health Report\n\n..."
}
```

---

## 8. Security Notes

- The Supabase **anon key** is designed to be public (client-side). All data access is protected by Row Level Security (RLS)
- The Supabase **service_role key** must NEVER appear in the frontend — it lives only in n8n credential storage
- All API keys (Anthropic, Perplexity, Resend) live only in n8n credentials, never in the frontend
- HTTPS is required for both frontend and n8n in production
- CORS should be configured on n8n webhooks to accept only your frontend domain
- The assessment limit (max 3 per user) is enforced server-side in the Auth-Validate sub-workflow
- User answers and JWT tokens are never logged by the n8n workflow

## License

This project is licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
