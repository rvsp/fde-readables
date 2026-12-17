While RAG answers questions over knowledge, **AI Agents** take action across enterprise systems—querying APIs, inspecting database anomalies, opening ServiceNow tickets, and drafting ERP updates. For an FDE, building production agents is less about making models "autonomous" and more about **bounded state machines, clean tool contracts, Model Context Protocol (MCP) integration, and human approval gates**.

## 1. Agent Fundamentals & the ReAct Pattern

An agent consists of four core components:
1. **Model (Reasoning Engine):** Interprets user intent and decides the next step.
2. **Tools:** Typed external functions (search CRM, query SQL, trigger ticket) with clear input/output contracts.
3. **Memory:** Short-term working state (current conversation/graph state) and long-term cross-session recall (user preferences, resolved incident patterns).
4. **Control Loop (Planning / ReAct):** Iteratively performs **Reason → Act (tool call) → Observe (tool result)** until a stop condition or step budget is reached.

## 2. Function Calling & Production Tool Design

Most agent errors come from **sloppy tool definitions**, not weak models. Treat every tool schema like a public SDK:

- Write crystal-clear docstrings specifying **when to use** and **when NOT to use** the tool.
- Use strict **Pydantic / JSON Schema** enums and constraints so the model cannot invent invalid status codes.
- Return **actionable, concise error messages** rather than raw stack traces so the agent can self-correct cleanly.
- Cap returned payload sizes (e.g., max 20 rows + summary count) so one database call doesn't blow the context window.

```python
from typing import Literal
from pydantic import BaseModel, Field

class CreateTicketInput(BaseModel):
    account_id: str = Field(description="Exact CRM account ID starting with 'ACC-', e.g. ACC-1042")
    severity: Literal["P1", "P2", "P3"] = Field(description="P1=outage, P2=degraded, P3=standard request")
    summary: str = Field(max_length=120, description="Single-line factual incident title")
    evidence_citations: list[str] = Field(min_length=1, description="Document or log IDs supporting this ticket")
```

## 3. Stateful Orchestration with LangGraph

Free-running `while True` agent loops are notoriously unpredictable in enterprise production. **LangGraph** models agent execution as an explicit **stateful directed graph**:

- **Typed State:** A shared state dictionary (messages, retrieved docs, risk score, approval status, step counter) updated deterministically by each node.
- **Nodes & Conditional Edges:** Separate reasoning nodes, deterministic validation nodes, and tool execution nodes with explicit routing rules (`if step_count >= 6: route_to_fallback`).
- **Checkpoints & Persistence:** Persist graph state in PostgreSQL after every node transition. If an execution pauses for **human approval** (even for 12 hours), it resumes seamlessly from the exact checkpoint without re-running prior steps.

:::diagram{id="langgraph-mcp-agent"}:::

## 4. Human-in-the-Loop (HITL) Approval Gates

Never let an enterprise agent silently execute **irreversible or high-blast-radius actions**—refunds, wire transfers, customer-facing emails, production config writes, or record deletions.

Classify every tool into three autonomy tiers:
- **Tier 0 (Read-Only):** Auto-execute freely within the user's SSO permissions (`get_account`, `search_policies`).
- **Tier 1 (Reversible Internal Draft):** Auto-execute with audit trail (`create_draft_email`, `add_internal_note`).
- **Tier 2 (External / Financial / Destructive Write):** Mandatory **LangGraph `interrupt()` approval gate** displaying the exact structured payload diff to an authorized human reviewer before committing.

```python
from langgraph.types import interrupt

def execute_refund_node(state: AgentState) -> AgentState:
    proposal = state["refund_proposal"]
    # Pause graph execution and persist checkpoint until reviewer approves/rejects
    decision = interrupt({
        "action": "issue_refund",
        "invoice_id": proposal.invoice_id,
        "amount_usd": float(proposal.amount_usd),
        "reason": proposal.reason,
    })
    if not decision.get("approved"):
        return {**state, "status": "rejected_by_human", "reviewer_note": decision.get("note")}

    receipt = billing_client.issue_refund(proposal, approved_by=decision["reviewer_id"])
    return {**state, "status": "completed", "receipt_id": receipt.id}
```

## 5. Model Context Protocol (MCP)

Before **MCP**, every AI application needed bespoke N×M connector glue for Salesforce, Postgres, Jira, and Slack. MCP standardizes how AI hosts connect to enterprise tools and data sources—like USB-C for AI integrations.

