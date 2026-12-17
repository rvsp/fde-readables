"Vibes-based testing" kills enterprise AI projects. Changing a single line in a system prompt or upgrading a model snapshot can silently break 18% of edge cases while your 3 favorite demo prompts still look great. **Evaluations, observability, guardrails, and cost engineering are what turn a cool PoC into a trusted production system.**

## 1. Why Evals Decide Whether a PoC Reaches Production

Enterprise sponsors do not approve production rollouts on anecdotal demos—they approve on **repeatable evidence**. A disciplined evaluation suite answers three executive questions before launch and on every release thereafter:
1. *How accurate is the system across realistic, messy, and adversarial cases?*
2. *Did today's prompt, chunking, or model change improve quality or introduce regressions?*
3. *What is our exact unit cost and P95 latency per completed workflow?*

## 2. Building High-Signal Eval Sets

Start building your **Golden Dataset** in Week 2 alongside domain SMEs—50 to 150 curated cases beat 5,000 synthetic filler prompts every time. Partition every eval suite into three buckets:

- **Golden Core Cases (60%):** Representative real-world tasks paired with expected answers, reference citations, or expected tool calls.
- **Edge & Boundary Cases (25%):** Missing data, conflicting policy revisions, multi-currency dates, empty search results (where the *right* answer is `"I don't have enough evidence"`).
- **Adversarial & Security Inputs (15%):** Prompt injections, PII exfiltration attempts, cross-tenant unauthorized document queries, and malformed inputs.

## 3. Evaluation Methods & Metrics

### Three Complementary Grading Tiers

| Method | Speed & Cost | Best Used For | Limitation |
| --- | --- | --- | --- |
| **Deterministic / Exact-Match** | Instant, $0 | JSON schema validity, SQL results, exact tool selection, ACL leaks | Cannot judge nuanced prose quality |
| **LLM-as-a-Judge** | Fast, pennies | Faithfulness, groundedness, policy tone, rubric scoring (1–5) | Must be calibrated against human SME scores |
| **Human SME Review** | Slow, expensive | Weekly blind audits, calibrating LLM judges, go-live sign-off | Does not scale to every PR |

### Core RAG & Agent Metrics

- **RAG Metrics:**
  - **Context Precision / Recall:** Did retrieval fetch the exact ground-truth chunks near the top?
  - **Faithfulness (Groundedness):** Is every factual claim in the generated answer strictly supported by the retrieved context (zero unsupported fabrication)?
  - **Answer Relevance:** Did the answer actually resolve the user's question concisely?
- **Agent Metrics:**
  - **Task Completion Rate:** Did the end state in the database/CRM match the ground-truth goal?
  - **Tool Selection & Argument Accuracy:** Did the agent call the right tool with valid parameters?
  - **Step Efficiency:** Actual steps taken divided by optimal step count (catches wandering loops).

### Eval Frameworks & CI Regression Testing

Popular FDE tools include **RAGAS** (reference-free and reference-backed RAG metrics), **DeepEval** (pytest-native LLM assertions), and **promptfoo** (YAML-driven prompt/model comparison matrices with red-teaming).

```yaml
# promptfoo / CI regression gate example (run on every PR touching prompts or retrieval)
description: "Claims Policy RAG Regression Gate"
providers:
  - id: bedrock:anthropic.claude-sonnet
tests:
  - vars:
      question: "Are flood damages covered under Standard Tier B?"
      user_groups: ["claims_adjuster"]
    assert:
      - type: contains
        value: "[Policy-FL-2026"
      - type: llm-rubric
        value: "States clearly that Standard Tier B excludes flood unless Rider F-4 is active, with zero fabricated limits."
        threshold: 0.90
```

> **Production Check:** Wire a lightweight deterministic + LLM-judge regression subset into GitHub Actions so any pull request that drops faithfulness below `0.92` or fails a single ACL security test automatically blocks merge.

