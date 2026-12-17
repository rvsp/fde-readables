Forward Deployed Engineers (FDEs) bridge the last mile between general-purpose software platforms and the messy operational reality of enterprise customers. Where a core product engineer optimizes for universal abstractions, an FDE optimizes for **time-to-outcome inside a specific customer's constraints**—legacy databases, strict InfoSec policies, ambiguous executive goals, and real human workflows.

## 1. The Forward Deployed Engineer Model

### Origins at Palantir and Modern Adoption

The FDE role originated at **Palantir Technologies** in the late 2000s. Rather than shipping software over the fence and handing off implementation to external consultants, Palantir embedded full-stack engineers directly inside intelligence agencies, defense commands, airlines, and financial institutions. Those engineers built custom data integrations, operational UIs, and analytical pipelines on top of Palantir's core platform—and fed recurring field patterns back into the core product roadmap.

Today, three distinct categories of organizations run FDE teams:

- **AI Labs (OpenAI, Anthropic, Cohere, Mistral):** Embed FDEs with strategic enterprise customers to design custom evaluation harnesses, build secure RAG and agentic workflows, fine-tune or prompt-engineer domain pipelines, and unblock InfoSec reviews.
- **Enterprise SaaS & Data Platforms (Scale AI, Databricks, Snowflake, Glean, Harvey):** Deploy FDEs to wire customer ERPs, CRMs, identity providers, and unstructured repositories into the platform so customers reach measurable business value within weeks rather than quarters.
- **IT Services & AI Consultancies:** Run FDE pods as high-velocity, code-first delivery units that pair architecture discovery with rapid production shipping rather than slide-deck advisory.

### How FDE Compares to Adjacent Roles

| Dimension | Forward Deployed Engineer (FDE) | Solutions Engineer (SE) | Management / Tech Consultant | Applied AI Engineer | Support Engineer |
| --- | --- | --- | --- | --- | --- |
| **Primary Mandate** | Ship working production systems inside client environments | Win technical buy-in during pre-sales and PoCs | Diagnose strategy, governance, and operating models | Build and optimize core ML/LLM capabilities for a product | Resolve incidents, tickets, and product defects |
| **Code Ownership** | High — owns integrations, pipelines, infra, and evals | Low to Medium — demos, prototypes, technical validation | Low — primarily frameworks, roadmaps, and assessments | High — core model pipelines, training, inference | Low — reproductions, patches, diagnostics |
| **Client Embeddedness** | Deep — joins client standups, Slack/Teams, VPCs | Moderate — deal-cycle meetings and workshops | High — executive alignment and PMO workshops | Minimal — shielded by product management | Reactive — ticket and escalation driven |
| **Success Metric** | Production adoption, business KPI lift, expansion | Closed-won ARR and technical win rate | Deliverable sign-off and transformation milestones | Model quality, latency, and platform reliability | SLA adherence, MTTR, and CSAT |

### What Being "Embedded" Actually Means

Being embedded does not mean acting as staff augmentation taking Jira tickets blindly. An effective FDE operates as a **technical founder inside the customer account**:

- **Morning (09:00–11:00):** Join the client's operational standup or shadow an actual end user (claims adjuster, supply-chain planner, clinical reviewer) to observe where manual copy-pasting or slow lookups break their workflow.
- **Midday (11:00–15:30):** Write integration code, debug VPC peering or SSO token claims with the client's platform team, iterate on data schemas, and run evaluation batches against real anonymized samples.
- **Late Afternoon (15:30–17:30):** Demo incremental progress to the business sponsor, document architectural decisions, log product gaps for your core engineering team, and unblock tomorrow's dependencies.

> **Field Note:** The fastest way to earn trust on Day 1 is to sit beside an operator doing the actual job for 45 minutes. Executives describe how the process is *supposed* to work; operators show you the spreadsheet, three browser tabs, and workaround that actually run the business.

## 2. The FDE Lifecycle

Every successful engagement moves deliberately through six stages. Skipping earlier gates—especially scoping and baseline measurement—is the primary reason prototypes stall in "PoC purgatory."