### MCP Architecture

- **MCP Host:** The user-facing application or agent runtime (Claude Desktop, IDE, custom internal copilot).
- **MCP Client:** Protocol client inside the host managing 1:1 sessions with servers over `stdio` (local) or **Streamable HTTP** (remote enterprise deployment).
- **MCP Server:** Lightweight service exposing three primitives:
  - **Tools** (model-controlled actions like `query_crm_account`)
  - **Resources** (read-only structured data URIs like `erp://orders/ORD-991`)
  - **Prompts** (reusable domain workflow templates)

### Building a Scoped Custom MCP Server (Python)

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("enterprise-ticketing-mcp")

@mcp.tool()
async def get_open_incidents(account_id: str, limit: int = 10) -> dict:
    """Fetch open ServiceNow incidents for a verified enterprise account."""
    bounded_limit = min(max(limit, 1), 25)
    incidents = await servicenow_client.list_incidents(account_id=account_id, state="open", limit=bounded_limit)
    return {"account_id": account_id, "count": len(incidents), "incidents": incidents}
```

### MCP Security Essentials

- Always authenticate remote MCP servers with **OAuth 2.1 Bearer tokens** validated per request—never expose unauthenticated internal MCP endpoints.
- Enforce **least-privilege tool scoping** per user role (a support analyst's session shouldn't even *discover* admin write tools).
- Log every MCP tool invocation with `user_sub`, `tool_name`, `arguments_hash`, and `result_status` to the central audit stream.

## 6. Multi-Agent Patterns & Agent Memory

Multi-agent systems (LangGraph, CrewAI, AutoGen) only pay off when tasks naturally separate into distinct tool sets or verification roles:

- **Supervisor Pattern:** A router agent delegates subtasks to specialized sub-agents (SQL Analyst, Policy Researcher, Ticket Drafter) and merges outputs.
- **Planner–Executor:** A frontier model produces an explicit JSON plan; fast cheaper workers execute individual steps deterministically.
- **Generator–Reviewer (Critic):** A second isolated prompt/model audits drafts against compliance rules or schema invariants before surfacing to users.
- **Short-Term vs. Long-Term Memory:** Keep short-term memory scoped to the thread with summarization/trimming; store long-term memory (e.g., recurring client glossary terms, approved escalation paths) in an explicit, inspectable, user-editable database table—not opaque vector blobs.

## 7. Failure Modes, Workflow vs. Agent & Fine-Tuning Awareness

### Classic Agent Failure Modes & Mitigations

| Failure Mode | Mitigation |
| --- | --- |
| **Infinite Retry Loops** | Hard `max_steps` ceiling (e.g., 8), cycle detector on repeated tool + args |
| **Hallucinated Tool Calls / Args** | Strict Pydantic validation + explicit enum schemas + tool-call evals |
| **Over-Reaching Permissions** | Per-user delegated OAuth tokens + Tier-2 HITL approval gates |
| **Prompt Injection via Retrieved Data** | Separate system instructions from untrusted external data; require HITL on writes |

### Workflow vs. Agent: Prefer Determinism First

If you already know the exact sequence of steps (*Step 1: Fetch invoice → Step 2: Run SQL check → Step 3: Draft summary*), build a **deterministic workflow** (plain Python / static LangGraph edges). Upgrade to an **open-ended agent** only when the sequence of tool calls genuinely cannot be predetermined in advance.

### Fine-Tuning Awareness

Follow the FDE optimization ladder: **Prompt Engineering → Structured Retrieval (RAG) → Tool Use & Eval Iteration → Fine-Tuning**. Fine-tuning only pays off when you have thousands of high-quality verified examples and need strict domain style/format adherence, ultra-low latency via a small distilled model, or specialized classification where prompting plateaus. Never fine-tune to inject frequently changing facts—that belongs in RAG.

## Module 7 Readiness Checklist

- [ ] Can design strict, self-documenting Pydantic tool schemas with bounded outputs and clean errors.
- [ ] Can build a stateful LangGraph workflow with conditional routing, checkpoints, and HITL `interrupt()` gates.
- [ ] Can build and secure a custom enterprise MCP server with OAuth authentication and role-scoped tool exposure.
- [ ] Can identify and prevent infinite loops, hallucinated parameters, and prompt-injection tool misuse.
- [ ] Can justify deterministically when to use a fixed workflow vs. an agent, and when fine-tuning is (and isn't) worth it.
