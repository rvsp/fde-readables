import module01Md from './content/modules/module-01.md?raw';
import module02Md from './content/modules/module-02.md?raw';
import module03Md from './content/modules/module-03.md?raw';
import module04Md from './content/modules/module-04.md?raw';
import module05Md from './content/modules/module-05.md?raw';
import module06Md from './content/modules/module-06.md?raw';
import module07Md from './content/modules/module-07.md?raw';
import module08Md from './content/modules/module-08.md?raw';
import module09Md from './content/modules/module-09.md?raw';
import module10Md from './content/modules/module-10.md?raw';
import capstoneMd from './content/modules/capstone.md?raw';

export type TrackId = 'foundations' | 'security-cloud' | 'applied-ai' | 'production';

export interface ModuleEntry {
  id: string;
  numberLabel: string;
  title: string;
  shortTitle: string;
  hours: number | null;
  hoursLabel: string;
  track: TrackId;
  trackLabel: string;
  summary: string;
  topicsCount: number;
  readMinutes: number;
  image: string;
  imageAlt: string;
  imageCaption: string;
  keyTopics: string[];
  markdown: string;
}

export const HERO_IMAGE = '/src/assets/images/fde_editorial_desk_clean_1797505917576.jpg';

const IMG_BLUEPRINT = '/src/assets/images/fde_editorial_desk_clean_1797505917576.jpg';
const IMG_PIPELINES = '/src/assets/images/data_pipeline_isometric_1797502226674.jpg';
const IMG_CLOUD_SEC = '/src/assets/images/security_cloud_topology_1797502227345.jpg';
const IMG_RAG = '/src/assets/images/rag_knowledge_architecture_1797502228409.jpg';
const IMG_AGENTS = '/src/assets/images/ai_agents_mcp_mesh_1797502227939.jpg';
const IMG_PROD = '/src/assets/images/evals_compliance_production_1797502229950.jpg';

export const TRACKS: {id: 'all' | TrackId; label: string}[] = [
  {id: 'all', label: 'All Modules'},
  {id: 'foundations', label: 'Foundations & Data'},
  {id: 'security-cloud', label: 'Identity & Cloud'},
  {id: 'applied-ai', label: 'RAG & AI Agents'},
  {id: 'production', label: 'Evals, Compliance & Delivery'},
];

