export interface DiagramSpec {
  caption: string;
  svg: string;
}

const ARROW_MARKER = `
  <defs>
    <marker id="fde-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="currentColor" class="text-slate-400 dark:text-slate-500" />
    </marker>
    <marker id="fde-arrow-accent" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="currentColor" class="text-blue-600 dark:text-blue-400" />
    </marker>
  </defs>
`;

export const DIAGRAMS: Record<string, DiagramSpec> = {
  'fde-lifecycle': {
    caption: 'Fig 1.1 — The six-stage Forward Deployed Engineer engagement lifecycle from initial discovery to production expansion.',
    svg: `<svg viewBox="0 0 760 175" class="w-full h-auto" role="img" aria-label="FDE Lifecycle: Discover, Scope, Prototype, Deploy, Hand over, Expand">
      ${ARROW_MARKER}
      ${[
        ['01', 'Discover', 'Workflow & data', 12],
        ['02', 'Scope', 'KPIs & boundaries', 136],
        ['03', 'Prototype', 'Thin real-data slice', 260],
        ['04', 'Deploy', 'VPC, SSO, evals', 384],
        ['05', 'Hand Over', 'Runbooks & KT', 508],
        ['06', 'Expand', 'Measure & Phase 2', 632],
      ]
        .map(
          ([num, title, sub, x], idx) => `
          <g transform="translate(${x}, 28)">
            <rect width="110" height="88" rx="8" class="fill-slate-50 dark:fill-slate-800/80 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
            <text x="12" y="24" class="fill-blue-700 dark:fill-blue-400 font-mono" font-size="11" font-weight="600">${num}</text>
            <text x="12" y="47" class="fill-slate-900 dark:fill-slate-100" font-size="13" font-weight="600">${title}</text>
            <text x="12" y="68" class="fill-slate-500 dark:fill-slate-400" font-size="10">${sub}</text>
          </g>
          ${idx < 5 ? `<line x1="${Number(x) + 110}" y1="72" x2="${Number(x) + 133}" y2="72" stroke="currentColor" class="text-slate-400 dark:text-slate-500" stroke-width="1.5" marker-end="url(#fde-arrow)" />` : ''}
        `,
        )
        .join('')}
      <path d="M 687 116 L 687 148 L 67 148 L 67 120" fill="none" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.3" stroke-dasharray="4 4" marker-end="url(#fde-arrow-accent)" />
      <text x="380" y="164" text-anchor="middle" class="fill-slate-500 dark:fill-slate-400" font-size="10.5">Field patterns feed back into core product & next workflow discovery</text>
    </svg>`,
  },

  'python-integration-flow': {
    caption: 'Fig 2.1 — Resilient Python integration architecture with HMAC verification, async queuing, backoff retries, and idempotent upserts.',
    svg: `<svg viewBox="0 0 760 205" class="w-full h-auto" role="img" aria-label="Resilient Python Integration Flow">
      ${ARROW_MARKER}
      <g transform="translate(14, 52)">
        <rect width="126" height="82" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="30" class="fill-slate-900 dark:fill-slate-100" font-size="12.5" font-weight="600">External SaaS</text>
        <text x="14" y="49" class="fill-slate-500 dark:fill-slate-400" font-size="10.5">Webhooks & APIs</text>
        <text x="14" y="66" class="fill-slate-500 dark:fill-slate-400 font-mono" font-size="9.5">429 / Pagination</text>
      </g>
      <line x1="140" y1="93" x2="178" y2="93" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />
      <g transform="translate(182, 34)">
        <rect width="154" height="118" rx="8" class="fill-blue-50/70 dark:fill-blue-950/40 stroke-blue-600/40 dark:stroke-blue-400/50" stroke-width="1.3" />
        <text x="14" y="28" class="fill-blue-700 dark:fill-blue-300 font-mono" font-size="10" font-weight="600">FASTAPI EDGE</text>
        <text x="14" y="50" class="fill-slate-900 dark:fill-slate-100" font-size="12.5" font-weight="600">Verify & Validate</text>
        <text x="14" y="70" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• HMAC-SHA256 check</text>
        <text x="14" y="87" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• Pydantic v2 schema</text>
        <text x="14" y="104" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• Return 202 Accepted</text>
      </g>
      <line x1="336" y1="93" x2="374" y2="93" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />
      <g transform="translate(378, 34)">
        <rect width="164" height="118" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="28" class="fill-slate-500 dark:fill-slate-400 font-mono" font-size="10" font-weight="600">ASYNC WORKER</text>
        <text x="14" y="50" class="fill-slate-900 dark:fill-slate-100" font-size="12.5" font-weight="600">Queue & Retry Loop</text>
        <text x="14" y="70" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• httpx + explicit timeout</text>
        <text x="14" y="87" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• Exp. backoff + jitter</text>
        <text x="14" y="104" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• Dead-letter queue</text>
      </g>
      <line x1="542" y1="93" x2="580" y2="93" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />
      <g transform="translate(584, 52)">
        <rect width="162" height="82" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="30" class="fill-slate-900 dark:fill-slate-100" font-size="12.5" font-weight="600">Target Datastore</text>
        <text x="14" y="49" class="fill-slate-500 dark:fill-slate-400" font-size="10.5">Idempotent Upsert</text>
        <text x="14" y="66" class="fill-blue-700 dark:fill-blue-400 font-mono" font-size="9.5">ON CONFLICT UPDATE</text>
      </g>
      <text x="380" y="185" text-anchor="middle" class="fill-slate-500 dark:fill-slate-400" font-size="10.5">Structured JSON logs + correlation_id emitted at every boundary</text>
    </svg>`,
  },

  'enterprise-data-pipeline': {
    caption: 'Fig 3.1 — Modern ELT + CDC architecture separating raw landing, dbt transformations, semantic definitions, and quality gates.',
    svg: `<svg viewBox="0 0 760 220" class="w-full h-auto" role="img" aria-label="Enterprise Data Pipeline Architecture">
      ${ARROW_MARKER}
      <g transform="translate(14, 24)">
        <rect width="136" height="50" rx="6" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="12" y="23" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">CRM / ERP / ITSM</text>
        <text x="12" y="40" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">Salesforce, SAP, ServiceNow</text>
      </g>
      <g transform="translate(14, 88)">
        <rect width="136" height="50" rx="6" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="12" y="23" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">OLTP Databases</text>
        <text x="12" y="40" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">WAL / CDC → Kafka</text>
      </g>
      <g transform="translate(14, 152)">
        <rect width="136" height="50" rx="6" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="12" y="23" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">Files & Docs</text>
        <text x="12" y="40" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">SharePoint, S3, Drive</text>
      </g>
      <line x1="150" y1="49" x2="196" y2="82" stroke="currentColor" class="text-slate-400" stroke-width="1.3" marker-end="url(#fde-arrow)" />
      <line x1="150" y1="113" x2="196" y2="113" stroke="currentColor" class="text-slate-400" stroke-width="1.3" marker-end="url(#fde-arrow)" />
      <line x1="150" y1="177" x2="196" y2="144" stroke="currentColor" class="text-slate-400" stroke-width="1.3" marker-end="url(#fde-arrow)" />

      <g transform="translate(200, 44)">
        <rect width="144" height="136" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="28" class="fill-slate-500 dark:fill-slate-400 font-mono" font-size="9.5" font-weight="600">ORCHESTRATION</text>
        <text x="14" y="52" class="fill-slate-900 dark:fill-slate-100" font-size="12.5" font-weight="600">Airflow + Kafka</text>
        <text x="14" y="75" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• Incremental batch</text>
        <text x="14" y="94" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• CDC event stream</text>
        <text x="14" y="113" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">• Retries & SLAs</text>
      </g>
      <line x1="344" y1="112" x2="380" y2="112" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />

      <g transform="translate(384, 30)">
        <rect width="186" height="164" rx="8" class="fill-blue-50/70 dark:fill-blue-950/40 stroke-blue-600/40 dark:stroke-blue-400/50" stroke-width="1.3" />
        <text x="14" y="26" class="fill-blue-700 dark:fill-blue-300 font-mono" font-size="9.5" font-weight="600">WAREHOUSE / LAKEHOUSE</text>
        <rect x="14" y="38" width="158" height="32" rx="5" class="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" />
        <text x="24" y="58" class="fill-slate-800 dark:fill-slate-200" font-size="11">Raw Immutable Bronze</text>
        <rect x="14" y="80" width="158" height="32" rx="5" class="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" />
        <text x="24" y="100" class="fill-slate-800 dark:fill-slate-200" font-size="11">dbt Staging & Tests</text>
        <rect x="14" y="122" width="158" height="32" rx="5" class="fill-white dark:fill-slate-900 stroke-blue-500/50" />
        <text x="24" y="142" class="fill-blue-700 dark:fill-blue-300" font-size="11" font-weight="600">Semantic Gold Marts</text>
      </g>
      <line x1="570" y1="112" x2="606" y2="112" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.5" marker-end="url(#fde-arrow-accent)" />

      <g transform="translate(610, 44)">
        <rect width="136" height="136" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="28" class="fill-slate-500 dark:fill-slate-400 font-mono" font-size="9.5" font-weight="600">CONSUMERS</text>
        <text x="14" y="54" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">BI & Executive KPIs</text>
        <text x="14" y="80" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">Text-to-SQL Tools</text>
        <text x="14" y="106" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">RAG & Agent APIs</text>
      </g>
    </svg>`,
  },

  'auth-oidc-scim': {
    caption: 'Fig 4.1 — Enterprise identity flow combining OAuth 2.0 + OIDC PKCE login, backend JWKS verification, SCIM lifecycle sync, and RBAC/ABAC enforcement.',
    svg: `<svg viewBox="0 0 760 220" class="w-full h-auto" role="img" aria-label="Enterprise OIDC, SCIM, and RBAC Flow">
      ${ARROW_MARKER}
      <g transform="translate(18, 22)">
        <rect width="144" height="58" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="26" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">Enterprise User</text>
        <text x="14" y="44" class="fill-slate-500 dark:fill-slate-400" font-size="10">Browser / SPA + PKCE</text>
      </g>
      <g transform="translate(302, 22)">
        <rect width="160" height="58" rx="8" class="fill-blue-50/70 dark:fill-blue-950/40 stroke-blue-600/40 dark:stroke-blue-400/50" stroke-width="1.3" />
        <text x="14" y="26" class="fill-blue-700 dark:fill-blue-300" font-size="12" font-weight="600">Identity Provider</text>
        <text x="14" y="44" class="fill-slate-600 dark:fill-slate-300" font-size="10">Okta / Entra ID / Keycloak</text>
      </g>
      <g transform="translate(592, 22)">
        <rect width="150" height="58" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="26" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">HRIS Directory</text>
        <text x="14" y="44" class="fill-slate-500 dark:fill-slate-400" font-size="10">Join / Move / Offboard</text>
      </g>

      <line x1="162" y1="45" x2="298" y2="45" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.4" marker-end="url(#fde-arrow-accent)" />
      <text x="230" y="38" text-anchor="middle" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">1. OIDC Auth + PKCE</text>
      <line x1="298" y1="62" x2="166" y2="62" stroke="currentColor" class="text-slate-400" stroke-width="1.3" marker-end="url(#fde-arrow)" />
      <text x="230" y="75" text-anchor="middle" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">2. Signed JWT + Groups</text>

      <line x1="592" y1="51" x2="466" y2="51" stroke="currentColor" class="text-slate-400" stroke-width="1.3" marker-end="url(#fde-arrow)" />
      <text x="529" y="43" text-anchor="middle" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">Group Sync</text>

      <g transform="translate(100, 122)">
        <rect width="560" height="78" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="20" y="26" class="fill-blue-700 dark:fill-blue-400 font-mono" font-size="10" font-weight="600">FDE APPLICATION BACKEND (ZERO-TRUST API GATEWAY)</text>
        <text x="20" y="48" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">JWKS Verify  →  Map IdP Groups (RBAC / ABAC)  →  Scoped DB & RAG Query</text>
        <text x="20" y="66" class="fill-slate-500 dark:fill-slate-400" font-size="10">SCIM /Users & /Groups webhooks automatically revoke offboarded sessions</text>
      </g>

      <line x1="90" y1="80" x2="150" y2="120" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.4" marker-end="url(#fde-arrow-accent)" />
      <line x1="382" y1="80" x2="382" y2="118" stroke="currentColor" class="text-slate-400" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#fde-arrow)" />
      <text x="394" y="104" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">SCIM Provisioning + JWKS</text>
    </svg>`,
  },

  'aws-vpc-privatelink': {
    caption: 'Fig 5.1 — Multi-AZ customer AWS VPC deployment isolating compute and pgvector inside private subnets with PrivateLink to Bedrock & Secrets Manager.',
    svg: `<svg viewBox="0 0 760 230" class="w-full h-auto" role="img" aria-label="AWS Private VPC and PrivateLink Deployment">
      ${ARROW_MARKER}
      <rect x="14" y="14" width="510" height="202" rx="10" class="fill-slate-50/70 dark:fill-slate-900/60 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.3" stroke-dasharray="5 4" />
      <text x="28" y="34" class="fill-slate-600 dark:fill-slate-300 font-mono" font-size="10.5" font-weight="600">CUSTOMER AWS VPC (10.20.0.0/16 · MULTI-AZ)</text>

      <g transform="translate(28, 48)">
        <rect width="128" height="150" rx="8" class="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="12" y="22" class="fill-slate-500 dark:fill-slate-400 font-mono" font-size="9.5">PUBLIC SUBNET</text>
        <rect x="12" y="36" width="104" height="44" rx="6" class="fill-slate-50 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" />
        <text x="20" y="56" class="fill-slate-900 dark:fill-slate-100" font-size="11" font-weight="600">Internal ALB</text>
        <text x="20" y="71" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">TLS 1.3 + WAF</text>
        <rect x="12" y="92" width="104" height="44" rx="6" class="fill-slate-50 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" />
        <text x="20" y="112" class="fill-slate-900 dark:fill-slate-100" font-size="11" font-weight="600">NAT Gateway</text>
        <text x="20" y="127" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">Egress allowlist</text>
      </g>

      <g transform="translate(184, 48)">
        <rect width="322" height="150" rx="8" class="fill-blue-50/50 dark:fill-blue-950/30 stroke-blue-600/40 dark:stroke-blue-400/50" stroke-width="1.3" />
        <text x="14" y="22" class="fill-blue-700 dark:fill-blue-300 font-mono" font-size="9.5" font-weight="600">PRIVATE SUBNETS (NO PUBLIC IPs)</text>
        <rect x="14" y="36" width="136" height="98" rx="6" class="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" />
        <text x="24" y="58" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">ECS Fargate</text>
        <text x="24" y="76" class="fill-slate-500 dark:fill-slate-400" font-size="10">FastAPI + MCP</text>
        <text x="24" y="94" class="fill-slate-500 dark:fill-slate-400" font-size="10">Least-priv IAM</text>
        <text x="24" y="112" class="fill-slate-500 dark:fill-slate-400" font-size="10">Non-root Docker</text>

        <rect x="168" y="36" width="140" height="98" rx="6" class="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" />
        <text x="178" y="58" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">Aurora Postgres</text>
        <text x="178" y="76" class="fill-slate-500 dark:fill-slate-400" font-size="10">pgvector + ACLs</text>
        <text x="178" y="94" class="fill-slate-500 dark:fill-slate-400" font-size="10">KMS CMEK at rest</text>
        <text x="178" y="112" class="fill-slate-500 dark:fill-slate-400" font-size="10">SG port 5432 only</text>
      </g>

      <line x1="144" y1="106" x2="194" y2="106" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.5" marker-end="url(#fde-arrow-accent)" />
      <line x1="334" y1="130" x2="348" y2="130" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />

      <g transform="translate(566, 36)">
        <rect width="178" height="162" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="24" class="fill-blue-700 dark:fill-blue-400 font-mono" font-size="9.5" font-weight="600">AWS PRIVATELINK</text>
        <text x="14" y="52" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">Amazon Bedrock</text>
        <text x="14" y="68" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">Regional ZDR inference</text>
        <text x="14" y="98" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">Secrets Manager</text>
        <text x="14" y="114" class="fill-slate-500 dark:fill-slate-400" font-size="9.5">Auto-rotated credentials</text>
        <text x="14" y="142" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">S3 & CloudWatch</text>
      </g>
      <line x1="506" y1="118" x2="562" y2="118" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.6" marker-end="url(#fde-arrow-accent)" />
    </svg>`,
  },

  'rag-enterprise-pipeline': {
    caption: 'Fig 6.1 — End-to-end permission-aware Enterprise RAG pipeline with hybrid BM25 + vector retrieval, cross-encoder reranking, and inline citations.',
    svg: `<svg viewBox="0 0 760 190" class="w-full h-auto" role="img" aria-label="Enterprise RAG Pipeline">
      ${ARROW_MARKER}
      ${[
        ['1. INGEST', 'Layout Parse', 'PDF tables, OCR\n+ ACL metadata', 12, false],
        ['2. INDEX', 'Hybrid Store', 'pgvector HNSW\n+ BM25 tsvector', 136, false],
        ['3. RETRIEVE', 'SSO Pre-Filter', 'Group ACLs &&\nRRF top-35', 260, true],
        ['4. RERANK', 'Cross-Encoder', 'Precision top-6\ncontext chunks', 384, false],
        ['5. ASSEMBLE', 'Context Pack', 'Citations + SQL\nresults merged', 508, false],
        ['6. GENERATE', 'Cited Answer', 'Inline [doc|pg]\nor safe refusal', 632, true],
      ]
        .map(
          ([step, title, sub, x, hi], idx) => `
          <g transform="translate(${x}, 32)">
            <rect width="112" height="106" rx="8" class="${hi ? 'fill-blue-50/70 dark:fill-blue-950/40 stroke-blue-600/45 dark:stroke-blue-400/50' : 'fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700'}" stroke-width="1.25" />
            <text x="10" y="22" class="${hi ? 'fill-blue-700 dark:fill-blue-300' : 'fill-slate-500 dark:fill-slate-400'} font-mono" font-size="9" font-weight="600">${step}</text>
            <text x="10" y="45" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">${title}</text>
            <text x="10" y="68" class="fill-slate-600 dark:fill-slate-300" font-size="10">${String(sub).split('\n')[0]}</text>
            <text x="10" y="84" class="fill-slate-600 dark:fill-slate-300" font-size="10">${String(sub).split('\n')[1]}</text>
          </g>
          ${idx < 5 ? `<line x1="${Number(x) + 112}" y1="85" x2="${Number(x) + 122}" y2="85" stroke="currentColor" class="text-slate-400" stroke-width="1.4" marker-end="url(#fde-arrow)" />` : ''}
        `,
        )
        .join('')}
      <text x="380" y="168" text-anchor="middle" class="fill-slate-500 dark:fill-slate-400" font-size="10.5">Incremental delta sync & hard-delete webhooks keep versioned index continuously fresh</text>
    </svg>`,
  },

  'langgraph-mcp-agent': {
    caption: 'Fig 7.1 — Stateful LangGraph agent loop invoking OAuth-scoped MCP servers with persistent Postgres checkpoints and human-in-the-loop approval gates.',
    svg: `<svg viewBox="0 0 760 225" class="w-full h-auto" role="img" aria-label="LangGraph Agent and MCP Architecture">
      ${ARROW_MARKER}
      <g transform="translate(16, 72)">
        <rect width="128" height="74" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="28" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">Planner Node</text>
        <text x="14" y="47" class="fill-slate-500 dark:fill-slate-400" font-size="10">ReAct + step cap</text>
        <text x="14" y="62" class="fill-blue-700 dark:fill-blue-400 font-mono" font-size="9.5">Postgres state</text>
      </g>
      <line x1="144" y1="109" x2="184" y2="109" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />

      <g transform="translate(188, 62)">
        <rect width="146" height="94" rx="8" class="fill-blue-50/70 dark:fill-blue-950/40 stroke-blue-600/45 dark:stroke-blue-400/50" stroke-width="1.3" />
        <text x="14" y="26" class="fill-blue-700 dark:fill-blue-300 font-mono" font-size="9.5" font-weight="600">POLICY ROUTER</text>
        <text x="14" y="48" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">Risk & Scope Gate</text>
        <text x="14" y="68" class="fill-slate-600 dark:fill-slate-300" font-size="10">Tier 0/1 → Auto MCP</text>
        <text x="14" y="84" class="fill-slate-600 dark:fill-slate-300" font-size="10">Tier 2 → interrupt()</text>
      </g>

      <line x1="334" y1="88" x2="394" y2="56" stroke="currentColor" class="text-slate-400" stroke-width="1.4" marker-end="url(#fde-arrow)" />
      <line x1="334" y1="132" x2="394" y2="164" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.4" marker-end="url(#fde-arrow-accent)" />

      <g transform="translate(398, 20)">
        <rect width="154" height="72" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="26" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">Read-Only Tools</text>
        <text x="14" y="45" class="fill-slate-500 dark:fill-slate-400" font-size="10">SQL views, RAG, CRM</text>
        <text x="14" y="61" class="fill-slate-500 dark:fill-slate-400 font-mono" font-size="9.5">Auto-execute</text>
      </g>

      <g transform="translate(398, 128)">
        <rect width="154" height="76" rx="8" class="fill-amber-50/80 dark:fill-amber-950/30 stroke-amber-600/45 dark:stroke-amber-400/50" stroke-width="1.3" />
        <text x="14" y="25" class="fill-amber-800 dark:fill-amber-300 font-mono" font-size="9.5" font-weight="600">HITL APPROVAL</text>
        <text x="14" y="46" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">Human Reviewer</text>
        <text x="14" y="64" class="fill-slate-600 dark:fill-slate-300" font-size="10">Approve writes / refunds</text>
      </g>

      <line x1="552" y1="56" x2="594" y2="96" stroke="currentColor" class="text-slate-400" stroke-width="1.4" marker-end="url(#fde-arrow)" />
      <line x1="552" y1="164" x2="594" y2="124" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.4" marker-end="url(#fde-arrow-accent)" />

      <g transform="translate(598, 50)">
        <rect width="148" height="116" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="26" class="fill-blue-700 dark:fill-blue-400 font-mono" font-size="9.5" font-weight="600">MCP SERVERS</text>
        <text x="14" y="48" class="fill-slate-900 dark:fill-slate-100" font-size="11.5" font-weight="600">OAuth 2.1 Scoped</text>
        <text x="14" y="68" class="fill-slate-500 dark:fill-slate-400" font-size="10">• ServiceNow MCP</text>
        <text x="14" y="85" class="fill-slate-500 dark:fill-slate-400" font-size="10">• ERP / Postgres MCP</text>
        <text x="14" y="102" class="fill-slate-500 dark:fill-slate-400" font-size="10">• Full audit log</text>
      </g>
    </svg>`,
  },

  'evals-observability-cost': {
    caption: 'Fig 8.1 — Production AI quality and economics loop: Guardrails, model routing + prompt caching, OpenTelemetry tracing, and CI regression evals.',
    svg: `<svg viewBox="0 0 760 205" class="w-full h-auto" role="img" aria-label="Evals, Guardrails, Observability, and Cost Routing">
      ${ARROW_MARKER}
      <g transform="translate(16, 36)">
        <rect width="144" height="92" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="25" class="fill-slate-500 dark:fill-slate-400 font-mono" font-size="9.5">INPUT GUARD</text>
        <text x="14" y="47" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">PII & Injection</text>
        <text x="14" y="67" class="fill-slate-500 dark:fill-slate-400" font-size="10">Redact PII, block</text>
        <text x="14" y="81" class="fill-slate-500 dark:fill-slate-400" font-size="10">jailbreaks early</text>
      </g>
      <line x1="160" y1="82" x2="196" y2="82" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />

      <g transform="translate(200, 26)">
        <rect width="176" height="112" rx="8" class="fill-blue-50/70 dark:fill-blue-950/40 stroke-blue-600/45 dark:stroke-blue-400/50" stroke-width="1.3" />
        <text x="14" y="25" class="fill-blue-700 dark:fill-blue-300 font-mono" font-size="9.5" font-weight="600">COST & ROUTING LAYER</text>
        <text x="14" y="48" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">Cache + Model Cascade</text>
        <text x="14" y="69" class="fill-slate-600 dark:fill-slate-300" font-size="10">• Prefix prompt cache (-80%)</text>
        <text x="14" y="86" class="fill-slate-600 dark:fill-slate-300" font-size="10">• Small model for 75% traffic</text>
        <text x="14" y="103" class="fill-slate-600 dark:fill-slate-300" font-size="10">• Escalate hard cases</text>
      </g>
      <line x1="376" y1="82" x2="412" y2="82" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />

      <g transform="translate(416, 36)">
        <rect width="144" height="92" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="25" class="fill-slate-500 dark:fill-slate-400 font-mono" font-size="9.5">OUTPUT GUARD</text>
        <text x="14" y="47" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">Schema & Cite</text>
        <text x="14" y="67" class="fill-slate-500 dark:fill-slate-400" font-size="10">Strict JSON schema</text>
        <text x="14" y="81" class="fill-slate-500 dark:fill-slate-400" font-size="10">+ grounded claims</text>
      </g>
      <line x1="560" y1="82" x2="596" y2="82" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.5" marker-end="url(#fde-arrow-accent)" />

      <g transform="translate(600, 26)">
        <rect width="146" height="112" rx="8" class="fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700" stroke-width="1.2" />
        <text x="14" y="25" class="fill-blue-700 dark:fill-blue-400 font-mono" font-size="9.5" font-weight="600">OBSERVABILITY</text>
        <text x="14" y="48" class="fill-slate-900 dark:fill-slate-100" font-size="12" font-weight="600">Traces & CI Evals</text>
        <text x="14" y="69" class="fill-slate-600 dark:fill-slate-300" font-size="10">• Spans, TTFT, $/req</text>
        <text x="14" y="86" class="fill-slate-600 dark:fill-slate-300" font-size="10">• RAGAS / promptfoo</text>
        <text x="14" y="103" class="fill-slate-600 dark:fill-slate-300" font-size="10">• Stakeholder KPIs</text>
      </g>

      <path d="M 673 138 L 673 172 L 288 172 L 288 142" fill="none" stroke="currentColor" class="text-blue-600 dark:text-blue-400" stroke-width="1.3" stroke-dasharray="4 4" marker-end="url(#fde-arrow-accent)" />
      <text x="480" y="190" text-anchor="middle" class="fill-slate-500 dark:fill-slate-400" font-size="10.5">Production failure traces continuously promoted into Golden CI regression suite</text>
    </svg>`,
  },

  'production-readiness-stack': {
    caption: 'Fig 9.1 — Four-layer enterprise production readiness and compliance stack guaranteeing residency, resilience, and clean handover.',
    svg: `<svg viewBox="0 0 760 212" class="w-full h-auto" role="img" aria-label="Production Readiness and Compliance Stack">
      ${[
        ['LAYER 4 · HANDOVER & GOVERNANCE', 'Runbooks · Sub-minute prompt rollback · Reverse-shadowing KT · Tier 1/2/3 RACI support', 14, true],
        ['LAYER 3 · AI RELIABILITY & SLOs', 'Availability (99.9%) + Faithfulness (>=0.93) · Multi-model fallback · Circuit breakers · AI-off search mode', 62, false],
        ['LAYER 2 · PRIVACY & AI SAFETY', 'Zero-Data-Retention endpoints · Regional pinning (RBI/SEBI/EU) · Prompt injection isolation · Erasure APIs', 110, false],
        ['LAYER 1 · SECURITY & COMPLIANCE CORE', 'TLS 1.3 in transit · KMS CMEK at rest · WORM immutable audit logs · SOC 2 / HIPAA / GDPR / DPDP controls', 158, true],
      ]
        .map(
          ([title, desc, y, hi]) => `
          <g transform="translate(20, ${y})">
            <rect width="720" height="40" rx="6" class="${hi ? 'fill-blue-50/70 dark:fill-blue-950/40 stroke-blue-600/40 dark:stroke-blue-400/50' : 'fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700'}" stroke-width="1.2" />
            <text x="16" y="17" class="${hi ? 'fill-blue-700 dark:fill-blue-300' : 'fill-slate-500 dark:fill-slate-400'} font-mono" font-size="9.5" font-weight="600">${title}</text>
            <text x="16" y="33" class="fill-slate-800 dark:fill-slate-200" font-size="11">${desc}</text>
          </g>
        `,
        )
        .join('')}
    </svg>`,
  },

  'poc-to-production-rollout': {
    caption: 'Fig 10.1 — Bridging the PoC-to-Production chasm through controlled champion pilots, verified ROI readouts, and phased enterprise adoption.',
    svg: `<svg viewBox="0 0 760 190" class="w-full h-auto" role="img" aria-label="PoC to Production Rollout Stages">
      ${ARROW_MARKER}
      ${[
        ['WEEKS 1–2', 'Discovery & PoC', 'Baseline KPIs\nThin real-data slice', 16, false],
        ['WEEKS 3–4', 'Security & Evals', 'VPC, SSO ACLs\nGolden eval gate', 202, false],
        ['WEEKS 5–6', 'Champion Pilot', '15–30 real users\n48h feedback loop', 388, true],
        ['WEEK 7+', 'Scaled Rollout', 'ROI readout vs base\nHandover & Phase 2', 574, true],
      ]
        .map(
          ([time, title, sub, x, hi], idx) => `
          <g transform="translate(${x}, 32)">
            <rect width="166" height="104" rx="8" class="${hi ? 'fill-blue-50/70 dark:fill-blue-950/40 stroke-blue-600/45 dark:stroke-blue-400/50' : 'fill-slate-50 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700'}" stroke-width="1.25" />
            <text x="14" y="24" class="${hi ? 'fill-blue-700 dark:fill-blue-300' : 'fill-slate-500 dark:fill-slate-400'} font-mono" font-size="9.5" font-weight="600">${time}</text>
            <text x="14" y="48" class="fill-slate-900 dark:fill-slate-100" font-size="13" font-weight="600">${title}</text>
            <text x="14" y="72" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">${String(sub).split('\n')[0]}</text>
            <text x="14" y="89" class="fill-slate-600 dark:fill-slate-300" font-size="10.5">${String(sub).split('\n')[1]}</text>
          </g>
          ${idx < 3 ? `<line x1="${Number(x) + 166}" y1="84" x2="${Number(x) + 183}" y2="84" stroke="currentColor" class="text-slate-400" stroke-width="1.5" marker-end="url(#fde-arrow)" />` : ''}
        `,
        )
        .join('')}
      <text x="380" y="166" text-anchor="middle" class="fill-slate-500 dark:fill-slate-400" font-size="10.5">Gate 1: Scope Sign-Off  ·  Gate 2: InfoSec & Eval Pass  ·  Gate 3: Pilot ROI Proof</text>
    </svg>`,
  },
};