## 4. LLM Observability: Traces, Spans & Telemetry

:::diagram{id="evals-observability-cost"}:::

Unlike standard REST APIs, an LLM workflow has nested multi-step latency and non-deterministic outputs. Instrument every execution with OpenTelemetry-compatible **Traces and Spans** (Langfuse, LangSmith, Arize Phoenix, or Datadog LLM Observability):

- **Trace:** One end-to-end user request with `trace_id`, `tenant_id`, `user_role`, total latency, and total USD cost.
- **Spans:** Child steps inside the trace—`query_rewrite`, `pgvector_retrieve`, `rerank`, `mcp_tool_call`, `llm_generate`—each recording input/output hashes (PII-redacted), prompt version, model ID, `input_tokens`, `output_tokens`, `cached_tokens`, TTFT, and error codes.

## 5. Production Guardrails

Wrap both **inputs** and **outputs** in fast, layered defense:

1. **PII Detection & Redaction:** Scan inputs/logs via Microsoft Presidio or cloud DLP (`AWS Comprehend` / `Google Cloud DLP`) to mask SSNs, Aadhaar/PAN numbers, credit cards, and phone numbers before logging or sending to external models.
2. **Prompt Injection & Jailbreak Defense:** Enforce clear data/instruction delimiters, run fast classifier guards on untrusted user/document text, and pair with structural least-privilege (even if injected, the agent has no unapproved write permission).
3. **Output Schema Validation:** Enforce structured JSON outputs (`response_format` / Pydantic verification) with bounded retry-on-validation-error so downstream UI and API consumers never crash on malformed prose.

## 6. LLM Cost Engineering

A PoC serving 10 users costs `$40/month`; rolling that exact unoptimized architecture out to 10,000 employees can burn `$35,000/month` overnight. Engineer unit economics deliberately:

- **Token Budgets:** Enforce max context tokens, concise system prompts, and bounded `max_tokens` per workflow step.
- **Prompt Caching:** Place static system instructions, tool schemas, and shared policy handbooks at the **prefix** of the prompt so provider prompt caching slashes input token costs by `70–90%` and cuts TTFT dramatically.
- **Semantic / Exact Response Caching:** Cache deterministic or high-frequency identical queries (e.g., HR holiday policy lookups) in Redis keyed by `(normalized_query, user_acl_hash, index_version)`.
- **Model Routing (Cascading):** Route 75% of routine classification, extraction, and simple Q&A to fast, inexpensive small models; escalate only high-complexity or low-confidence cases to frontier reasoning models.
- **Batch APIs:** For overnight document summarization, ticket tagging, or bulk eval runs, use asynchronous provider Batch APIs for a flat `50%` discount.

### Calculating Cost per Request & Cost per Active User

```text
Cost per Request = (Input_Tokens × $/1M_in) + (Cached_Tokens × $/1M_cached) + (Output_Tokens × $/1M_out)
Monthly Unit Economics = Requests_per_User_per_Day × 22 Workdays × Cost_per_Request
```

Always present unit cost alongside business value on **Stakeholder Dashboards** showing three clean views:
1. **Quality:** Weekly faithfulness score, thumbs-up/edit-acceptance rate, refusal rate.
2. **Cost:** Cost per completed workflow, cache hit ratio, monthly spend vs. budget.
3. **Usage & Adoption:** Weekly active users by team, P50/P95 latency, error rate.

## Module 8 Readiness Checklist

- [ ] Can curate a balanced Golden + Edge + Adversarial eval set with domain SMEs.
- [ ] Can measure RAG faithfulness/recall and Agent completion/tool accuracy using RAGAS, DeepEval, or promptfoo.
- [ ] Can instrument multi-step LLM traces and spans with PII redaction and latency/token tracking.
- [ ] Can implement layered PII, prompt-injection, and output-schema guardrails.
- [ ] Can cut LLM production spend by 60%+ using prompt caching, model routing, token budgets, and batching.