export const MODULES: ModuleEntry[] = [
  {
    id: 'module-01',
    numberLabel: '01',
    title: 'FDE Foundations & Customer Discovery',
    shortTitle: 'FDE Foundations & Discovery',
    hours: 6,
    hoursLabel: '6 hrs',
    track: 'foundations',
    trackLabel: 'Foundations & Data',
    summary:
      'Origins of the embedded FDE operating model, the six-stage lifecycle, workflow discovery, deciding when SQL beats AI, KPI baselines, and Architecture Decision Records.',
    topicsCount: 7,
    readMinutes: 14,
    image: IMG_BLUEPRINT,
    imageAlt: 'Architectural drafting table showing enterprise system blueprints and modular node diagrams',
    imageCaption: 'Plate 01 — Systems discovery blueprint mapping current workflows, trust boundaries, and target architecture.',
    keyTopics: ['FDE Model & Lifecycle', 'Workflow Discovery', 'AI vs. Rules/SQL', 'KPIs & ADRs'],
    markdown: module01Md,
  },
  {
    id: 'module-02',
    numberLabel: '02',
    title: 'Python for Integration Engineering',
    shortTitle: 'Python for Integration',
    hours: 8,
    hoursLabel: '8 hrs',
    track: 'foundations',
    trackLabel: 'Foundations & Data',
    summary:
      'Production Python with uv and Pydantic v2, async httpx connectors, pagination, backoff retries, HMAC webhooks, FastAPI microservices, pandas normalization, pytest contracts, and rapid demo UIs.',
    topicsCount: 11,
    readMinutes: 18,
    image: IMG_PIPELINES,
    imageAlt: 'Isometric technical illustration of precision conduits and modular data integration blocks',
    imageCaption: 'Plate 02 — High-reliability API connectors, webhook verification, and data normalization pipelines.',
    keyTopics: ['uv & Pydantic v2', 'Async httpx & Retries', 'FastAPI & Webhooks', 'pytest & Streamlit'],
    markdown: module02Md,
  },
  {
    id: 'module-03',
    numberLabel: '03',
    title: 'Enterprise Data Integration & Pipelines',
    shortTitle: 'Enterprise Data & Pipelines',
    hours: 8,
    hoursLabel: '8 hrs',
    track: 'foundations',
    trackLabel: 'Foundations & Data',
    summary:
      'Connecting CRM/ERP/ITSM systems, advanced SQL window functions and EXPLAIN tuning, warehouses vs. lakehouses, dbt incremental models, Airflow DAGs, Kafka CDC, data quality, and semantic layers.',
    topicsCount: 11,
    readMinutes: 18,
    image: IMG_PIPELINES,
    imageAlt: 'Isometric enterprise data reservoirs linked through modular transformation channels',
    imageCaption: 'Plate 03 — Enterprise ELT, CDC event streaming, dbt transformations, and canonical semantic definitions.',
    keyTopics: ['Advanced SQL & EXPLAIN', 'dbt & Airflow DAGs', 'Kafka & CDC', 'Semantic Layer'],
    markdown: module03Md,
  },
  {
    id: 'module-04',
    numberLabel: '04',
    title: 'Enterprise Identity, Auth & API Security',
    shortTitle: 'Identity, Auth & API Security',
    hours: 8,
    hoursLabel: '8 hrs',
    track: 'security-cloud',
    trackLabel: 'Identity & Cloud',
    summary:
      'Okta and Entra ID SSO, OAuth 2.0 PKCE and Client Credentials, OIDC JWT verification, SAML 2.0 assertions, SCIM lifecycle provisioning, RBAC/ABAC group mapping, OWASP API Top 10, mTLS, and secrets rotation.',
    topicsCount: 10,
    readMinutes: 16,
    image: IMG_CLOUD_SEC,
    imageAlt: 'Architectural illustration of concentric security perimeters and protected enterprise bridges',
    imageCaption: 'Plate 04 — Zero-trust enterprise authentication, delegated authorization, and secrets boundaries.',
    keyTopics: ['OAuth 2.0 & OIDC', 'SAML 2.0 & SCIM', 'RBAC / ABAC Mapping', 'mTLS & Secrets Rotation'],
    markdown: module04Md,
  },
  {
    id: 'module-05',
    numberLabel: '05',
    title: 'Cloud Deployment in Customer Environments',
    shortTitle: 'Cloud Deployment & VPCs',
    hours: 8,
    hoursLabel: '8 hrs',
    track: 'security-cloud',
    trackLabel: 'Identity & Cloud',
    summary:
      'SaaS vs. BYOC vs. air-gapped models, AWS VPCs and PrivateLink, least-privilege IAM cross-account roles, multi-stage Docker, Terraform remote state, Bedrock/Azure OpenAI/Vertex AI, vLLM, and CI/CD.',
    topicsCount: 10,
    readMinutes: 17,
    image: IMG_CLOUD_SEC,
    imageAlt: 'Layered private cloud network enclosures and isolated enterprise infrastructure nodes',
    imageCaption: 'Plate 05 — Multi-AZ customer VPC deployment, Terraform IaC, and private managed LLM endpoints.',
    keyTopics: ['VPC & PrivateLink', 'Multi-Stage Docker', 'Terraform & CI/CD', 'Bedrock / Vertex / vLLM'],
    markdown: module05Md,
  },
  {
    id: 'module-06',
    numberLabel: '06',
    title: 'RAG & Enterprise Knowledge Systems',
    shortTitle: 'RAG & Knowledge Systems',
    hours: 8,
    hoursLabel: '8 hrs',
    track: 'applied-ai',
    trackLabel: 'RAG & AI Agents',
    summary:
      'Layout-aware PDF and table parsing, chunking trade-offs, vector databases (pgvector, Pinecone, Weaviate), hybrid BM25 + vector search, reranking, SSO ACL pre-filtering, incremental freshness, and Text-to-SQL.',
    topicsCount: 10,
    readMinutes: 18,
    image: IMG_RAG,
    imageAlt: 'Editorial illustration of layered documents transforming into a crystalline semantic vector lattice',
    imageCaption: 'Plate 06 — Document parsing, structure-aware chunking, hybrid retrieval, and ACL-enforced grounding.',
    keyTopics: ['Layout Parsing & Chunking', 'pgvector & Hybrid RRF', 'SSO ACL Pre-Filtering', 'Text-to-SQL & Freshness'],
    markdown: module06Md,
  },
  {
    id: 'module-07',
    numberLabel: '07',
    title: 'AI Agents, Tool Use & MCP',
    shortTitle: 'AI Agents, Tools & MCP',
    hours: 8,
    hoursLabel: '8 hrs',
    track: 'applied-ai',
    trackLabel: 'RAG & AI Agents',
    summary:
      'ReAct fundamentals, strict Pydantic tool schemas, stateful LangGraph orchestration with Postgres checkpoints, human-in-the-loop approval gates, custom OAuth-secured MCP servers, multi-agent patterns, and fine-tuning trade-offs.',
    topicsCount: 10,
    readMinutes: 18,
    image: IMG_AGENTS,
    imageAlt: 'Isometric orchestration prism connected symmetrically to modular enterprise systems and checkpoint gates',
    imageCaption: 'Plate 07 — Bounded stateful agents, standardized MCP tool bridges, and human-in-the-loop checkpoints.',
    keyTopics: ['Tool Schemas & ReAct', 'LangGraph & Checkpoints', 'Custom MCP Servers', 'HITL Gates & Safety'],
    markdown: module07Md,
  },
  {
    id: 'module-08',
    numberLabel: '08',
    title: 'Evals, Observability & LLM Cost Engineering',
    shortTitle: 'Evals, Observability & Cost',
    hours: 6,
    hoursLabel: '6 hrs',
    track: 'production',
    trackLabel: 'Evals, Compliance & Delivery',
    summary:
      'Golden and adversarial eval suites, RAGAS/DeepEval/promptfoo in CI, OpenTelemetry traces and spans, PII and injection guardrails, prompt caching, model cascading, batching, and executive KPI dashboards.',
    topicsCount: 11,
    readMinutes: 16,
    image: IMG_PROD,
    imageAlt: 'Precision optical calibration instruments next to balanced monolithic production blocks',
    imageCaption: 'Plate 08 — Continuous evaluation calibration, trace instrumentation, guardrails, and LLM unit economics.',
    keyTopics: ['Golden & CI Evals', 'Tracing & Spans', 'PII & Schema Guardrails', 'Caching & Model Routing'],
    markdown: module08Md,
  },
  {
    id: 'module-09',
    numberLabel: '09',
    title: 'Compliance, Responsible AI & Production Readiness',
    shortTitle: 'Compliance & Prod Readiness',
    hours: 5,
    hoursLabel: '5 hrs',
    track: 'production',
    trackLabel: 'Evals, Compliance & Delivery',
    summary:
      'Engineering controls for SOC 2, HIPAA, GDPR, India DPDP Act 2023, RBI/SEBI data localization, EU AI Act, zero-data-retention guarantees, AI SLOs, multi-model fallbacks, runbooks, and structured handover.',
    topicsCount: 11,
    readMinutes: 15,
    image: IMG_PROD,
    imageAlt: 'Balanced architectural production monoliths and precision measurement tools on drafting slate',
    imageCaption: 'Plate 09 — Regulatory engineering controls, zero-data-retention boundaries, and resilient AI SLOs.',
    keyTopics: ['SOC 2 / HIPAA / DPDP', 'RBI & SEBI Residency', 'EU AI Act & ZDR', 'SLOs, Fallbacks & Runbooks'],
    markdown: module09Md,
  },
  {
    id: 'module-10',
    numberLabel: '10',
    title: 'Stakeholder Communication & PoC-to-Production',
    shortTitle: 'Stakeholders & PoC-to-Prod',
    hours: 5,
    hoursLabel: '5 hrs',
    track: 'production',
    trackLabel: 'Evals, Compliance & Delivery',
    summary:
      'Tailoring updates for executives, users, and InfoSec; handling scope creep with trust; live-demo craft; ADRs and status reports; champion pilots; field-to-product feedback; and all four FDE interview rounds.',
    topicsCount: 8,
    readMinutes: 14,
    image: IMG_BLUEPRINT,
    imageAlt: 'Enterprise architectural blueprint on studio desk illustrating strategic rollout planning',
    imageCaption: 'Plate 10 — Executive storytelling, scope trade-offs, controlled pilots, and FDE interview mastery.',
    keyTopics: ['Audience Framing', 'Scope & Demo Craft', 'Pilot ROI & Adoption', 'FDE Interview Prep'],
    markdown: module10Md,
  },
];

