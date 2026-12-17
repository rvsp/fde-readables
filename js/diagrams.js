(function (global) {
  'use strict';

  function markers(id) {
    return (
      '<defs>' +
      '<marker id="fde-arrow-' + id + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M 0 1.5 L 8.5 5 L 0 8.5 z" class="svg-arrow-fill" />' +
      '</marker>' +
      '<marker id="fde-arrow-accent-' + id + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M 0 1.5 L 8.5 5 L 0 8.5 z" class="svg-arrow-accent-fill" />' +
      '</marker>' +
      '</defs>'
    );
  }

  var DIAGRAMS = {
    'fde-lifecycle': {
      caption: 'Fig 1.1 — The six-stage Forward Deployed Engineer engagement lifecycle from initial discovery to production expansion.',
      svg:
        '<svg viewBox="0 0 760 175" class="diagram-svg" role="img" aria-label="FDE Lifecycle: Discover, Scope, Prototype, Deploy, Hand over, Expand">' +
        markers('fde-lifecycle') +
        [
          ['01', 'Discover', 'Workflow &amp; data', 12],
          ['02', 'Scope', 'KPIs &amp; boundaries', 136],
          ['03', 'Prototype', 'Thin real-data slice', 260],
          ['04', 'Deploy', 'VPC, SSO, evals', 384],
          ['05', 'Hand Over', 'Runbooks &amp; KT', 508],
          ['06', 'Expand', 'Measure &amp; Phase 2', 632]
        ].map(function (item, idx) {
          var num = item[0], title = item[1], sub = item[2], x = item[3];
          var arrow = idx < 5
            ? '<line x1="' + (x + 110) + '" y1="72" x2="' + (x + 133) + '" y2="72" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-fde-lifecycle)" />'
            : '';
          return (
            '<g transform="translate(' + x + ', 28)">' +
            '<rect width="110" height="88" rx="8" class="svg-box" stroke-width="1.2" />' +
            '<text x="12" y="24" class="svg-accent-text svg-mono" font-size="11" font-weight="600">' + num + '</text>' +
            '<text x="12" y="47" class="svg-title" font-size="13" font-weight="600">' + title + '</text>' +
            '<text x="12" y="68" class="svg-label" font-size="10">' + sub + '</text>' +
            '</g>' + arrow
          );
        }).join('') +
        '<path d="M 687 116 L 687 148 L 67 148 L 67 120" fill="none" class="svg-line-accent" stroke-width="1.3" stroke-dasharray="4 4" marker-end="url(#fde-arrow-accent-fde-lifecycle)" />' +
        '<text x="380" y="164" text-anchor="middle" class="svg-label" font-size="10.5">Field patterns feed back into core product &amp; next workflow discovery</text>' +
        '</svg>'
    },

    'python-integration-flow': {
      caption: 'Fig 2.1 — Resilient Python integration architecture with HMAC verification, async queuing, backoff retries, and idempotent upserts.',
      svg:
        '<svg viewBox="0 0 760 205" class="diagram-svg" role="img" aria-label="Resilient Python Integration Flow">' +
        markers('python-integration-flow') +
        '<g transform="translate(14, 52)">' +
        '<rect width="126" height="82" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="30" class="svg-title" font-size="12.5" font-weight="600">External SaaS</text>' +
        '<text x="14" y="49" class="svg-label" font-size="10.5">Webhooks &amp; APIs</text>' +
        '<text x="14" y="66" class="svg-label svg-mono" font-size="9.5">429 / Pagination</text>' +
        '</g>' +
        '<line x1="140" y1="93" x2="178" y2="93" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-python-integration-flow)" />' +
        '<g transform="translate(182, 34)">' +
        '<rect width="154" height="118" rx="8" class="svg-box-accent" stroke-width="1.3" />' +
        '<text x="14" y="28" class="svg-accent-text svg-mono" font-size="10" font-weight="600">FASTAPI EDGE</text>' +
        '<text x="14" y="50" class="svg-title" font-size="12.5" font-weight="600">Verify &amp; Validate</text>' +
        '<text x="14" y="70" class="svg-sub" font-size="10.5">&bull; HMAC-SHA256 check</text>' +
        '<text x="14" y="87" class="svg-sub" font-size="10.5">&bull; Pydantic v2 schema</text>' +
        '<text x="14" y="104" class="svg-sub" font-size="10.5">&bull; Return 202 Accepted</text>' +
        '</g>' +
        '<line x1="336" y1="93" x2="374" y2="93" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-python-integration-flow)" />' +
        '<g transform="translate(378, 34)">' +
        '<rect width="164" height="118" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="28" class="svg-label svg-mono" font-size="10" font-weight="600">ASYNC WORKER</text>' +
        '<text x="14" y="50" class="svg-title" font-size="12.5" font-weight="600">Queue &amp; Retry Loop</text>' +
        '<text x="14" y="70" class="svg-sub" font-size="10.5">&bull; httpx + explicit timeout</text>' +
        '<text x="14" y="87" class="svg-sub" font-size="10.5">&bull; Exp. backoff + jitter</text>' +
        '<text x="14" y="104" class="svg-sub" font-size="10.5">&bull; Dead-letter queue</text>' +
        '</g>' +
        '<line x1="542" y1="93" x2="580" y2="93" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-python-integration-flow)" />' +
        '<g transform="translate(584, 52)">' +
        '<rect width="162" height="82" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="30" class="svg-title" font-size="12.5" font-weight="600">Target Datastore</text>' +
        '<text x="14" y="49" class="svg-label" font-size="10.5">Idempotent Upsert</text>' +
        '<text x="14" y="66" class="svg-accent-text svg-mono" font-size="9.5">ON CONFLICT UPDATE</text>' +
        '</g>' +
        '<text x="380" y="185" text-anchor="middle" class="svg-label" font-size="10.5">Structured JSON logs + correlation_id emitted at every boundary</text>' +
        '</svg>'
    },

    'enterprise-data-pipeline': {
      caption: 'Fig 3.1 — Modern ELT + CDC architecture separating raw landing, dbt transformations, semantic definitions, and quality gates.',
      svg:
        '<svg viewBox="0 0 760 220" class="diagram-svg" role="img" aria-label="Enterprise Data Pipeline Architecture">' +
        markers('enterprise-data-pipeline') +
        '<g transform="translate(14, 24)">' +
        '<rect width="136" height="50" rx="6" class="svg-box" stroke-width="1.2" />' +
        '<text x="12" y="23" class="svg-title" font-size="11.5" font-weight="600">CRM / ERP / ITSM</text>' +
        '<text x="12" y="40" class="svg-label" font-size="9.5">Salesforce, SAP, ServiceNow</text>' +
        '</g>' +
        '<g transform="translate(14, 88)">' +
        '<rect width="136" height="50" rx="6" class="svg-box" stroke-width="1.2" />' +
        '<text x="12" y="23" class="svg-title" font-size="11.5" font-weight="600">OLTP Databases</text>' +
        '<text x="12" y="40" class="svg-label" font-size="9.5">WAL / CDC &rarr; Kafka</text>' +
        '</g>' +
        '<g transform="translate(14, 152)">' +
        '<rect width="136" height="50" rx="6" class="svg-box" stroke-width="1.2" />' +
        '<text x="12" y="23" class="svg-title" font-size="11.5" font-weight="600">Files &amp; Docs</text>' +
        '<text x="12" y="40" class="svg-label" font-size="9.5">SharePoint, S3, Drive</text>' +
        '</g>' +
        '<line x1="150" y1="49" x2="196" y2="82" class="svg-line" stroke-width="1.3" marker-end="url(#fde-arrow-enterprise-data-pipeline)" />' +
        '<line x1="150" y1="113" x2="196" y2="113" class="svg-line" stroke-width="1.3" marker-end="url(#fde-arrow-enterprise-data-pipeline)" />' +
        '<line x1="150" y1="177" x2="196" y2="144" class="svg-line" stroke-width="1.3" marker-end="url(#fde-arrow-enterprise-data-pipeline)" />' +
        '<g transform="translate(200, 44)">' +
        '<rect width="144" height="136" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="28" class="svg-label svg-mono" font-size="9.5" font-weight="600">ORCHESTRATION</text>' +
        '<text x="14" y="52" class="svg-title" font-size="12.5" font-weight="600">Airflow + Kafka</text>' +
        '<text x="14" y="75" class="svg-sub" font-size="10.5">&bull; Incremental batch</text>' +
        '<text x="14" y="94" class="svg-sub" font-size="10.5">&bull; CDC event stream</text>' +
        '<text x="14" y="113" class="svg-sub" font-size="10.5">&bull; Retries &amp; SLAs</text>' +
        '</g>' +
        '<line x1="344" y1="112" x2="380" y2="112" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-enterprise-data-pipeline)" />' +
        '<g transform="translate(384, 30)">' +
        '<rect width="186" height="164" rx="8" class="svg-box-accent" stroke-width="1.3" />' +
        '<text x="14" y="26" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">WAREHOUSE / LAKEHOUSE</text>' +
        '<rect x="14" y="38" width="158" height="32" rx="5" class="svg-box-inner" stroke-width="1" />' +
        '<text x="24" y="58" class="svg-title" font-size="11">Raw Immutable Bronze</text>' +
        '<rect x="14" y="80" width="158" height="32" rx="5" class="svg-box-inner" stroke-width="1" />' +
        '<text x="24" y="100" class="svg-title" font-size="11">dbt Staging &amp; Tests</text>' +
        '<rect x="14" y="122" width="158" height="32" rx="5" class="svg-box-inner" stroke-width="1" />' +
        '<text x="24" y="142" class="svg-accent-text" font-size="11" font-weight="600">Semantic Gold Marts</text>' +
        '</g>' +
        '<line x1="570" y1="112" x2="606" y2="112" class="svg-line-accent" stroke-width="1.5" marker-end="url(#fde-arrow-accent-enterprise-data-pipeline)" />' +
        '<g transform="translate(610, 44)">' +
        '<rect width="136" height="136" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="28" class="svg-label svg-mono" font-size="9.5" font-weight="600">CONSUMERS</text>' +
        '<text x="14" y="54" class="svg-title" font-size="11.5" font-weight="600">BI &amp; Executive KPIs</text>' +
        '<text x="14" y="80" class="svg-title" font-size="11.5" font-weight="600">Text-to-SQL Tools</text>' +
        '<text x="14" y="106" class="svg-title" font-size="11.5" font-weight="600">RAG &amp; Agent APIs</text>' +
        '</g>' +
        '</svg>'
    },

    'auth-oidc-scim': {
      caption: 'Fig 4.1 — Enterprise identity flow combining OAuth 2.0 + OIDC PKCE login, backend JWKS verification, SCIM lifecycle sync, and RBAC/ABAC enforcement.',
      svg:
        '<svg viewBox="0 0 760 220" class="diagram-svg" role="img" aria-label="Enterprise OIDC, SCIM, and RBAC Flow">' +
        markers('auth-oidc-scim') +
        '<g transform="translate(18, 22)">' +
        '<rect width="144" height="58" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="26" class="svg-title" font-size="12" font-weight="600">Enterprise User</text>' +
        '<text x="14" y="44" class="svg-label" font-size="10">Browser / SPA + PKCE</text>' +
        '</g>' +
        '<g transform="translate(302, 22)">' +
        '<rect width="160" height="58" rx="8" class="svg-box-accent" stroke-width="1.3" />' +
        '<text x="14" y="26" class="svg-accent-text" font-size="12" font-weight="600">Identity Provider</text>' +
        '<text x="14" y="44" class="svg-sub" font-size="10">Okta / Entra ID / Keycloak</text>' +
        '</g>' +
        '<g transform="translate(592, 22)">' +
        '<rect width="150" height="58" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="26" class="svg-title" font-size="12" font-weight="600">HRIS Directory</text>' +
        '<text x="14" y="44" class="svg-label" font-size="10">Join / Move / Offboard</text>' +
        '</g>' +
        '<line x1="162" y1="45" x2="298" y2="45" class="svg-line-accent" stroke-width="1.4" marker-end="url(#fde-arrow-accent-auth-oidc-scim)" />' +
        '<text x="230" y="38" text-anchor="middle" class="svg-label" font-size="9.5">1. OIDC Auth + PKCE</text>' +
        '<line x1="298" y1="62" x2="166" y2="62" class="svg-line" stroke-width="1.3" marker-end="url(#fde-arrow-auth-oidc-scim)" />' +
        '<text x="230" y="75" text-anchor="middle" class="svg-label" font-size="9.5">2. Signed JWT + Groups</text>' +
        '<line x1="592" y1="51" x2="466" y2="51" class="svg-line" stroke-width="1.3" marker-end="url(#fde-arrow-auth-oidc-scim)" />' +
        '<text x="529" y="43" text-anchor="middle" class="svg-label" font-size="9.5">Group Sync</text>' +
        '<g transform="translate(100, 122)">' +
        '<rect width="560" height="78" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="20" y="26" class="svg-accent-text svg-mono" font-size="10" font-weight="600">FDE APPLICATION BACKEND (ZERO-TRUST API GATEWAY)</text>' +
        '<text x="20" y="48" class="svg-title" font-size="11.5" font-weight="600">JWKS Verify  &rarr;  Map IdP Groups (RBAC / ABAC)  &rarr;  Scoped DB &amp; RAG Query</text>' +
        '<text x="20" y="66" class="svg-label" font-size="10">SCIM /Users &amp; /Groups webhooks automatically revoke offboarded sessions</text>' +
        '</g>' +
        '<line x1="90" y1="80" x2="150" y2="120" class="svg-line-accent" stroke-width="1.4" marker-end="url(#fde-arrow-accent-auth-oidc-scim)" />' +
        '<line x1="382" y1="80" x2="382" y2="118" class="svg-line" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#fde-arrow-auth-oidc-scim)" />' +
        '<text x="394" y="104" class="svg-label" font-size="9.5">SCIM Provisioning + JWKS</text>' +
        '</svg>'
    },

    'aws-vpc-privatelink': {
      caption: 'Fig 5.1 — Multi-AZ customer AWS VPC deployment isolating compute and pgvector inside private subnets with PrivateLink to Bedrock & Secrets Manager.',
      svg:
        '<svg viewBox="0 0 760 230" class="diagram-svg" role="img" aria-label="AWS Private VPC and PrivateLink Deployment">' +
        markers('aws-vpc-privatelink') +
        '<rect x="14" y="14" width="510" height="202" rx="10" class="svg-box-dashed" stroke-width="1.3" stroke-dasharray="5 4" />' +
        '<text x="28" y="34" class="svg-sub svg-mono" font-size="10.5" font-weight="600">CUSTOMER AWS VPC (10.20.0.0/16 &middot; MULTI-AZ)</text>' +
        '<g transform="translate(28, 48)">' +
        '<rect width="128" height="150" rx="8" class="svg-box-inner" stroke-width="1.2" />' +
        '<text x="12" y="22" class="svg-label svg-mono" font-size="9.5">PUBLIC SUBNET</text>' +
        '<rect x="12" y="36" width="104" height="44" rx="6" class="svg-box" stroke-width="1" />' +
        '<text x="20" y="56" class="svg-title" font-size="11" font-weight="600">Internal ALB</text>' +
        '<text x="20" y="71" class="svg-label" font-size="9.5">TLS 1.3 + WAF</text>' +
        '<rect x="12" y="92" width="104" height="44" rx="6" class="svg-box" stroke-width="1" />' +
        '<text x="20" y="112" class="svg-title" font-size="11" font-weight="600">NAT Gateway</text>' +
        '<text x="20" y="127" class="svg-label" font-size="9.5">Egress allowlist</text>' +
        '</g>' +
        '<g transform="translate(184, 48)">' +
        '<rect width="322" height="150" rx="8" class="svg-box-accent" stroke-width="1.3" />' +
        '<text x="14" y="22" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">PRIVATE SUBNETS (NO PUBLIC IPs)</text>' +
        '<rect x="14" y="36" width="136" height="98" rx="6" class="svg-box-inner" stroke-width="1" />' +
        '<text x="24" y="58" class="svg-title" font-size="11.5" font-weight="600">ECS Fargate</text>' +
        '<text x="24" y="76" class="svg-label" font-size="10">FastAPI + MCP</text>' +
        '<text x="24" y="94" class="svg-label" font-size="10">Least-priv IAM</text>' +
        '<text x="24" y="112" class="svg-label" font-size="10">Non-root Docker</text>' +
        '<rect x="168" y="36" width="140" height="98" rx="6" class="svg-box-inner" stroke-width="1" />' +
        '<text x="178" y="58" class="svg-title" font-size="11.5" font-weight="600">Aurora Postgres</text>' +
        '<text x="178" y="76" class="svg-label" font-size="10">pgvector + ACLs</text>' +
        '<text x="178" y="94" class="svg-label" font-size="10">KMS CMEK at rest</text>' +
        '<text x="178" y="112" class="svg-label" font-size="10">SG port 5432 only</text>' +
        '</g>' +
        '<line x1="144" y1="106" x2="194" y2="106" class="svg-line-accent" stroke-width="1.5" marker-end="url(#fde-arrow-accent-aws-vpc-privatelink)" />' +
        '<line x1="334" y1="130" x2="348" y2="130" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-aws-vpc-privatelink)" />' +
        '<g transform="translate(566, 36)">' +
        '<rect width="178" height="162" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="24" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">AWS PRIVATELINK</text>' +
        '<text x="14" y="52" class="svg-title" font-size="11.5" font-weight="600">Amazon Bedrock</text>' +
        '<text x="14" y="68" class="svg-label" font-size="9.5">Regional ZDR inference</text>' +
        '<text x="14" y="98" class="svg-title" font-size="11.5" font-weight="600">Secrets Manager</text>' +
        '<text x="14" y="114" class="svg-label" font-size="9.5">Auto-rotated credentials</text>' +
        '<text x="14" y="142" class="svg-title" font-size="11.5" font-weight="600">S3 &amp; CloudWatch</text>' +
        '</g>' +
        '<line x1="506" y1="118" x2="562" y2="118" class="svg-line-accent" stroke-width="1.6" marker-end="url(#fde-arrow-accent-aws-vpc-privatelink)" />' +
        '</svg>'
    },

    'rag-enterprise-pipeline': {
      caption: 'Fig 6.1 — End-to-end permission-aware Enterprise RAG pipeline with hybrid BM25 + vector retrieval, cross-encoder reranking, and inline citations.',
      svg:
        '<svg viewBox="0 0 760 190" class="diagram-svg" role="img" aria-label="Enterprise RAG Pipeline">' +
        markers('rag-enterprise-pipeline') +
        [
          ['1. INGEST', 'Layout Parse', 'PDF tables, OCR', '+ ACL metadata', 12, false],
          ['2. INDEX', 'Hybrid Store', 'pgvector HNSW', '+ BM25 tsvector', 136, false],
          ['3. RETRIEVE', 'SSO Pre-Filter', 'Group ACLs &amp;&amp;', 'RRF top-35', 260, true],
          ['4. RERANK', 'Cross-Encoder', 'Precision top-6', 'context chunks', 384, false],
          ['5. ASSEMBLE', 'Context Pack', 'Citations + SQL', 'results merged', 508, false],
          ['6. GENERATE', 'Cited Answer', 'Inline [doc|pg]', 'or safe refusal', 632, true]
        ].map(function (item, idx) {
          var step = item[0], title = item[1], l1 = item[2], l2 = item[3], x = item[4], hi = item[5];
          var arrow = idx < 5
            ? '<line x1="' + (x + 112) + '" y1="85" x2="' + (x + 122) + '" y2="85" class="svg-line" stroke-width="1.4" marker-end="url(#fde-arrow-rag-enterprise-pipeline)" />'
            : '';
          return (
            '<g transform="translate(' + x + ', 32)">' +
            '<rect width="112" height="106" rx="8" class="' + (hi ? 'svg-box-accent' : 'svg-box') + '" stroke-width="1.25" />' +
            '<text x="10" y="22" class="' + (hi ? 'svg-accent-text' : 'svg-label') + ' svg-mono" font-size="9" font-weight="600">' + step + '</text>' +
            '<text x="10" y="45" class="svg-title" font-size="11.5" font-weight="600">' + title + '</text>' +
            '<text x="10" y="68" class="svg-sub" font-size="10">' + l1 + '</text>' +
            '<text x="10" y="84" class="svg-sub" font-size="10">' + l2 + '</text>' +
            '</g>' + arrow
          );
        }).join('') +
        '<text x="380" y="168" text-anchor="middle" class="svg-label" font-size="10.5">Incremental delta sync &amp; hard-delete webhooks keep versioned index continuously fresh</text>' +
        '</svg>'
    },

    'langgraph-mcp-agent': {
      caption: 'Fig 7.1 — Stateful LangGraph agent loop invoking OAuth-scoped MCP servers with persistent Postgres checkpoints and human-in-the-loop approval gates.',
      svg:
        '<svg viewBox="0 0 760 225" class="diagram-svg" role="img" aria-label="LangGraph Agent and MCP Architecture">' +
        markers('langgraph-mcp-agent') +
        '<g transform="translate(16, 72)">' +
        '<rect width="128" height="74" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="28" class="svg-title" font-size="12" font-weight="600">Planner Node</text>' +
        '<text x="14" y="47" class="svg-label" font-size="10">ReAct + step cap</text>' +
        '<text x="14" y="62" class="svg-accent-text svg-mono" font-size="9.5">Postgres state</text>' +
        '</g>' +
        '<line x1="144" y1="109" x2="184" y2="109" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-langgraph-mcp-agent)" />' +
        '<g transform="translate(188, 62)">' +
        '<rect width="146" height="94" rx="8" class="svg-box-accent" stroke-width="1.3" />' +
        '<text x="14" y="26" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">POLICY ROUTER</text>' +
        '<text x="14" y="48" class="svg-title" font-size="12" font-weight="600">Risk &amp; Scope Gate</text>' +
        '<text x="14" y="68" class="svg-sub" font-size="10">Tier 0/1 &rarr; Auto MCP</text>' +
        '<text x="14" y="84" class="svg-sub" font-size="10">Tier 2 &rarr; interrupt()</text>' +
        '</g>' +
        '<line x1="334" y1="88" x2="394" y2="56" class="svg-line" stroke-width="1.4" marker-end="url(#fde-arrow-langgraph-mcp-agent)" />' +
        '<line x1="334" y1="132" x2="394" y2="164" class="svg-line-accent" stroke-width="1.4" marker-end="url(#fde-arrow-accent-langgraph-mcp-agent)" />' +
        '<g transform="translate(398, 20)">' +
        '<rect width="154" height="72" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="26" class="svg-title" font-size="12" font-weight="600">Read-Only Tools</text>' +
        '<text x="14" y="45" class="svg-label" font-size="10">SQL views, RAG, CRM</text>' +
        '<text x="14" y="61" class="svg-label svg-mono" font-size="9.5">Auto-execute</text>' +
        '</g>' +
        '<g transform="translate(398, 128)">' +
        '<rect width="154" height="76" rx="8" class="svg-box-warn" stroke-width="1.3" />' +
        '<text x="14" y="25" class="svg-warn-text svg-mono" font-size="9.5" font-weight="600">HITL APPROVAL</text>' +
        '<text x="14" y="46" class="svg-title" font-size="12" font-weight="600">Human Reviewer</text>' +
        '<text x="14" y="64" class="svg-sub" font-size="10">Approve writes / refunds</text>' +
        '</g>' +
        '<line x1="552" y1="56" x2="594" y2="96" class="svg-line" stroke-width="1.4" marker-end="url(#fde-arrow-langgraph-mcp-agent)" />' +
        '<line x1="552" y1="164" x2="594" y2="124" class="svg-line-accent" stroke-width="1.4" marker-end="url(#fde-arrow-accent-langgraph-mcp-agent)" />' +
        '<g transform="translate(598, 50)">' +
        '<rect width="148" height="116" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="26" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">MCP SERVERS</text>' +
        '<text x="14" y="48" class="svg-title" font-size="11.5" font-weight="600">OAuth 2.1 Scoped</text>' +
        '<text x="14" y="68" class="svg-label" font-size="10">&bull; ServiceNow MCP</text>' +
        '<text x="14" y="85" class="svg-label" font-size="10">&bull; ERP / Postgres MCP</text>' +
        '<text x="14" y="102" class="svg-label" font-size="10">&bull; Full audit log</text>' +
        '</g>' +
        '</svg>'
    },

    'evals-observability-cost': {
      caption: 'Fig 8.1 — Production AI quality and economics loop: Guardrails, model routing + prompt caching, OpenTelemetry tracing, and CI regression evals.',
      svg:
        '<svg viewBox="0 0 760 205" class="diagram-svg" role="img" aria-label="Evals, Guardrails, Observability, and Cost Routing">' +
        markers('evals-observability-cost') +
        '<g transform="translate(16, 36)">' +
        '<rect width="144" height="92" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="25" class="svg-label svg-mono" font-size="9.5">INPUT GUARD</text>' +
        '<text x="14" y="47" class="svg-title" font-size="12" font-weight="600">PII &amp; Injection</text>' +
        '<text x="14" y="67" class="svg-label" font-size="10">Redact PII, block</text>' +
        '<text x="14" y="81" class="svg-label" font-size="10">jailbreaks early</text>' +
        '</g>' +
        '<line x1="160" y1="82" x2="196" y2="82" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-evals-observability-cost)" />' +
        '<g transform="translate(200, 26)">' +
        '<rect width="176" height="112" rx="8" class="svg-box-accent" stroke-width="1.3" />' +
        '<text x="14" y="25" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">COST &amp; ROUTING LAYER</text>' +
        '<text x="14" y="48" class="svg-title" font-size="12" font-weight="600">Cache + Model Cascade</text>' +
        '<text x="14" y="69" class="svg-sub" font-size="10">&bull; Prefix prompt cache (-80%)</text>' +
        '<text x="14" y="86" class="svg-sub" font-size="10">&bull; Small model for 75% traffic</text>' +
        '<text x="14" y="103" class="svg-sub" font-size="10">&bull; Escalate hard cases</text>' +
        '</g>' +
        '<line x1="376" y1="82" x2="412" y2="82" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-evals-observability-cost)" />' +
        '<g transform="translate(416, 36)">' +
        '<rect width="144" height="92" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="25" class="svg-label svg-mono" font-size="9.5">OUTPUT GUARD</text>' +
        '<text x="14" y="47" class="svg-title" font-size="12" font-weight="600">Schema &amp; Cite</text>' +
        '<text x="14" y="67" class="svg-label" font-size="10">Strict JSON schema</text>' +
        '<text x="14" y="81" class="svg-label" font-size="10">+ grounded claims</text>' +
        '</g>' +
        '<line x1="560" y1="82" x2="596" y2="82" class="svg-line-accent" stroke-width="1.5" marker-end="url(#fde-arrow-accent-evals-observability-cost)" />' +
        '<g transform="translate(600, 26)">' +
        '<rect width="146" height="112" rx="8" class="svg-box" stroke-width="1.2" />' +
        '<text x="14" y="25" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">OBSERVABILITY</text>' +
        '<text x="14" y="48" class="svg-title" font-size="12" font-weight="600">Traces &amp; CI Evals</text>' +
        '<text x="14" y="69" class="svg-sub" font-size="10">&bull; Spans, TTFT, $/req</text>' +
        '<text x="14" y="86" class="svg-sub" font-size="10">&bull; RAGAS / promptfoo</text>' +
        '<text x="14" y="103" class="svg-sub" font-size="10">&bull; Stakeholder KPIs</text>' +
        '</g>' +
        '<path d="M 673 138 L 673 172 L 288 172 L 288 142" fill="none" class="svg-line-accent" stroke-width="1.3" stroke-dasharray="4 4" marker-end="url(#fde-arrow-accent-evals-observability-cost)" />' +
        '<text x="480" y="190" text-anchor="middle" class="svg-label" font-size="10.5">Production failure traces continuously promoted into Golden CI regression suite</text>' +
        '</svg>'
    },

    'production-readiness-stack': {
      caption: 'Fig 9.1 — Four-layer enterprise production readiness and compliance stack guaranteeing residency, resilience, and clean handover.',
      svg:
        '<svg viewBox="0 0 760 212" class="diagram-svg" role="img" aria-label="Production Readiness and Compliance Stack">' +
        [
          ['LAYER 4 &middot; HANDOVER &amp; GOVERNANCE', 'Runbooks &middot; Sub-minute prompt rollback &middot; Reverse-shadowing KT &middot; Tier 1/2/3 RACI support', 14, true],
          ['LAYER 3 &middot; AI RELIABILITY &amp; SLOs', 'Availability (99.9%) + Faithfulness (&gt;=0.93) &middot; Multi-model fallback &middot; Circuit breakers &middot; AI-off search mode', 62, false],
          ['LAYER 2 &middot; PRIVACY &amp; AI SAFETY', 'Zero-Data-Retention endpoints &middot; Regional pinning (RBI/SEBI/EU) &middot; Prompt injection isolation &middot; Erasure APIs', 110, false],
          ['LAYER 1 &middot; SECURITY &amp; COMPLIANCE CORE', 'TLS 1.3 in transit &middot; KMS CMEK at rest &middot; WORM immutable audit logs &middot; SOC 2 / HIPAA / GDPR / DPDP controls', 158, true]
        ].map(function (row) {
          var title = row[0], desc = row[1], y = row[2], hi = row[3];
          return (
            '<g transform="translate(20, ' + y + ')">' +
            '<rect width="720" height="40" rx="6" class="' + (hi ? 'svg-box-accent' : 'svg-box') + '" stroke-width="1.2" />' +
            '<text x="16" y="17" class="' + (hi ? 'svg-accent-text' : 'svg-label') + ' svg-mono" font-size="9.5" font-weight="600">' + title + '</text>' +
            '<text x="16" y="33" class="svg-title" font-size="11">' + desc + '</text>' +
            '</g>'
          );
        }).join('') +
        '</svg>'
    },

    'poc-to-production-rollout': {
      caption: 'Fig 10.1 — Bridging the PoC-to-Production chasm through controlled champion pilots, verified ROI readouts, and phased enterprise adoption.',
      svg:
        '<svg viewBox="0 0 760 190" class="diagram-svg" role="img" aria-label="PoC to Production Rollout Stages">' +
        markers('poc-to-production-rollout') +
        [
          ['WEEKS 1&ndash;2', 'Discovery &amp; PoC', 'Baseline KPIs', 'Thin real-data slice', 16, false],
          ['WEEKS 3&ndash;4', 'Security &amp; Evals', 'VPC, SSO ACLs', 'Golden eval gate', 202, false],
          ['WEEKS 5&ndash;6', 'Champion Pilot', '15&ndash;30 real users', '48h feedback loop', 388, true],
          ['WEEK 7+', 'Scaled Rollout', 'ROI readout vs base', 'Handover &amp; Phase 2', 574, true]
        ].map(function (item, idx) {
          var time = item[0], title = item[1], l1 = item[2], l2 = item[3], x = item[4], hi = item[5];
          var arrow = idx < 3
            ? '<line x1="' + (x + 166) + '" y1="84" x2="' + (x + 183) + '" y2="84" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-poc-to-production-rollout)" />'
            : '';
          return (
            '<g transform="translate(' + x + ', 32)">' +
            '<rect width="166" height="104" rx="8" class="' + (hi ? 'svg-box-accent' : 'svg-box') + '" stroke-width="1.25" />' +
            '<text x="14" y="24" class="' + (hi ? 'svg-accent-text' : 'svg-label') + ' svg-mono" font-size="9.5" font-weight="600">' + time + '</text>' +
            '<text x="14" y="48" class="svg-title" font-size="13" font-weight="600">' + title + '</text>' +
            '<text x="14" y="72" class="svg-sub" font-size="10.5">' + l1 + '</text>' +
            '<text x="14" y="89" class="svg-sub" font-size="10.5">' + l2 + '</text>' +
            '</g>' + arrow
          );
        }).join('') +
        '</svg>'
    },

    'capstone-architecture': {
      caption: 'Fig CAP.1 — Meridian Global Logistics end-to-end Capstone topology uniting SSO ACLs, dbt/ERP marts, pgvector RAG, MCP + HITL agent gates, and PrivateLink VPC controls.',
      svg:
        '<svg viewBox="0 0 760 225" class="diagram-svg" role="img" aria-label="Capstone End-to-End Enterprise Deployment Architecture">' +
        markers('capstone-architecture') +
        '<rect x="14" y="14" width="732" height="197" rx="10" class="svg-box-dashed" stroke-width="1.2" stroke-dasharray="5 4" />' +
        '<text x="28" y="34" class="svg-sub svg-mono" font-size="10" font-weight="600">MERIDIAN GLOBAL LOGISTICS &middot; CUSTOMER PRIVATE VPC (REGIONAL ZDR BOUNDARY)</text>' +
        '<g transform="translate(28, 52)">' +
        '<rect width="144" height="138" rx="8" class="svg-box-inner" stroke-width="1.2" />' +
        '<text x="12" y="24" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">INGRESS &amp; SSO</text>' +
        '<text x="12" y="46" class="svg-title" font-size="11.5" font-weight="600">Entra ID OIDC</text>' +
        '<text x="12" y="64" class="svg-sub" font-size="10">&bull; PKCE + JWKS</text>' +
        '<text x="12" y="82" class="svg-sub" font-size="10">&bull; apac/emea/amer</text>' +
        '<text x="12" y="100" class="svg-sub" font-size="10">&bull; SCIM revocation</text>' +
        '<text x="12" y="118" class="svg-sub" font-size="10">&bull; PII redaction</text>' +
        '</g>' +
        '<line x1="172" y1="121" x2="206" y2="121" class="svg-line-accent" stroke-width="1.5" marker-end="url(#fde-arrow-accent-capstone-architecture)" />' +
        '<g transform="translate(210, 52)">' +
        '<rect width="164" height="138" rx="8" class="svg-box-accent" stroke-width="1.3" />' +
        '<text x="12" y="24" class="svg-accent-text svg-mono" font-size="9.5" font-weight="600">AGENT + MCP CORE</text>' +
        '<text x="12" y="46" class="svg-title" font-size="11.5" font-weight="600">LangGraph + FastAPI</text>' +
        '<text x="12" y="64" class="svg-sub" font-size="10">&bull; Hybrid RAG + Rerank</text>' +
        '<text x="12" y="82" class="svg-sub" font-size="10">&bull; Read-only ERP MCP</text>' +
        '<text x="12" y="100" class="svg-sub" font-size="10">&bull; Credit &gt;$500 HITL</text>' +
        '<text x="12" y="118" class="svg-sub" font-size="10">&bull; OTel + Prompt Cache</text>' +
        '</g>' +
        '<line x1="374" y1="121" x2="408" y2="121" class="svg-line" stroke-width="1.5" marker-end="url(#fde-arrow-capstone-architecture)" />' +
        '<g transform="translate(412, 52)">' +
        '<rect width="156" height="138" rx="8" class="svg-box-inner" stroke-width="1.2" />' +
        '<text x="12" y="24" class="svg-label svg-mono" font-size="9.5" font-weight="600">DATA &amp; KNOWLEDGE</text>' +
        '<text x="12" y="46" class="svg-title" font-size="11.5" font-weight="600">Postgres + dbt</text>' +
        '<text x="12" y="64" class="svg-sub" font-size="10">&bull; pgvector + tsvector</text>' +
        '<text x="12" y="82" class="svg-sub" font-size="10">&bull; ACL group pre-filter</text>' +
        '<text x="12" y="100" class="svg-sub" font-size="10">&bull; 6,400 SOP PDFs</text>' +
        '<text x="12" y="118" class="svg-sub" font-size="10">&bull; Checkpoints + KMS</text>' +
        '</g>' +
        '<line x1="568" y1="121" x2="594" y2="121" class="svg-line-accent" stroke-width="1.5" marker-end="url(#fde-arrow-accent-capstone-architecture)" />' +
        '<g transform="translate(598, 52)">' +
        '<rect width="134" height="138" rx="8" class="svg-box-warn" stroke-width="1.2" />' +
        '<text x="12" y="24" class="svg-warn-text svg-mono" font-size="9.5" font-weight="600">PROD GATES</text>' +
        '<text x="12" y="46" class="svg-title" font-size="11.5" font-weight="600">CI Evals &amp; SLOs</text>' +
        '<text x="12" y="64" class="svg-sub" font-size="10">&bull; Faithfulness &ge;0.93</text>' +
        '<text x="12" y="82" class="svg-sub" font-size="10">&bull; ACL pass 100%</text>' +
        '<text x="12" y="100" class="svg-sub" font-size="10">&bull; Cost &lt;$0.035/req</text>' +
        '<text x="12" y="118" class="svg-sub" font-size="10">&bull; Runbook &lt;2m revert</text>' +
        '</g>' +
        '</svg>'
    }
  };

  global.FDE_DIAGRAMS = DIAGRAMS;
})(window);
