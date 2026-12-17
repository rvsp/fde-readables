The separate **End-to-End FDE Deployment Capstone** synthesizes all 10 modules into a single realistic enterprise delivery simulation—from raw executive discovery brief to a secure, evaluated, Terraform-provisioned production handover.

## Capstone Scenario Overview

You are embedded as the lead Forward Deployed Engineer inside **Meridian Global Logistics**, a mid-market freight and customs operator. Their Operations Desk handles `1,800` shipment exception tickets per day across Salesforce Service Cloud, a PostgreSQL ERP database, and `6,400` regional carrier SOP PDFs stored in SharePoint.

- **Current Baseline:** Average Handle Time (AHT) is `16.4 minutes` per exception; `22%` of escalated tickets violate carrier-specific customs clauses due to outdated regional PDFs.
- **Hard Constraints:** Entra ID OIDC SSO with regional group ACLs (`apac_ops`, `emea_ops`, `americas_ops`); zero customer data leaving approved cloud regions; mandatory human approval before issuing carrier credit memos above `$500`.

## End-to-End Delivery Milestones

| Phase | Modules Applied | Required Deliverables |
| --- | --- | --- |
| **Phase 1: Discovery & Architecture** | Modules 1, 10 | 1-page Scope Doc with KPIs & non-goals, Current vs. Target Architecture diagram, 2 written ADRs |
| **Phase 2: Data & Integration Layer** | Modules 2, 3, 4 | FastAPI + Pydantic connector service, incremental `dbt` + SQL reconciliation mart, OIDC JWT verification + RBAC/ABAC middleware |
| **Phase 3: Knowledge & Agent Core** | Modules 6, 7 | Layout-aware RAG pipeline (pgvector hybrid search + SSO ACL pre-filter), custom MCP server for ERP/ticketing, LangGraph workflow with HITL approval gate |
| **Phase 4: Cloud & Production Hardening** | Modules 5, 8, 9 | Multi-stage Dockerfile, Terraform VPC/PrivateLink module, 60-case Golden + Adversarial eval suite in CI, PII/injection guardrails, cost/SLO dashboard, Operational Runbook |
| **Phase 5: Executive Demo & Handover** | Module 10 | Live 15-minute stakeholder demo, pilot ROI readout against baseline, reverse-shadowing KT checklist |

## Capstone Evaluation Rubric (Go-Live Sign-Off)

- [ ] **Security & Access Control:** `100%` pass rate on cross-region unauthorized document retrieval tests; zero secrets in Git or logs.
- [ ] **Accuracy & Grounding:** RAG Faithfulness `>= 0.93` and Context Recall@5 `>= 0.88` across the blinded Golden Eval Set.
- [ ] **Reliability & Economics:** P95 latency `< 5.0s`, automated fallback verified under simulated LLM throttling, unit cost `< $0.035` per resolved ticket.
- [ ] **Reproducibility & Handover:** Fresh staging deploy succeeds cleanly via `terraform apply` + CI pipeline, and a peer engineer executes the rollback runbook in under 2 minutes.
