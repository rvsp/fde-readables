(function (global) {
  'use strict';

  var C = global.FDE_CHAPTERS = global.FDE_CHAPTERS || {};

  C['module-01'] = `Forward Deployed Engineers (FDEs) bridge the last mile between general-purpose software platforms and the messy operational reality of enterprise customers. Where a core product engineer optimizes for universal abstractions across thousands of tenants, an FDE optimizes for **time-to-outcome inside a single customer's constraints**—legacy databases without foreign keys, strict InfoSec perimeters, ambiguous executive goals, and complex human workflows.

## 1. The Forward Deployed Engineer Model

### Origins at Palantir and Modern Adoption

The FDE role originated at **Palantir Technologies** in the late 2000s. Enterprise software historically failed in one of two ways: either a vendor shipped a rigid product "over the fence" that operators ignored, or external system integrators billed millions over 18 months to build brittle point-to-point glue. Palantir inverted that model by embedding small teams of full-stack engineers directly inside intelligence agencies, defense commands, airlines, and financial institutions.

Those embedded engineers sat alongside end users, wired raw operational data into Palantir's core platform, built domain-specific analytical pipelines and operational interfaces, and shipped working production increments in weeks. Crucially, they also acted as the **field sensor for R&D**: whenever three separate clients needed the same connector pattern or governance control, the FDE team fed that generalized pattern back into the core product roadmap.

Today, three distinct categories of organizations run FDE teams:

- **AI Labs (OpenAI, Anthropic, Cohere, Mistral):** Embed FDEs inside strategic enterprise accounts to design domain evaluation harnesses, architect zero-data-retention RAG and agentic workflows, tune retrieval and prompt pipelines on real corporate data, and guide InfoSec teams through AI governance reviews.
- **Enterprise SaaS & Data Platforms (Scale AI, Databricks, Snowflake, Glean, Harvey):** Deploy FDEs to integrate customer ERPs, CRMs, identity providers (Okta/Entra ID), and unstructured repositories into the platform so customers realize measurable business ROI within weeks rather than quarters.
- **IT Services & AI Consultancies:** Run FDE pods as high-velocity, code-first delivery units that pair architecture discovery with rapid production shipping—replacing 100-page slide-deck advisory with working, evaluated systems.

### How FDE Compares to Adjacent Roles

Understanding how FDE differs from nearby engineering and client-facing titles prevents role confusion during delivery and hiring interviews:

| Dimension | Forward Deployed Engineer (FDE) | Solutions Engineer (SE) | Management / Tech Consultant | Applied AI Engineer | Support Engineer |
| --- | --- | --- | --- | --- | --- |
| **Primary Mandate** | Ship working production systems inside client environments | Win technical buy-in during pre-sales and short PoCs | Diagnose strategy, governance, and operating models | Build and optimize core ML/LLM capabilities for a product | Resolve incidents, tickets, and product defects |
| **Code Ownership** | High — owns integrations, pipelines, infra, evals, and handover | Low to Medium — demos, prototypes, technical validation | Low — primarily frameworks, roadmaps, and assessments | High — core model pipelines, training, inference | Low — reproductions, patches, diagnostics |
| **Client Embeddedness** | Deep — joins client standups, Slack/Teams, VPCs | Moderate — deal-cycle meetings and workshops | High — executive alignment and PMO workshops | Minimal — shielded by product management | Reactive — ticket and escalation driven |
| **Primary Horizon** | Weeks to months (discovery through production handover) | Days to weeks (deal close) | Quarters to years (program transformation) | Multi-quarter product roadmap | Hours to days (SLA resolution) |
| **Success Metric** | Production adoption, business KPI lift, account expansion | Closed-won ARR and technical win rate | Deliverable sign-off and transformation milestones | Model quality, latency, and platform reliability | SLA adherence, MTTR, and CSAT |

### What Being "Embedded" Actually Means

Being embedded does **not** mean acting as staff augmentation taking arbitrary Jira tickets without questioning business value. An effective FDE operates as a **technical founder inside the customer account**: you own the outcome end-to-end, unblock dependencies proactively, and protect scope relentlessly.

A realistic embedded FDE day balances three modes of work:

- **Morning (09:00–11:00) — Context & Discovery:** Join the client's operational standup or shadow an actual frontline operator (claims adjuster, supply-chain planner, clinical reviewer, freight coordinator) to observe where manual copy-pasting, swivel-chair lookups, or stale spreadsheets break their workflow.
- **Midday (11:00–15:30) — Deep Engineering Execution:** Write Python integration connectors, debug AWS PrivateLink routing or OIDC token claims with the client's platform team, refine dbt schemas, and run evaluation batches against anonymized production samples.
- **Late Afternoon (15:30–17:30) — Alignment & Unblocking:** Demo incremental working software to the business sponsor, record architectural trade-offs in ADRs, log generalized product gaps for your core engineering team, and clear tomorrow's InfoSec or data-access blockers.

> **Field Note:** The fastest way to earn trust on Day 1 is to sit beside an operator doing the actual job for 45 minutes. Executives describe how the process is *supposed* to work; operators show you the local spreadsheet, three browser tabs, and sticky-note workaround that actually run the business.

## 2. The FDE Lifecycle

Every successful engagement moves deliberately through six stages. Skipping earlier gates—especially scoping and baseline measurement—is the single biggest reason prototypes stall permanently in **"PoC purgatory."**

:::diagram{id="fde-lifecycle"}:::

| Stage | Core Objective | Exit Gate (What Must Be True Before Moving On) |
| --- | --- | --- |
| **1. Discover** | Understand the real operational bottleneck, shadow users, audit data sources, and surface InfoSec/compliance constraints | Signed-off System & Constraint Inventory + quantified baseline metrics |
| **2. Scope** | Convert discovery findings into a crisp problem statement, explicit non-goals, target KPIs, and a 4–6 week delivery plan | 1-page Scope Doc approved by both Business Sponsor and IT Lead |
| **3. Prototype** | Build a thin vertical slice end-to-end using real (or realistically masked) client data to uncover edge cases early | Working slice tested by 3–5 real users + initial Golden Eval baseline |
| **4. Deploy** | Harden SSO/ACLs, private VPC networking, observability traces, CI eval gates, fallbacks, and runbooks in client cloud | Production Readiness Review (PRR) + InfoSec sign-off |
| **5. Hand Over** | Train client engineers and operators, transfer Terraform/Git repos and runbooks, and formalize Tier 1/2/3 support | Reverse-shadowing KT completed + signed RACI support agreement |
| **6. Expand** | Measure post-launch business KPI lift vs. baseline, identify adjacent workflows sharing the same data foundation, propose Phase 2 | Verified ROI readout + scoped Phase 2 expansion proposal |

## 3. Customer Discovery

### Separating Stated Needs from Actual Needs

Enterprise clients routinely arrive with a **solution disguised as a requirement**: *"We need an AI agent connected to all 40 of our SharePoint sites."* If an FDE builds that request verbatim, the system will drown in stale policy drafts, broken folder permissions, high latency, and vague user expectations.

Use the **"Five Whys" for Workflow Discovery** to peel back solution bias and uncover the underlying operational bottleneck:

1. **Trigger & Next Action:** *What happens right before a user opens this tool, and what concrete decision or system update do they perform immediately after?*
2. **Time & Rework Sink:** *Which specific step currently takes the longest, causes the most escalations, or produces the highest rework rate?*
3. **Friday Metric:** *If this system works flawlessly on Monday morning, which measurable operational KPI improves by Friday?*
4. **Source-of-Truth Reality:** *Where does the authoritative data actually live—and how fresh, complete, structured, and permissioned is it?*
5. **Approval & Provisioning Lead Time:** *Who owns InfoSec sign-off, IdP app registration, cloud provisioning, and production DB access, and what is their realistic SLA?*

### Mapping Systems, Data Sources, and Constraints

During week one, produce a structured **System & Constraint Inventory** before writing production code. Every blank cell in this table represents a future deployment delay:

| System / Layer | Key Discovery Questions | Common Field Gotchas |
| --- | --- | --- |
| **Systems of Record** | CRM (Salesforce), ERP (SAP/NetSuite), ITSM (ServiceNow), custom SQL DBs? | Strict 24h API quotas, cryptic custom fields (\`__c\`), stale staging sandboxes |
| **Unstructured Data** | SharePoint, Google Drive, Confluence, S3 PDFs, scanned faxes? | Broken OCR on scans, conflicting draft versions, nested folder ACLs |
| **Identity & Access** | Okta, Microsoft Entra ID, Keycloak? OIDC or SAML? Group hierarchy? | Nested AD groups exceeding token limits, mismatched emails across tools |
| **Network & Cloud** | AWS/Azure/GCP? Private VPC only? Air-gapped? Approved LLM regions? | 3-week firewall change tickets, blocked outbound PyPI/npm registries |
| **Governance & Risk** | SOC 2, HIPAA, GDPR, DPDP, RBI/SEBI residency rules? Zero-data-retention? | Legal/DPO review takes longer than engineering if started in Week 4 |

## 4. Breaking Down the Problem

### From Vague Business Ask to Technical Components

Suppose a logistics VP asks: *"Help our ops team resolve shipment exceptions faster."* Never treat that as one monolithic AI prompt. Decompose it into five discrete architectural blocks, identifying which steps are deterministic and which (if any) need AI:

1. **Trigger / Ingestion (Deterministic):** An exception event arrives from the Transportation Management System (TMS) webhook or an hourly incremental SQL poll.
2. **Enrichment (Deterministic):** Join \`order_id\` against ERP inventory, carrier tracking API status, and customer SLA tier using deterministic SQL and typed REST connectors.
3. **Classification & Routing (Rules / Classical ML / Narrow LLM):** Determine exception category (\`customs_hold\`, \`damaged_cargo\`, \`address_mismatch\`) and compute SLA breach urgency.
4. **Drafting / Reasoning (AI + RAG):** Retrieve the specific carrier's regional SOP and contract addendum, then draft a customer-ready resolution email citing exact policy clauses.
5. **Action & Approval (Human-in-the-Loop + Deterministic Write):** An ops specialist reviews the draft and proposed credit amount, edits if needed, and clicks **Approve** to update Salesforce and email the customer.

### Deciding Whether AI Is Needed at All

The most credible FDEs routinely advise clients **not** to use an LLM when simpler, cheaper, deterministic engineering wins. Using an LLM for tasks that belong in SQL destroys reliability and wastes budget:

| Problem Characteristic | Use Rules / SQL / Deterministic Code | Use Classical ML | Use LLMs / RAG / Agents |
| --- | --- | --- | --- |
| **Exact arithmetic, financial totals, SLA math** | Always | Never | Never (delegate calculation to SQL or Python) |
| **Fixed business logic with clear schema** | Always | Rarely | Avoid |
| **High-volume tabular scoring (fraud, churn, ETA)** | Simple thresholds | Always | Only to narrate feature explanations |
| **Unstructured text synthesis, policy Q&A, messy PDF extraction** | Brittle regex | Limited | Strong fit |
| **Multi-step research across heterogeneous docs & APIs** | Hard to maintain | Not applicable | Strong fit with strict guardrails |

> **Anti-Pattern:** Putting an LLM in the middle of deterministic joins, invoice totals, or currency conversions introduces non-determinism, 2+ seconds of latency, and avoidable cost while lowering accuracy. Keep deterministic logic in SQL/Python and reserve the LLM strictly for unstructured interpretation, reasoning, and synthesis.

## 5. Defining Success: KPIs, Baselines, and Acceptance Criteria

Never begin prototyping without writing down **both** business KPIs and technical metrics—and measuring today's pre-launch baseline first. Without a baseline, you cannot prove ROI at the end of a pilot.

- **Business KPIs (What Executives Fund):**
  - Average Handle Time (AHT) per support ticket reduced from \`14.2 min\` baseline to \`< 9.0 min\`.
  - First-contact resolution rate increased by \`+12%\` over the 30-day trailing baseline.
  - Manual invoice reconciliation hours cut by \`60%\` across the finance ops desk.
- **Technical Metrics (What Engineers Gate On):**
  - Retrieval \`Recall@5 >= 0.90\` and grounded \`Faithfulness >= 0.95\` on the Golden Eval Set.
  - \`P95\` end-to-end latency \`< 4.5s\` and streaming Time-to-First-Token (TTFT) \`< 1.2s\`.
  - Unit cost \`< $0.03\` per completed workflow and \`100%\` ACL pass rate (zero unauthorized leaks).
- **Acceptance Criteria (Go / No-Go Gate):** Concrete, testable statements signed off by both business and technical sponsors *before* production rollout—for example: *"Across 150 blinded historical tickets scored by 3 domain SMEs, the system produces ready-to-send or lightly-editable drafts on >= 85% of cases with zero critical policy hallucinations and zero cross-region ACL violations."*

## 6. Solution Architecture: Current State, Target State & Build vs. Buy

Draw two complementary diagrams for every engagement:

1. **Current-State Diagram:** Maps manual handoffs, swivel-chair lookups across browser tabs, overnight batch delays, and shadow Excel spreadsheets. Its purpose is stakeholder alignment—making visible *where time and accuracy are lost today*.
2. **Target-State Diagram:** Explicitly marks trust boundaries (Customer VPC, IdP, KMS encryption boundary), data flow directions, human-approval checkpoints, fallback paths, and ownership boundaries between vendor and client teams.

### Choosing Between Build, Buy, and Configure

An FDE's value is measured in business outcomes shipped, not lines of custom infrastructure maintained:

- **Configure first** when your core platform or an existing client SaaS tool already solves 80% of the requirement via native connectors or workflow rules.
- **Buy** commodity enterprise infrastructure (managed vector stores like \`pgvector\` on RDS, enterprise SSO via Okta/Entra, managed LLM endpoints like AWS Bedrock/Vertex AI, observability platforms) rather than operating bespoke infrastructure.
- **Build custom** strictly where the client's proprietary operational workflow, domain evaluation harness, or legacy system bridge creates differentiated value.

## 7. Core Documents FDEs Produce

Strong written artifacts scale an FDE's impact across executive sponsors, client security architects, and the engineers who inherit the deployment after handover. Maintain five living documents in every engagement repository:

1. **Discovery Notes:** Timestamped operator shadowing logs, measured workflow timings, and raw system constraints.
2. **Problem Statement & Scope Doc:** One-page alignment on target workflow, quantified baseline, KPIs, explicit **Non-Goals**, owners, and 4–6 week milestones.
3. **Current & Target Architecture Diagrams:** Versioned diagrams clearly marking VPC, identity, and compliance boundaries.
4. **Architecture Decision Records (ADRs):** Short immutable records explaining *context*, *options considered*, *chosen decision*, and *operational consequences*.
5. **Handover & Runbook Package:** Operational playbook written incrementally from Week 2—never rushed during the final 48 hours.

\`\`\`markdown
# ADR-004: Deploy RAG Service Inside Client AWS VPC via Bedrock PrivateLink

- **Status:** Accepted (2026-04-12)
- **Owners:** Client Cloud Platform Team, Embedded FDE Lead
- **Context:** Legal policy prohibits sending customer claim PDFs over the public
  internet or to multi-tenant LLM endpoints outside ap-south-1.
- **Decision:** Run FastAPI + pgvector inside client private subnets and invoke
  Amazon Bedrock via AWS PrivateLink interface endpoints in ap-south-1.
- **Alternatives Considered:**
  1. Direct vendor SaaS API — rejected by InfoSec (public egress + data residency).
  2. Self-hosted vLLM on g5.12xlarge — rejected for Phase 1 (GPU ops overhead).
- **Consequences:** Adds ~$340/mo for VPC interface endpoints; cuts security review
  from 8 weeks to 10 business days.
\`\`\`

## 8. Field Notes, Pitfalls & Quick Reference

> **Field Note:** Write the problem statement as "*<User> needs to <outcome>, measured by <metric>, without <constraint>*". If you cannot fill all four blanks after discovery, you are not ready to scope—go back and shadow another operator.

> **Pitfall:** Accepting the client's proposed *solution* ("we need a chatbot") as the *requirement*. Ask "what happens today when this goes wrong?" until you reach a measurable workflow cost (hours per week, error rate, SLA breaches).

> **Interview Tip:** When asked "how would you start a new engagement?", answer in lifecycle order—Discover → Scope → Prototype—and name the exit gate for each stage. Interviewers listen for baseline measurement *before* any build.

### Quick Reference: First-Week Discovery Questions

| Question | What It Reveals |
| --- | --- |
| "Show me the last time this process failed." | Real failure modes and hidden workarounds |
| "Who can say no to this project?" | InfoSec, legal, and union/ops veto holders |
| "Where does this data live, and who owns it?" | Data access path, owner, and approval lead time |
| "What would make you shut this down in 6 months?" | Unstated success criteria and political risk |
| "What did you try before?" | Past failed attempts and the lessons behind them |

## Module 1 Readiness Checklist

- [ ] Can articulate the difference between an FDE, SE, Consultant, and Applied AI Engineer with concrete examples.
- [ ] Can run a structured 45-minute discovery session that separates stated solutions from underlying workflow bottlenecks.
- [ ] Can decide cleanly when deterministic SQL or rules beat an LLM—and explain why to an executive.
- [ ] Can draft a 1-page Scope Document with baseline metrics, technical SLOs, and explicit non-goals.
- [ ] Can author a concise Architecture Decision Record (ADR) documenting trade-offs and security consequences.
- [ ] Can run a first-week discovery using the five-question quick reference and turn the answers into a one-sentence problem statement.
- [ ] Can spot and redirect a "solution-as-requirement" ask before it reaches the scope document.`;

  C['module-02'] = `Python is the universal glue of forward-deployed engineering. Inside a client account, you are rarely writing theoretical algorithms in isolation—you are wiring rate-limited third-party REST APIs, cleaning dirty client spreadsheets, verifying signed webhooks, exposing typed internal microservices, and shipping verifiable integrations fast.

## 1. Production Python Setup

Prototypes collapse during handover when dependencies are unpinned, secrets are hardcoded, or local laptop state cannot be reproduced inside a client's CI runner. Establish reproducible Python hygiene on Day 1.

### Virtual Environments, \`uv\` / \`pip\`, and Dependency Pinning

While \`pip + venv\` works everywhere, modern FDE teams standardize on **\`uv\`** because it resolves and installs pinned lockfiles 10–50× faster, manages Python versions deterministically, and prevents *"works on my laptop"* drift between local development, GitHub Actions, and production Docker builds.

\`\`\`bash
# Initialize a clean integration service with uv
uv init client-crm-sync --python 3.12
cd client-crm-sync

# Add runtime dependencies with explicit lockfile generation (uv.lock)
uv add httpx pydantic pydantic-settings fastapi uvicorn tenacity structlog pandas

# Add development & test dependencies separately so prod images stay minimal
uv add --dev pytest pytest-asyncio respx ruff mypy

# Reproduce exact pinned versions inside CI or multi-stage Docker builds
uv sync --frozen --no-dev
\`\`\`

### Clean Project Structure & \`.env\` Configuration

Separate transport clients, Pydantic wire/domain models, business normalization logic, and HTTP routers into distinct modules so unit tests never require spinning up a web server or calling live client APIs:

\`\`\`text
client-crm-sync/
├── pyproject.toml           # Single source of truth for deps, ruff, mypy, pytest
├── uv.lock                  # Deterministic lockfile committed to git
├── .env.example             # Documented keys only — NEVER commit real .env
├── src/crm_sync/
│   ├── config.py            # Typed Pydantic BaseSettings loader
│   ├── clients/             # External API wrappers (Salesforce, ServiceNow)
│   ├── models/              # Pydantic domain & wire schemas
│   ├── services/            # Pure business & data normalization logic
│   ├── api/                 # FastAPI routers & webhook handlers
│   └── cli.py               # Scheduled sync & backfill CLI entry points
└── tests/
    ├── test_normalizer.py
    └── test_contracts.py
\`\`\`

Use \`pydantic-settings\` with \`SecretStr\` so missing environment variables fail fast at startup and secrets never accidentally print in exception tracebacks or logs:

\`\`\`python
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import HttpUrl, SecretStr

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    crm_base_url: HttpUrl
    crm_client_id: str
    crm_client_secret: SecretStr
    webhook_signing_secret: SecretStr
    request_timeout_sec: float = 15.0
    max_concurrency: int = 8

settings = Settings()
\`\`\`

## 2. Type Hints & Data Validation with Pydantic

Enterprise payloads drift silently—a vendor API starts returning \`"N/A"\` in a numeric field, sends \`null\` instead of \`[]\`, or changes timestamp formats after an unannounced release. **Pydantic v2** enforces strict contracts at the external boundary so downstream databases and AI pipelines never ingest corrupted state.

\`\`\`python
from datetime import datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field, field_validator

class InvoiceRecord(BaseModel):
    invoice_id: str = Field(min_length=3)
    account_code: str
    amount_usd: Decimal = Field(gt=0)
    status: Literal["open", "paid", "disputed", "void"]
    issued_at: datetime

    @field_validator("account_code", mode="before")
    @classmethod
    def normalize_account_code(cls, value: str) -> str:
        return value.strip().upper()
\`\`\`

- **Why \`Decimal\` instead of \`float\`?** Binary floating-point math causes penny rounding drift (\`0.1 + 0.2 != 0.3\`). Always use \`Decimal\` (or integer cents) for financial amounts.
- **\`extra="forbid"\` vs \`extra="ignore"\`:** Use \`extra="ignore"\` when consuming noisy third-party vendor payloads (which often add extra metadata fields), and \`extra="forbid"\` on your own public/internal APIs and LLM tool inputs to catch typos immediately.

## 3. Calling External APIs: \`requests\` vs \`httpx\`, Auth, Pagination & Rate Limits

- **\`requests\`:** Fine for quick synchronous one-off migration scripts where simplicity wins.
- **\`httpx\`:** The FDE production standard. It shares a familiar API with \`requests\` while adding native \`async/await\`, HTTP/2 support, connection pooling, granular timeouts, and first-class deterministic mocking via \`respx\`.

### Auth Headers, Pagination & Respecting \`Retry-After\`

Enterprise APIs paginate in three common patterns:
1. **Cursor-based (\`next_cursor\`):** Most reliable for live syncing because insertions or deletions mid-sync never skip or duplicate rows.
2. **Offset / Page-based (\`?page=2&limit=100\`):** Fragile on mutable tables unless paired with a fixed snapshot timestamp.
3. **\`Link\` header / \`next_url\` (GitHub, Salesforce \`nextRecordsUrl\`):** Follow the opaque server-supplied next URL until absent.

Always stream paginated records through an **async generator** (\`AsyncIterator\`) so memory usage stays constant even when syncing 500,000 tickets:

\`\`\`python
import asyncio
import httpx
from typing import AsyncIterator

async def iter_paginated_records(
    client: httpx.AsyncClient,
    endpoint: str,
    bearer_token: str,
) -> AsyncIterator[dict]:
    cursor: str | None = None
    headers = {"Authorization": f"Bearer {bearer_token}", "Accept": "application/json"}

    while True:
        params = {"limit": 100, **({"cursor": cursor} if cursor else {})}
        resp = await client.get(endpoint, headers=headers, params=params)

        if resp.status_code == 429:
            retry_after = float(resp.headers.get("Retry-After", "2"))
            await asyncio.sleep(retry_after)
            continue

        resp.raise_for_status()
        payload = resp.json()
        for item in payload.get("data", []):
            yield item

        cursor = payload.get("next_cursor")
        if not cursor:
            break
\`\`\`

## 4. Making Integrations Reliable

:::diagram{id="python-integration-flow"}:::

### Retries with Exponential Backoff & Jitter, Timeouts, and Idempotency

Three rules separate production connectors from fragile prototypes:

1. **Always Set Explicit Timeouts:** Bare \`client.get(url)\` can hang indefinitely on a half-open TCP socket and exhaust every worker thread. Configure separate \`connect\`, \`read\`, \`write\`, and \`pool\` timeouts.
2. **Retry Only Transient Failures:** Retry \`429\`, \`500\`, \`502\`, \`503\`, \`504\`, and network timeouts using **exponential backoff + random jitter** (jitter prevents 50 workers from retrying at the exact same millisecond—the "thundering herd" problem). Never retry permanent client bugs (\`400\`, \`401\`, \`403\`, \`404\`).
3. **Design Every Write to Be Idempotent:** Webhooks and sync jobs will eventually deliver the same record twice. Pass an \`Idempotency-Key\` header to APIs and use natural primary keys (\`source_system, external_id\`) with SQL \`INSERT ... ON CONFLICT DO UPDATE\` so re-running any job yields zero duplicates.

\`\`\`python
import httpx
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential_jitter

class TransientAPIError(Exception):
    pass

@retry(
    retry=retry_if_exception_type((httpx.TimeoutException, httpx.NetworkError, TransientAPIError)),
    stop=stop_after_attempt(5),
    wait=wait_exponential_jitter(initial=0.5, max=20.0),
    reraise=True,
)
async def upsert_ticket(client: httpx.AsyncClient, payload: dict, idempotency_key: str) -> dict:
    resp = await client.post(
        "/v2/tickets",
        json=payload,
        headers={"Idempotency-Key": idempotency_key},
        timeout=httpx.Timeout(connect=5.0, read=15.0, write=10.0, pool=5.0),
    )
    if resp.status_code in {429, 500, 502, 503, 504}:
        raise TransientAPIError(f"Transient HTTP {resp.status_code}")
    resp.raise_for_status()
    return resp.json()
\`\`\`

## 5. Webhooks: Receiving, Validating Signatures, and Queuing

Webhook providers (Stripe, Salesforce, GitHub, Slack) expect an HTTP \`2xx\` response within 2–5 seconds; if your handler runs slow enrichment or LLM calls inline, the sender times out and retries repeatedly. Follow the **Verify → Persist/Enqueue → Ack 202** pattern:

1. Read the **raw request bytes** (never re-serialize parsed JSON, which changes whitespace and breaks HMAC signatures).
2. Verify the **HMAC-SHA256 signature** using \`hmac.compare_digest\` (constant-time comparison prevents timing side-channel attacks).
3. Validate timestamp freshness (reject events older than 5 minutes to block replay attacks).
4. Enqueue the verified payload durably and return \`202 Accepted\` immediately.

\`\`\`python
import hashlib
import hmac
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException, Request

app = FastAPI(title="Enterprise Integration Bridge")

def verify_signature(raw_body: bytes, signature: str, secret: str) -> bool:
    expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(f"sha256={expected}", signature)

@app.post("/webhooks/crm", status_code=202)
async def receive_crm_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    x_signature_256: str = Header(...),
):
    raw_body = await request.body()
    if not verify_signature(raw_body, x_signature_256, settings.webhook_signing_secret.get_secret_value()):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    event = await request.json()
    background_tasks.add_task(process_crm_event, event)
    return {"accepted": True, "event_id": event.get("id")}
\`\`\`

> **Production Check:** FastAPI \`BackgroundTasks\` is ideal for lightweight PoCs, but in-process tasks vanish if a container restarts or scales down. For production workloads, write verified events into AWS SQS, Redis/Celery, or a PostgreSQL transactional outbox table before returning \`202\`.

## 6. Building Services with FastAPI

FastAPI is the FDE default for internal connectors, tool servers, and orchestration APIs because it pairs native \`async/await\` concurrency with Pydantic validation, clean **dependency injection (\`Depends\`)**, and auto-generated **OpenAPI / Swagger UI (\`/docs\`)** that client engineers can inspect and test immediately.

\`\`\`python
from typing import Annotated
from fastapi import Depends, FastAPI

def get_crm_client() -> CRMClient:
    return CRMClient(
        base_url=str(settings.crm_base_url),
        token=settings.crm_client_secret.get_secret_value(),
    )

@app.get("/v1/accounts/{account_id}/summary", response_model=AccountSummary)
async def account_summary(
    account_id: str,
    crm: Annotated[CRMClient, Depends(get_crm_client)],
):
    return await crm.fetch_summary(account_id)
\`\`\`

Using \`Depends\` also makes testing effortless: in \`pytest\`, \`app.dependency_overrides[get_crm_client]\` swaps the live CRM client for a deterministic fake in two lines.

## 7. Working with Messy Enterprise Data

Client CSV and Excel exports routinely contain mixed US/ISO date strings, UTF-8 BOM headers, trailing spaces, currency symbols (\`"$1,250.00"\` vs \`"1250"\`), and duplicate rows. Write explicit, pure normalization functions with \`pandas\` so every messy rule is unit-tested:

\`\`\`python
import pandas as pd

def normalize_client_orders(path: str) -> pd.DataFrame:
    df = pd.read_excel(path, sheet_name=0, dtype={"order_id": str})
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    df["order_id"] = df["order_id"].str.strip()
    df["amount"] = (
        df["amount"]
        .astype(str)
        .str.replace(r"[^0-9.\\-]", "", regex=True)
        .pipe(pd.to_numeric, errors="coerce")
    )
    df["created_at"] = pd.to_datetime(df["created_at"], utc=True, errors="coerce")
    return (
        df.dropna(subset=["order_id", "amount"])
        .drop_duplicates(subset=["order_id"], keep="last")
    )
\`\`\`

## 8. Scripting, Structured Logging & Testing

- **CLI & Scheduled Sync Jobs:** Wrap operational scripts in \`typer\` or \`argparse\` supporting \`--dry-run\`, \`--since\`, and \`--limit\` flags so you and client operators can safely validate a 10-record slice before running a full backfill.
- **Structured Logging (\`structlog\`):** Emit single-line JSON logs containing \`correlation_id\`, \`tenant_id\`, \`record_count\`, and \`duration_ms\` so CloudWatch/Datadog queries work instantaneously. Never log raw bearer tokens, webhook secrets, or unredacted PII.
- **Testing with \`pytest\` & \`respx\`:** Mock HTTP endpoints deterministically and write **contract tests** that validate saved real vendor JSON fixtures against your Pydantic models so upstream API changes fail loudly in CI.

\`\`\`python
import httpx
import pytest
import respx

@pytest.mark.asyncio
@respx.mock
async def test_handles_rate_limit_and_pagination():
    route = respx.get("https://api.example.com/v1/items").mock(
        side_effect=[
            httpx.Response(429, headers={"Retry-After": "0.01"}),
            httpx.Response(200, json={"data": [{"id": "1"}], "next_cursor": None}),
        ]
    )
    async with httpx.AsyncClient(base_url="https://api.example.com") as client:
        items = [r async for r in iter_paginated_records(client, "/v1/items", "tok_test")]
    assert items == [{"id": "1"}]
    assert route.call_count == 2
\`\`\`

## 9. AI-Assisted Development & Quick Demo UIs

Tools like **Claude Code, Cursor, and GitHub Copilot** dramatically accelerate FDE delivery—turning a 300-line sample Salesforce payload into typed Pydantic models, \`respx\` fixtures, and FastAPI routes in minutes. However, speed without review introduces subtle production incidents.

**Non-negotiable FDE Code Review Checklist for AI-Generated Code:**
1. **Timeouts & Retries:** Verify every HTTP/DB client sets explicit timeouts and retries only transient status codes with bounded attempts.
2. **Event-Loop Blocking:** Catch blocking \`requests.get()\` or synchronous \`time.sleep()\` calls accidentally placed inside \`async def\` FastAPI handlers (which freeze the entire server).
3. **Injection & Secret Hygiene:** Inspect SQL queries for parameterized bindings and confirm secrets are never interpolated into logs or exception strings.

### Rapid Stakeholder Demos with Streamlit / Gradio

In Week 2, never wait on a custom React frontend to test domain accuracy. Wrap your Python connector or RAG function in **Streamlit** or **Gradio** (\`< 60\` lines) so operators can upload real spreadsheets and flag edge cases immediately:

\`\`\`python
import streamlit as st

st.title("Claims Normalization & Triage Preview")
uploaded = st.file_uploader("Upload sample export (.xlsx / .csv)")
if uploaded:
    df = normalize_client_orders(uploaded)
    st.metric("Valid Normalized Orders", len(df))
    st.dataframe(df.head(25), use_container_width=True)
\`\`\`

## 10. Field Notes, Pitfalls & Quick Reference

> **Field Note:** Treat every third-party API as unreliable by default: set an explicit timeout on *every* call (connect and read separately), cap total retry time, and log the request ID returned by the vendor so support tickets are resolvable in minutes.

> **Pitfall:** Retrying non-idempotent writes (\`POST /payments\`, \`POST /tickets\`) without an **idempotency key**. A timeout does not mean the request failed—blind retries create duplicate invoices and duplicate tickets.

> **Pitfall:** Comparing webhook signatures with \`==\`. Use a constant-time comparison (\`hmac.compare_digest\`) and verify the signature against the **raw request body**, before any JSON parsing or re-serialization.

> **Production Check:** Acknowledge webhooks fast (return \`2xx\` within a few seconds), push the payload to a durable queue, and process asynchronously. Store the event ID so replayed deliveries are deduplicated.

### Quick Reference: Integration Reliability Checklist

| Concern | Default Practice |
| --- | --- |
| Timeouts | Explicit connect + read timeout on every call; never rely on library defaults |
| Retries | Exponential backoff with jitter, honor \`Retry-After\`, cap attempts, retry only idempotent or keyed calls |
| Pagination | Prefer cursor pagination; persist the cursor so a crash resumes instead of restarting |
| Secrets | Load from environment or secret manager; never commit \`.env\` |
| Logging | Structured JSON with correlation ID; never log tokens or full PII payloads |
| Tests | Mock the HTTP layer; add contract tests against recorded vendor responses |

## Module 2 Readiness Checklist

- [ ] Can bootstrap a reproducible Python service with \`uv\`, pinned lockfiles, and Pydantic \`BaseSettings\`.
- [ ] Can write an async \`httpx\` connector handling cursor pagination, \`429 Retry-After\`, timeouts, and exponential backoff.
- [ ] Can verify webhook HMAC-SHA256 signatures safely and design idempotent upserts.
- [ ] Can normalize messy Excel/CSV/JSON client exports cleanly and cover external APIs with \`pytest\` + contract tests.
- [ ] Can ship a working Streamlit or Gradio prototype in under half a day while reviewing AI-assisted code rigorously.
- [ ] Can explain why a timeout is not a failure and how idempotency keys make retries safe.
- [ ] Can verify an HMAC webhook signature on the raw body using a constant-time comparison.`;

  C['module-03'] = `Almost every enterprise AI or operational software project fails or succeeds on its **data foundation**. Before an agent can diagnose shipment delays, summarize account risk, or answer policy questions, an FDE must extract, reconcile, model, and govern data scattered across decades of enterprise systems.

## 1. The Enterprise Client Data Landscape

Inside a mid-to-large enterprise, operational truth never lives in one clean database. Expect a patchwork of five system categories, each with distinct protocols and failure modes:

| System Category | Typical Vendors / Tech | Primary Access Pattern | Integration Reality & Gotchas |
| --- | --- | --- | --- |
| **CRM** | Salesforce, HubSpot, Dynamics 365 | REST / Bulk API 2.0 / SOQL | Heavy custom objects (\`__c\`), strict 24-hour API call quotas, soft-delete flags |
| **ERP & Finance** | SAP S/4HANA, NetSuite, Oracle Fusion | OData, RFC/BAPI, nightly SFTP CSVs | Complex multi-table joins, locked fiscal-close windows, strict change control |
| **ITSM & Ticketing** | ServiceNow, Jira, Zendesk | REST Table API, webhooks | Deep comment threads, binary attachments, custom state machine workflows |
| **File Shares & Docs** | SharePoint, Google Drive, Box, S3 | Microsoft Graph API, Drive API, S3 SDK | Nested folder permissions, conflicting drafts, scanned image PDFs |
| **Legacy Databases** | Oracle, SQL Server, DB2, Postgres | Read-replica SQL, CDC (Debezium) | Undocumented schemas, missing foreign keys, brittle batch windows |

**FDE Connector Rule:** Always read from a **dedicated read replica**, **Bulk API**, or **CDC stream**—never run heavy analytical exports against a client's live transactional OLTP primary database during business hours.

## 2. Advanced SQL for FDEs

SQL remains the fastest diagnostic and transformation tool in an FDE's toolkit. You will write SQL daily to audit null rates, reconcile revenue totals against Finance GL exports, and build clean analytical marts.

### CTEs, Window Functions & Recursive Queries

Common Table Expressions (CTEs) break multi-step logic into readable, auditable blocks. **Window functions** (\`ROW_NUMBER\`, \`LAG\`, \`LEAD\`, rolling \`SUM() OVER (...)\`) compute deduplication and time-series metrics without collapsing rows or pulling millions of records into Python:

\`\`\`sql
-- Deduplicate raw CRM events using ROW_NUMBER and compute 7-day rolling revenue
WITH ranked_events AS (
    SELECT
        order_id,
        account_id,
        event_ts,
        amount_usd,
        ROW_NUMBER() OVER (
            PARTITION BY order_id
            ORDER BY event_ts DESC, ingested_at DESC
        ) AS rn
    FROM raw_erp.order_events
    WHERE status = 'CONFIRMED'
),
latest_orders AS (
    SELECT order_id, account_id, DATE_TRUNC('day', event_ts) AS order_day, amount_usd
    FROM ranked_events
    WHERE rn = 1
)
SELECT
    account_id,
    order_day,
    SUM(amount_usd) AS daily_revenue,
    SUM(SUM(amount_usd)) OVER (
        PARTITION BY account_id
        ORDER BY order_day
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS rolling_7d_revenue
FROM latest_orders
GROUP BY 1, 2;
\`\`\`

**Recursive CTEs** traverse arbitrary-depth enterprise hierarchies—corporate parent/child subsidiaries, org reporting trees, and manufacturing bill-of-materials—inside the database in milliseconds:

\`\`\`sql
WITH RECURSIVE account_hierarchy AS (
    SELECT account_id, parent_account_id, account_name, 0 AS depth
    FROM dim_accounts
    WHERE parent_account_id IS NULL
    UNION ALL
    SELECT child.account_id, child.parent_account_id, child.account_name, parent.depth + 1
    FROM dim_accounts child
    JOIN account_hierarchy parent ON child.parent_account_id = parent.account_id
    WHERE parent.depth < 10  -- Guard against cyclic data corruption
)
SELECT * FROM account_hierarchy;
\`\`\`

### Reading \`EXPLAIN (ANALYZE, BUFFERS)\` Plans

Before deploying a query against a client database, inspect \`EXPLAIN (ANALYZE, BUFFERS)\`:

- **\`Seq Scan\` on Large Tables:** Indicates a missing composite index (e.g., \`CREATE INDEX ON events (tenant_id, updated_at DESC)\`) or a non-SARGable predicate wrapping an indexed column in a function. Rewrite \`WHERE YEAR(created_at) = 2026\` as \`WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01'\` so the B-tree index is usable.
- **Estimated vs. Actual Row Mismatch:** When the planner expects 100 rows and gets 2,000,000, it chooses nested loops instead of a hash join. Run \`ANALYZE table_name\` to refresh table statistics.
- **External Merge Disk Sort / Temp Spills:** Means sorting or hashing exceeded \`work_mem\` and spilled to disk—filter earlier in CTEs or project only needed columns instead of \`SELECT *\`.

## 3. OLTP vs. OLAP, Warehouses & Lakehouses

| Dimension | OLTP (Postgres, MySQL, Oracle) | Cloud Data Warehouse (Snowflake, BigQuery, Redshift) | Lakehouse (Databricks / Delta / Iceberg) |
| --- | --- | --- | --- |
| **Workload** | High-concurrency point lookups & ACID transactions | Large-scale SQL analytics, BI & reporting | Unified SQL analytics, ML, unstructured & streaming |
| **Storage Layout** | Row-oriented (fast single-row writes/reads) | Columnar, compressed (scans only queried columns) | Open columnar Parquet files + ACID transaction log |
| **Compute Scaling** | Vertical scaling + read replicas | Decoupled elastic SQL virtual warehouses | Distributed Spark / Photon / Trino clusters |
| **FDE Rule** | Never run heavy analytical scans on primary OLTP | Preferred target for ELT & semantic metrics | Preferred when uniting raw files, ML, and SQL |

## 4. ETL vs. ELT & Batch vs. Streaming

:::diagram{id="enterprise-data-pipeline"}:::

- **ETL (Extract → Transform → Load):** Transform records in flight before writing to the warehouse. Still mandatory when sensitive PII (SSNs, credit cards) must be hashed, tokenized, or dropped *before* landing in an analytics store.
- **ELT (Extract → Load → Transform):** Land raw, immutable source snapshots into the warehouse or lakehouse first (Bronze layer), then transform into clean Silver/Gold tables in-place using SQL (\`dbt\`). Dominant modern pattern because raw history is preserved—when Finance changes a revenue rule, you re-run SQL transformations without re-extracting from Salesforce.
- **Batch vs. Micro-Batch vs. Streaming:** Default to **incremental micro-batch (every 15–60 minutes)** unless a real operational workflow genuinely requires sub-second latency (payment fraud blocking, live warehouse robotics). Streaming multiplies infrastructure complexity; never pay that operational tax without a KPI requiring it.

## 5. Transformations with \`dbt\`

**dbt (data build tool)** brings software engineering rigor—Git version control, modular \`ref()\` dependency graphs, automated data tests, and interactive lineage documentation—to SQL transformations.

Notice the layered pattern: raw tables are declared as \`sources\`, cleaned once in \`staging\` models, and joined into business-ready \`marts\`:

\`\`\`sql
-- models/marts/fct_net_revenue.sql
{{ config(materialized='incremental', unique_key='order_id') }}

WITH orders AS (
    SELECT * FROM {{ source('raw_erp', 'orders') }}
    {% if is_incremental() %}
    -- Small lookback buffer handles late-arriving updates safely
    WHERE updated_at > (SELECT MAX(updated_at) - INTERVAL '2 hours' FROM {{ this }})
    {% endif %}
),
customers AS (
    SELECT * FROM {{ ref('stg_crm__accounts') }}
)
SELECT
    o.order_id,
    o.account_id,
    c.segment,
    o.gross_amount - o.discount_amount AS net_revenue_usd,
    o.updated_at
FROM orders o
LEFT JOIN customers c ON o.account_id = c.account_id
\`\`\`

\`\`\`yaml
# models/marts/schema.yml (run \`dbt test\` in CI and \`dbt docs generate\` for lineage)
sources:
  - name: raw_erp
    tables:
      - name: orders
models:
  - name: fct_net_revenue
    description: "Canonical daily net revenue reconciled with Finance GL."
    columns:
      - name: order_id
        tests: [not_null, unique]
      - name: segment
        tests:
          - accepted_values:
              values: ['Enterprise', 'Mid-Market', 'SMB']
\`\`\`

## 6. Orchestration with Apache Airflow

Airflow models data pipelines as **DAGs (Directed Acyclic Graphs)** of idempotent tasks with explicit retries, SLA alerts, dependency ordering, and historical backfills. Every task should be **idempotent for its \`data_interval\`** so re-running a failed Tuesday run never double-loads Tuesday's rows.

\`\`\`python
from datetime import datetime, timedelta
from airflow.decorators import dag, task

@dag(
    dag_id="salesforce_to_warehouse_hourly",
    schedule="0 * * * *",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    default_args={"retries": 3, "retry_delay": timedelta(minutes=5)},
)
def salesforce_sync():
    @task
    def extract_incremental(data_interval_start=None, data_interval_end=None):
        return pull_sf_delta(start=data_interval_start, end=data_interval_end)

    @task
    def load_raw(batch_uri: str):
        copy_into_warehouse(batch_uri)

    @task
    def run_dbt_models():
        trigger_dbt_build(select="tag:salesforce+")

    load_raw(extract_incremental()) >> run_dbt_models()

salesforce_sync()
\`\`\`

## 7. Event Streaming & Kafka Basics (with CDC)

When enterprise systems require near-real-time synchronization without hammering production databases with polling queries, **Apache Kafka** + **Change Data Capture (CDC)** is the standard architecture:

- **Topics & Partitions:** A topic (e.g., \`erp.orders.events\`) is an append-only distributed log split into partitions. Publishing with a **partition key** (e.g., \`account_id\`) guarantees strict ordering for all events belonging to that account while scaling throughput across partitions.
- **Producers & Consumer Groups:** Producers append events; consumer groups assign each partition to one worker at a time and track committed **offsets** so workers can restart or replay history cleanly.
- **Change Data Capture (Debezium):** Tails the source database's Write-Ahead Log (Postgres WAL / MySQL binlog) and emits every \`INSERT\`, \`UPDATE\`, and \`DELETE\` as a structured Kafka event—eliminating \`SELECT * WHERE updated_at > ...\` polling load on busy OLTP servers.

## 8. Data Quality, Semantic Layer & Incremental Loading

### Four Pillars of Enterprise Data Quality

1. **Schema Checks:** Fail fast or quarantine records when upstream columns disappear, rename, or change types.
2. **Completeness & Uniqueness:** Assert primary keys are \`not_null\` and \`unique\`, and track unexpected null-rate spikes in critical join columns.
3. **Freshness SLOs:** Monitor \`NOW() - MAX(updated_at)\` on critical tables and page engineering before executives notice stale dashboards.
4. **Source-to-Target Reconciliation:** Compare row counts and financial totals (\`SUM(amount)\`) between the source ERP and target Gold mart on every run—even a \`0.5%\` drift destroys executive trust in both BI and AI tools.

\`\`\`sql
-- Automated source-to-target financial reconciliation check
SELECT
    (SELECT COUNT(*) FROM raw_erp.orders WHERE status = 'CONFIRMED') AS src_count,
    (SELECT COUNT(*) FROM marts.fct_net_revenue) AS mart_count,
    (SELECT COALESCE(SUM(gross_amount - discount_amount), 0) FROM raw_erp.orders WHERE status = 'CONFIRMED') AS src_total,
    (SELECT COALESCE(SUM(net_revenue_usd), 0) FROM marts.fct_net_revenue) AS mart_total;
\`\`\`

### The Semantic Layer: Making "Revenue" Mean One Thing Everywhere

In almost every enterprise, Sales defines "revenue" as booked ARR, Finance defines it as recognized GAAP revenue, and Support reports gross invoice totals. If you attach an LLM Text-to-SQL agent to raw tables without a **semantic layer** (dbt Semantic Layer, Cube, LookML), the AI will invent inconsistent definitions on every prompt. A semantic layer codifies canonical metrics, table grains, joins, and default filters in one versioned repository so BI dashboards, SQL analysts, and AI agents return the exact same number.

### Parallel Processing & Incremental Loading Patterns

As source tables grow beyond millions of rows, full reloads blow API quotas and warehouse budgets:

- **High-Watermark Incremental Loads:** Persist \`last_successful_updated_at\` in a metadata table, query \`updated_at >= watermark - INTERVAL '15 minutes'\` (lookback buffer catches in-flight transactions committed out of order), and merge idempotently.
- **Partition Pruning:** Partition large fact tables by \`event_date\` so queries scanning the last 7 days skip 99% of historical storage.
- **Bounded Parallelism:** Fan out API fetches across date partitions or account shards using a bounded semaphore (\`asyncio.Semaphore(8)\`) so you maximize throughput without triggering upstream \`429\` throttling or database connection exhaustion.

## 9. Field Notes, Pitfalls & Quick Reference

> **Field Note:** Before writing any transformation, run a profiling pass on the source: row counts, null rates per column, distinct counts on join keys, and min/max dates. Most "pipeline bugs" are data surprises that profiling would have caught on day one.

> **Pitfall:** Joining on keys that are not unique (duplicate customer IDs, repeated order lines). The join silently multiplies rows and inflates revenue. Add a uniqueness test on every join key in \`dbt\` (\`unique\`, \`not_null\`) and assert row counts before and after joins.

> **Pitfall:** Building incremental loads on \`updated_at\` when the source does not reliably update it. Add a lookback window (for example, reprocess the last 3 days) and merge on a primary key so late-arriving rows are corrected, not duplicated.

> **Interview Tip:** Be ready to explain ETL vs. ELT in one breath: ELT loads raw data into the warehouse first and transforms there with SQL, which keeps lineage and lets you reprocess history; ETL transforms before load and suits strict pre-load masking needs.

### Quick Reference: Pipeline Failure Triage

| Symptom | Likely Cause | First Check |
| --- | --- | --- |
| Row counts jump after a join | Non-unique join key | \`COUNT(*)\` vs. \`COUNT(DISTINCT key)\` on both sides |
| Yesterday's numbers changed | Late-arriving or updated source rows | Lookback window and merge key |
| DAG succeeds, dashboard is empty | Upstream table empty or stale | Freshness and row-count tests |
| Duplicate events downstream | At-least-once delivery without dedup | Dedup on event ID or primary key |
| Slow query | Missing index or full scan | \`EXPLAIN (ANALYZE, BUFFERS)\` |

## Module 3 Readiness Checklist

- [ ] Can map a client's CRM, ERP, ticketing, and file repositories into a clean ingestion architecture.
- [ ] Can write window functions, deduplication CTEs, and recursive queries, and diagnose slow queries with \`EXPLAIN ANALYZE\`.
- [ ] Can explain OLTP vs. OLAP, ETL vs. ELT, and when incremental batch beats Kafka streaming.
- [ ] Can build an incremental \`dbt\` model with schema tests and orchestrate it via an Airflow DAG.
- [ ] Can implement the four data quality checks and explain why a semantic layer is essential for enterprise AI accuracy.
- [ ] Can profile an unfamiliar source table (row counts, null rates, key uniqueness) before designing transformations.
- [ ] Can triage a pipeline symptom to its likely cause using the failure-triage table.`;
})(window);