:::diagram{id="fde-lifecycle"}:::

1. **Discover:** Understand the real operational bottleneck, shadow users, audit data sources, and surface hard security or compliance constraints.
2. **Scope:** Convert discovery findings into a crisp problem statement, explicit out-of-scope boundaries, target metrics, and a 4–6 week delivery plan.
3. **Prototype:** Build a thin vertical slice using real (or realistically masked) client data to prove feasibility and uncover hidden edge cases early.
4. **Deploy:** Harden authentication, networking, observability, evaluations, CI/CD, and runbooks inside the client's target cloud or VPC environment.
5. **Hand Over:** Train client engineers and operators, transfer documentation and IaC repositories, and establish the long-term support model.
6. **Expand:** Measure post-launch business impact against baseline, identify adjacent workflows sharing the same data foundation, and propose Phase 2.

## 3. Customer Discovery

### Separating Stated Needs from Actual Needs

Clients routinely arrive with a **solution disguised as a requirement**: *"We need an AI agent connected to all 40 of our SharePoint sites."* If an FDE builds that verbatim, the system will drown in stale documents, permission leaks, and vague user expectations.

Use the **"Five Whys" for Workflow Discovery** to peel back the solution bias:

- *What happens right before a user opens this tool, and what decision do they make immediately after?*
- *Which specific step currently takes the longest or produces the most rework?*
- *If this system works flawlessly on Monday morning, which metric moves by Friday?*
- *Where does the source-of-truth data actually live—and how fresh, complete, and accessible is it?*
- *Who owns InfoSec sign-off, cloud provisioning, and production data access, and what is their realistic lead time?*

### Mapping Systems, Data Sources, and Constraints

During week one, produce a structured **System & Constraint Inventory** before writing production code:

| System / Layer | Key Discovery Questions | Common Field Gotchas |
| --- | --- | --- |
| **Systems of Record** | CRM (Salesforce), ERP (SAP/NetSuite), ITSM (ServiceNow), custom SQL DBs? | API rate limits, custom fields with cryptic names, stale staging sandboxes |
| **Unstructured Data** | SharePoint, Google Drive, Confluence, S3 PDFs, scanned images? | Broken OCR, conflicting document versions, folder-level ACLs |
| **Identity & Access** | Okta, Microsoft Entra ID, Keycloak? OIDC or SAML? Group structure? | Nested AD groups, inconsistent user emails across tools |
| **Network & Cloud** | AWS/Azure/GCP? Private VPC only? Air-gapped? Approved LLM regions? | 3-week firewall change tickets, blocked outbound PyPI/npm access |
| **Governance & Risk** | SOC 2, HIPAA, GDPR, DPDP, RBI/SEBI residency rules? Zero-data-retention? | Legal review takes longer than engineering if started late |

## 4. Breaking Down the Problem

### From Vague Business Ask to Technical Components

Suppose a logistics VP asks: *"Help our ops team resolve shipment exceptions faster."* Decompose that ask into discrete architectural blocks:

1. **Trigger / Ingestion:** Exception event arrives from TMS webhook or hourly SQL poll.
2. **Enrichment (Deterministic):** Join order ID against ERP inventory, carrier API status, and customer SLA tier via SQL/API.
3. **Classification & Routing:** Determine exception type (customs hold, damaged cargo, address mismatch).
4. **Drafting / Reasoning (Optional AI):** Retrieve carrier policy SOPs and draft a customer-ready resolution email with cited policy rules.
5. **Action & Approval:** Human ops specialist reviews and clicks Approve to post update back to CRM and notify the customer.

### Deciding Whether AI Is Needed at All

The most credible FDEs routinely advise clients **not** to use an LLM when simpler, cheaper, deterministic engineering wins.