export const CAPSTONE_MODULE: ModuleEntry = {
  id: 'capstone',
  numberLabel: 'CAP',
  title: 'Capstone: End-to-End FDE Deployment',
  shortTitle: 'Capstone Deployment',
  hours: null,
  hoursLabel: 'Separate',
  track: 'production',
  trackLabel: 'End-to-End Synthesis',
  summary:
    'A complete enterprise deployment simulation unifying discovery, Python connectors, dbt marts, Entra ID SSO, Terraform PrivateLink VPC, ACL-aware RAG, custom MCP + HITL agents, CI evals, and executive handover.',
  topicsCount: 5,
  readMinutes: 8,
  image: IMG_PROD,
  imageAlt: 'Precision calibration instruments and architectural production blocks representing capstone launch readiness',
  imageCaption: 'Capstone Plate — Unifying all 10 modules into a production-ready enterprise deployment.',
  keyTopics: ['Discovery & ADRs', 'Data & SSO ACLs', 'RAG + MCP + HITL', 'Terraform, Evals & Handover'],
  markdown: capstoneMd,
};

export const ALL_DOCS: ModuleEntry[] = [...MODULES, CAPSTONE_MODULE];

export function getDocById(id: string): ModuleEntry | undefined {
  return ALL_DOCS.find((doc) => doc.id === id);
}

export function buildFullHandbookMarkdown(): string {
  const header = [
    '# Forward Deployed Engineer (FDE): Common Add-on — Complete Field Guide',
    '',
    'Duration: 70 hours live (Capstone separate) · 10 Core Modules',
    '',
    '---',
    '',
  ].join('\n');

  return (
    header +
    ALL_DOCS.map((doc) => {
      const prefix = doc.id === 'capstone' ? doc.title : `Module ${Number(doc.numberLabel)}: ${doc.title} (${doc.hoursLabel})`;
      return `# ${prefix}\n\n${doc.markdown.trim()}\n\n---\n`;
    }).join('\n')
  );
}