| Problem Characteristic | Use Rules / SQL / Deterministic Code | Use Classical ML | Use LLMs / RAG / Agents |
| --- | --- | --- | --- |
| Exact arithmetic, financial totals, SLA math | Always | Never | Never (delegate to SQL/code tool) |
| Fixed business logic with clear schema | Always | Rarely | Avoid |
| High-volume tabular scoring (fraud, churn, ETA) | Simple thresholds | Always | Only for narrative explanation |
| Unstructured text synthesis, policy Q&A, messy PDF extraction | Brittle regex | Limited | Strong fit |
| Multi-step research across heterogeneous documents & APIs | Hard to maintain | Not applicable | Strong fit with guardrails |

> **Anti-Pattern:** Putting an LLM in the middle of deterministic joins or currency conversions introduces non-determinism, latency, and cost while lowering accuracy. Keep deterministic logic in SQL/Python and reserve the LLM strictly for unstructured interpretation, reasoning, and synthesis.

## 5. Defining Success: KPIs, Baselines, and Acceptance Criteria

Never begin prototyping without writing down **both** business KPIs and technical metrics—and measuring today's baseline before launching anything.

- **Business KPIs:** Average handle time (AHT) per support ticket reduced from `14.2 min` to `< 9.0 min`; first-contact resolution rate increased by `+12%`; manual invoice reconciliation hours cut by `60%`.
- **Technical Metrics:** Retrieval Recall@5 `>= 0.90`; grounded faithfulness `>= 0.95`; P95 end-to-end latency `< 4.5s`; unit cost `< $0.03` per completed workflow; zero unauthorized document leaks (`100%` ACL pass rate).
- **Acceptance Criteria (Go / No-Go Gate):** Concrete, testable statements signed off by both business and technical sponsors prior to production rollout (e.g., *"Across 150 blinded historical tickets scored by 3 domain SMEs, the system produces ready-to-send or lightly-editable drafts on >= 85% of cases with zero critical policy hallucinations"*).

## 6. Solution Architecture: Current State, Target State & Build vs. Buy

Draw two diagrams for every engagement:
1. **Current-State Diagram:** Exposes manual handoffs, swivel-chair workflows, batch delays, and shadow spreadsheets so stakeholders align on *where value is lost*.
2. **Target-State Diagram:** Shows explicit trust boundaries (VPC, IdP, KMS), data flow directions, fallback paths, and ownership boundaries between vendor and client teams.

### Choosing Between Build, Buy, and Configure

- **Configure first** when the platform or an existing client SaaS tool already solves 80% of the requirement via native connectors or workflow builders.
- **Buy** commodity infrastructure (managed vector stores, enterprise SSO, managed LLM endpoints like Bedrock/Vertex, observability platforms) rather than maintaining custom infrastructure.
- **Build custom** strictly where the client's proprietary workflow, domain evaluation harness, or bespoke legacy integration creates differentiated business value.

## 7. Core Documents FDEs Produce

Strong written artifacts scale an FDE's impact across executive sponsors, client security architects, and future engineers who inherit the deployment.

```markdown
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
```

Every FDE engagement folder should maintain five living documents:
1. **Discovery Notes:** Timestamped interview logs, workflow timings, and raw system constraints.
2. **Problem Statement & Scope Doc:** One-page alignment on goals, non-goals, KPIs, owners, and timeline.
3. **Current & Target Architecture Diagrams:** Versioned diagrams showing network, identity, and data boundaries.
4. **Architecture Decision Records (ADRs):** Short immutable records of *why* key trade-offs were chosen.
5. **Handover & Runbook Package:** Operational playbook built incrementally—not rushed in the final week.

## Module 1 Readiness Checklist

- [ ] Can articulate the difference between an FDE, SE, Consultant, and Applied AI Engineer with concrete examples.
- [ ] Can run a structured 45-minute discovery session that separates stated solutions from underlying workflow bottlenecks.
- [ ] Can decide cleanly when deterministic SQL or rules beat an LLM—and explain why to an executive.
- [ ] Can draft a 1-page Scope Document with baseline metrics, technical SLOs, and explicit non-goals.
- [ ] Can author a concise Architecture Decision Record (ADR) documenting trade-offs and security consequences.
