(function (global) {
  'use strict';

  var C = global.FDE_CHAPTERS = global.FDE_CHAPTERS || {};

  C['module-04'] = `Enterprise deals rarely stall because an AI demo failed; they stall in **Security & Identity Review**. An FDE who fluently designs OIDC, SAML, SCIM, RBAC/ABAC, mTLS, and automated secrets rotation turns a 90-day InfoSec bottleneck into a smooth two-week sign-off.

## 1. Authentication vs. Authorization & Enterprise IdPs

Security teams evaluate identity in two strictly separated layers:

- **Authentication (AuthN — *"Who are you?"*):** Proving identity via the customer's **Identity Provider (IdP)**—typically **Okta**, **Microsoft Entra ID (formerly Azure AD)**, or self-hosted **Keycloak**. Enterprises enforce MFA, device posture checks, conditional access policies, and instant offboarding through their IdP. **Never build local username/password tables for enterprise customers.**
- **Authorization (AuthZ — *"What are you allowed to read or mutate?"*):** Enforcing fine-grained permissions inside your APIs, database queries, and vector search filters using verified roles, IdP group claims, and resource ownership attributes.

## 2. OAuth 2.0 Flows

OAuth 2.0 is a **delegated authorization framework**. Selecting an outdated or insecure grant type is one of the fastest ways to fail an enterprise security audit:

| OAuth 2.0 Flow | When to Use | Key Security Mechanism |
| --- | --- | --- |
| **Authorization Code + PKCE** | Browser SPAs, desktop/mobile apps, modern web UIs | Client generates random \`code_verifier\` + hashed \`code_challenge\`; blocks auth code interception |
| **Authorization Code (Confidential)** | Traditional server-side web backends | Exchanges auth code + \`client_secret\` + PKCE strictly server-to-server |
| **Client Credentials** | Machine-to-machine / cron sync jobs / MCP services (no human user) | Service principal \`client_id\` + secret or signed JWT client assertion |
| **Refresh Token Rotation** | Long-lived sessions without frequent MFA prompts | Short-lived access tokens (5–15 min) + single-use rotating refresh tokens with reuse detection |

> **Anti-Pattern:** Never use the deprecated **Implicit Grant** (\`response_type=token\`, which leaks tokens in browser URL fragments/history) or **Resource Owner Password Credentials (ROPC)** (which forces apps to handle raw corporate passwords and breaks MFA). Both are rejected outright by InfoSec teams.

## 3. OpenID Connect (OIDC)

While OAuth 2.0 grants API access, **OpenID Connect (OIDC)** sits cleanly on top of OAuth 2.0 to provide a standardized **identity layer**:

- **ID Token (JWT):** Cryptographically signed JSON Web Token proving the user authenticated. Contains three Base64URL-encoded segments (\`header.payload.signature\`) with standard claims: \`sub\` (immutable user ID), \`iss\` (IdP issuer URL), \`aud\` (your app's client ID), \`exp\` (expiration), \`iat\` (issued-at), \`email\`, and custom \`groups\` claims.
- **Scopes:** \`openid\` (mandatory), \`profile\`, \`email\`, and \`offline_access\` (requests a refresh token), plus custom API scopes such as \`claims:read\`.
- **UserInfo Endpoint:** Standardized OIDC endpoint (\`/userinfo\`) queried with the access token when full profile claims or large group lists are omitted from the ID token to stay under HTTP header limits.

### Always Verify JWTs Strictly on the Backend

Never decode a JWT payload in the browser or trust unsigned \`jwt.decode(..., verify=False)\` claims. Always fetch the IdP's public **JWKS (JSON Web Key Set)**, pin the allowed asymmetric signing algorithms, and verify \`aud\`, \`iss\`, and \`exp\`:

\`\`\`python
import jwt
from jwt import PyJWKClient

jwks_client = PyJWKClient("https://corp.okta.com/oauth2/default/v1/keys")

def verify_oidc_token(token: str, expected_audience: str, expected_issuer: str) -> dict:
    signing_key = jwks_client.get_signing_key_from_jwt(token)
    return jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],  # NEVER allow 'none' or trust unvalidated alg headers
        audience=expected_audience,
        issuer=expected_issuer,
        options={"require": ["exp", "iat", "sub"]},
    )
\`\`\`

:::diagram{id="auth-oidc-scim"}:::

## 4. SAML 2.0 & SCIM User Provisioning

### SAML 2.0 Basics

Many Fortune 500 enterprises and legacy web portals mandate **SAML 2.0** (XML-based SSO) rather than OIDC:

- **IdP (Identity Provider):** Okta or Entra ID authenticates the user and emits a digitally signed XML **SAML Assertion** containing \`NameID\` and group attributes.
- **SP (Service Provider):** Your application—receives the signed assertion via HTTP POST at its **ACS (Assertion Consumer Service)** URL, validates the XML signature against the IdP's X.509 certificate, and creates a session cookie.
- **Metadata Exchange:** Both parties exchange XML metadata documents specifying **Entity IDs**, **ACS/SSO URLs**, and **X.509 signing certificates**. Always track certificate expiration dates in your operational runbook—an expired SAML cert locks out every user simultaneously.

### SCIM 2.0: Automated Lifecycle & Offboarding

SSO alone only checks identity *when a user logs in*. It does **not** pre-provision workspace permissions on Day 1 or immediately revoke active sessions and database permissions when an employee leaves at 14:00.

**SCIM (System for Cross-domain Identity Management)** exposes standard REST endpoints (\`/Users\`, \`/Groups\`) pushed by Okta or Entra ID so:
1. New hires are provisioned automatically when added to an IdP group.
2. Department transfers update role/group mappings immediately.
3. **Terminations trigger an instant \`active: false\` PATCH/DELETE**, revoking refresh tokens and removing access within seconds—a non-negotiable SOC 2 / ISO 27001 requirement.

## 5. Access Control: RBAC, ABAC & IdP Group Mapping

- **RBAC (Role-Based Access Control):** Users hold coarse roles (\`viewer\`, \`claims_adjuster\`, \`admin\`) governing UI features and API endpoints. Simple to audit and test.
- **ABAC (Attribute-Based Access Control):** Evaluates dynamic attributes of the **subject** (\`department == 'Legal'\`, \`region == 'APAC'\`), **resource** (\`classification == 'Confidential'\`), and **environment** (\`ip_in_corp_vpn == true\`). Essential for document-level RAG security and cross-border data residency.
- **IdP Group Mapping:** Never maintain user-to-role lists in application config files. Map immutable IdP **Group Object IDs** (e.g., \`entra-grp-8841a\` → \`claims_adjuster\`) so client IT controls membership entirely inside Okta/Entra ID without filing engineering tickets.

## 6. API Security Patterns & OWASP API Top 10

Harden every FDE-deployed API before exposing it on an internal or external load balancer:

1. **BOLA (Broken Object Level Authorization — OWASP API1):** Never trust a resource ID in the URL (\`GET /invoices/9941\`) alone. Always scope every SQL and vector query with \`WHERE tenant_id = :user_tenant AND owner_group && :user_groups\`.
2. **BOPLA / Mass Assignment (OWASP API3):** Define strict Pydantic response and request models (\`extra="forbid"\`) so callers cannot inject \`is_admin=true\` or leak internal database columns.
3. **Rate Limiting & API Gateways (OWASP API4):** Enforce per-user and per-tenant token-bucket rate limits at the gateway (AWS API Gateway, Kong, Envoy) to stop credential stuffing, scraping, and runaway LLM cost loops.
4. **SSRF Prevention (OWASP API7):** If a connector fetches user- or webhook-supplied URLs, enforce HTTPS-only allowlisted domains and explicitly block private/link-local metadata IPs (\`169.254.169.254\`, \`10.0.0.0/8\`) to prevent cloud IAM credential theft.

## 7. Service-to-Service Auth: API Keys vs. OAuth Client Credentials vs. mTLS

| Mechanism | Strengths | Trade-offs | Best Fit |
| --- | --- | --- | --- |
| **API Keys** | Trivial to configure and test with \`curl\` | Static, long-lived, coarse permissions, painful manual rotation | Low-risk internal utilities paired with IP allowlists |
| **OAuth Client Credentials** | Short-lived JWTs (15–60 min), granular scopes, centralized IdP revocation | Requires token fetch, caching, and clock-skew handling | Cloud-to-cloud APIs, scheduled syncs, remote MCP servers |
| **mTLS (Mutual TLS)** | Two-way cryptographic identity verified during TLS handshake | PKI CA management and certificate rotation complexity | Banking, defense, healthcare, and internal service meshes |

## 8. Secrets Management & Rotation

Never commit secrets to Git, bake them into Docker images (\`ENV API_KEY=...\`), store them plaintext in Terraform state, or paste them into Slack.

- **Local Development:** Keep secrets in \`.env\` (listed in \`.gitignore\`) and document required variable names in \`.env.example\`.
- **Managed Secret Stores (AWS Secrets Manager / Azure Key Vault / GCP Secret Manager):** Central KMS-encrypted vault with IAM-scoped access, CloudTrail audit logs, and **automated zero-downtime dual-secret rotation** (stage new credential → verify → promote → deprecate old).
- **HashiCorp Vault:** Preferred in hybrid/multi-cloud enterprises for **dynamic short-lived credentials** (e.g., generating a unique Postgres username/password per container instance with a 4-hour TTL).

## 9. Building Connectors on Top of Client SSO

When an AI assistant queries downstream tools (SharePoint, Salesforce, Jira) on behalf of a logged-in employee, choose cleanly between two identity propagation patterns:

- **Delegated User Token (OAuth Token Exchange / On-Behalf-Of):** Exchange the user's incoming token for a downstream token scoped strictly to *that user's live permissions*. Zero risk of privilege escalation—ideal for live CRM lookups and write actions.
- **Service Principal + Permission Mirroring:** Required for background batch RAG indexing (since you must index documents before a user asks a question). Sync each document's ACL list (\`allowed_groups\`, \`denied_users\`) alongside its chunks and enforce ABAC pre-filtering on every retrieval query (detailed in Module 6).

## 10. Field Notes, Pitfalls & Quick Reference

> **Field Note:** Always ask the client which IdP is the source of truth (Okta, Entra ID, Ping, Google Workspace) and who administers it **in the first week**. Registering an application, getting a client secret, and approving redirect URIs routinely takes longer than writing the integration.

> **Pitfall:** Trusting a JWT because it *decodes*. Validate the signature against the IdP's JWKS, then check \`iss\`, \`aud\`, \`exp\`, and \`nbf\`. Pin the allowed algorithms; never accept \`alg: none\`.

> **Pitfall:** Using the \`email\` claim as the permanent user key. Emails change and get reassigned. Key users on the stable \`sub\` (plus issuer) and treat email as a mutable attribute.

> **Interview Tip:** Distinguish the protocols crisply: **OAuth 2.0** delegates *authorization*, **OIDC** adds *authentication* (the ID token) on top of OAuth, **SAML** is the older XML-based enterprise SSO, and **SCIM** provisions and deprovisions users—it is not a login protocol.

### Quick Reference: Which Auth Mechanism When?

| Situation | Use |
| --- | --- |
| Browser/mobile user signs in | Authorization Code flow + PKCE (OIDC) |
| Legacy enterprise app requires XML SSO | SAML 2.0 |
| Backend calls another service, no user | OAuth Client Credentials or mTLS |
| Auto-create and remove users from IdP | SCIM 2.0 |
| Third-party sends events to you | Webhook with HMAC signature |
| Simple internal tooling | Scoped API key, rotated, stored in a secret manager |

## Module 4 Readiness Checklist

- [ ] Can choose the right OAuth 2.0 flow for SPAs, backend web apps, and service-to-service jobs.
- [ ] Can validate OIDC JWTs securely against an IdP's JWKS endpoint and explain how SAML 2.0 differs.
- [ ] Can articulate why enterprises require SCIM alongside SSO for offboarding compliance.
- [ ] Can design RBAC + ABAC group mappings and remediate OWASP API Top 10 risks like BOLA and SSRF.
- [ ] Can compare API keys, OAuth Client Credentials, and mTLS, and architect automated secrets rotation.
- [ ] Can list the JWT claims that must be validated and explain why \`sub\`, not \`email\`, is the stable user key.
- [ ] Can pick the right auth mechanism for a given scenario using the quick-reference table.`;

  C['module-05'] = `Shipping software on your own laptop is easy; shipping inside a regulated customer's locked-down AWS, Azure, or GCP landing zone—where outbound internet is firewalled, IAM policies are strictly audited, and every resource must be reproducible via Terraform—is what separates a production FDE from a prototype builder.

## 1. Enterprise Deployment Models

Every engagement starts by aligning the deployment topology with the customer's InfoSec, latency, and operational posture:

| Deployment Model | Where Compute & Data Live | Ops Ownership | Typical Customer Profile |
| --- | --- | --- | --- |
| **Vendor Multi-Tenant SaaS** | Vendor cloud (shared control & data plane) | Vendor | Startups, mid-market, non-sensitive public data |
| **Single-Tenant / Dedicated VPC** | Isolated VPC inside vendor cloud | Vendor | Enterprise SaaS buyers requiring logical network isolation |
| **BYOC (Bring Your Own Cloud)** | Customer's AWS / Azure / GCP account | Shared (vendor software, client infra & keys) | Regulated fintech, healthcare, insurance, Fortune 500 |
| **On-Premises** | Customer data center / OpenShift / bare-metal K8s | Customer + FDE | Legacy banking, telecom, industrial manufacturing |
| **Air-Gapped** | Physically disconnected network (zero internet) | Customer (cleared FDEs) | Defense, intelligence agencies, sovereign infrastructure |

## 2. AWS Networking in Depth

Most BYOC deployment delays happen at the network perimeter. Understand how packets flow inside a locked-down private VPC before requesting firewall rules:

:::diagram{id="aws-vpc-privatelink"}:::

- **VPC & Multi-AZ Subnets:** Partition a VPC CIDR (e.g., \`10.20.0.0/16\`) across at least **2 Availability Zones** into **Public Subnets** (Internal/External Load Balancers, NAT Gateways) and **Private Subnets** (ECS Fargate tasks, Aurora/RDS \`pgvector\`, Lambda). **Application containers and databases must never receive public IP addresses.**
- **Security Groups vs. NACLs:**
  - **Security Groups (Stateful):** Attached to Elastic Network Interfaces (ENIs). You allow inbound port \`443\` from the ALB Security Group to ECS, and return traffic is automatically permitted. Always reference Security Group IDs rather than hardcoded IPs.
  - **Network ACLs (Stateless):** Subnet-level allow/deny rules requiring explicit inbound *and* outbound ephemeral port rules (\`1024–65535\`). Used as coarse compliance guardrails (e.g., blocking non-corporate ingress).
- **NAT Gateway:** Lets private-subnet workers make controlled outbound HTTPS calls (e.g., reaching Salesforce APIs) while blocking all unsolicited inbound connections.
- **VPC Endpoints & AWS PrivateLink:** Routes traffic to S3, Secrets Manager, CloudWatch, and **Amazon Bedrock** entirely across AWS's private internal backbone—never touching the public internet. Using PrivateLink routinely cuts enterprise firewall review from 6 weeks to a few days.

## 3. Advanced IAM: Least Privilege & Cross-Account Access

- **Roles Over Static Keys:** Attach IAM Roles directly to ECS Tasks (\`task_role_arn\`), Lambda functions, or Kubernetes Service Accounts (IRSA). Never create IAM users with long-lived \`AWS_ACCESS_KEY_ID\` / \`AWS_SECRET_ACCESS_KEY\` pairs.
- **Least-Privilege Scoping:** Restrict every policy to exact actions and resource ARNs:
  - Allow \`bedrock:InvokeModel\` only on specific approved foundation model ARNs in \`ap-south-1\`.
  - Allow \`secretsmanager:GetSecretValue\` only on \`arn:aws:secretsmanager:ap-south-1:123456789012:secret:prod/fde-app/*\`.
- **Cross-Account \`sts:AssumeRole\`:** In BYOC deployments, your CI/CD runner or vendor support role assumes a time-bounded role inside the customer's AWS account requiring a shared **\`ExternalId\`** condition—preventing "confused deputy" cross-tenant attacks.

## 4. Containerization for Delivery

### Multi-Stage Non-Root Dockerfiles

Multi-stage builds ensure production images contain zero compilers, package caches, or root shells—shrinking image pull times and passing strict container CVE scanners (**Trivy**, **Snyk**, **ECR Enhanced Scanning**):

\`\`\`dockerfile
# Stage 1: Resolve & build frozen virtual environment with uv
FROM python:3.12-slim AS builder
COPY --from=ghcr.io/astral-sh/uv:0.6 /uv /bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY src ./src
RUN uv sync --frozen --no-dev

# Stage 2: Minimal non-root runtime image
FROM python:3.12-slim AS runtime
RUN useradd --create-home --uid 10001 appuser
WORKDIR /app
COPY --from=builder /app/.venv /app/.venv
COPY --from=builder /app/src /app/src
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1
USER appuser
EXPOSE 8080
CMD ["uvicorn", "crm_sync.api.main:app", "--host", "0.0.0.0", "--port", "8080"]
\`\`\`

### Choosing Compute: ECS Fargate vs. Cloud Run vs. Lambda

- **AWS ECS Fargate / GCP Cloud Run / Azure Container Apps:** The FDE default for FastAPI backends, RAG services, and MCP servers—zero OS patching, clean VPC integration, autoscaling, and long request timeouts (\`60–300s\`) for streaming LLM responses.
- **AWS Lambda / Cloud Functions:** Ideal for event-driven webhook receivers, S3 document-upload triggers, and spiky asynchronous workers under 15 minutes.

## 5. Infrastructure as Code with Terraform

Never "ClickOps" a customer's production cloud in the web console. **Terraform** produces a reviewable, diffable \`terraform plan\` for client InfoSec approval and guarantees \`dev\`, \`stage\`, and \`prod\` stay structurally identical.

\`\`\`hcl
terraform {
  required_version = ">= 1.9.0"
  backend "s3" {
    bucket       = "client-fde-tfstate-prod"
    key          = "rag-service/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region
}

variable "region" {
  type    = string
  default = "ap-south-1"
}

resource "aws_security_group" "app_sg" {
  name   = "fde-rag-app-sg"
  vpc_id = var.vpc_id
}

module "rag_vpc_endpoint" {
  source             = "./modules/private_endpoint"
  vpc_id             = var.vpc_id
  subnet_ids         = var.private_subnet_ids
  service_name       = "com.amazonaws.\${var.region}.bedrock-runtime"
  security_group_ids = [aws_security_group.app_sg.id]
}

output "service_endpoint_dns" {
  value = module.rag_vpc_endpoint.dns_entry
}
\`\`\`

- **Remote State & Locking:** Store \`terraform.tfstate\` encrypted in S3 / Azure Blob / GCS with locking enabled so concurrent deploys never corrupt infrastructure state.
- **Environment Isolation (\`dev\` / \`stage\` / \`prod\`):** Separate environments using distinct state keys and \`environments/prod.tfvars\` (or separate cloud accounts), sharing versioned Terraform modules.

## 6. Configuration, Managed LLMs & Self-Hosted Options

- **Config vs. Secrets Separation:** Inject non-sensitive parameters (\`RAG_TOP_K\`, \`MODEL_ID\`, \`LOG_LEVEL\`) via **SSM Parameter Store** (or Kubernetes ConfigMaps) and sensitive credentials (\`DB_PASSWORD\`, \`OKTA_CLIENT_SECRET\`) via **Secrets Manager**, referenced directly in ECS task definitions so secrets never appear in plain text inside task logs.
- **Managed Enterprise LLM Platforms (Zero-Data-Retention + Regional Residency):**
  - **AWS Bedrock:** Native IAM authorization, PrivateLink endpoints, regional residency, and contractual zero training on customer prompts.
  - **Azure OpenAI / AI Foundry:** Microsoft Entra ID RBAC, Azure Private Endpoints, and strict EU/US/India data zones.
  - **Google Vertex AI:** VPC Service Controls perimeters, CMEK encryption keys, and regional processing guarantees.
- **Self-Hosted Models (\`vLLM\` vs. \`Ollama\`):**
  - **Ollama:** Lightweight local developer tool for offline laptop testing—never use for multi-user enterprise production.
  - **vLLM:** High-throughput GPU inference engine (PagedAttention + continuous batching + OpenAI-compatible API). Deploy on dedicated GPU instances only when a customer is **air-gapped**, requires custom fine-tuned open weights, or mandates dedicated sovereign hardware.

## 7. CI/CD & Cloud-Agnostic Mapping

Automate linting, unit/eval tests, Trivy container scans, \`terraform plan\`, and rolling container deploys in **GitHub Actions** using **OIDC federation**—so GitHub obtains short-lived cloud credentials without storing static AWS/Azure keys in repository secrets:

\`\`\`yaml
# .github/workflows/deploy.yml (excerpt: passwordless AWS OIDC authentication)
permissions:
  id-token: write
  contents: read
steps:
  - uses: aws-actions/configure-aws-credentials@v4
    with:
      role-to-assume: arn:aws:iam::123456789012:role/github-actions-fde-deploy
      aws-region: ap-south-1
\`\`\`

### Cloud-Agnostic Equivalent Services Matrix

| Capability | AWS | Microsoft Azure | Google Cloud (GCP) |
| --- | --- | --- | --- |
| **Virtual Network** | VPC + PrivateLink | VNet + Private Link | VPC + Private Service Connect |
| **Serverless Containers** | ECS Fargate / App Runner | Azure Container Apps | Cloud Run |
| **Managed Postgres** | RDS / Aurora PostgreSQL | Flexible Server Postgres | Cloud SQL / AlloyDB |
| **Secrets & Config** | Secrets Manager / SSM | Azure Key Vault | Secret Manager |
| **Managed LLMs** | Amazon Bedrock | Azure OpenAI / AI Foundry | Vertex AI |
| **Object Storage** | Amazon S3 | Azure Blob Storage | Cloud Storage (GCS) |

## 8. Field Notes, Pitfalls & Quick Reference

> **Field Note:** Ask the client's cloud team for their landing-zone constraints **before** designing: approved regions, mandatory tags, allowed instance families, egress rules, and whether you get a dedicated account or a shared one. Designs that ignore these get rejected at review.

> **Pitfall:** Granting \`AdministratorAccess\` or wildcard \`Resource: "*"\` "temporarily" to unblock a deploy. Start from the minimum policy, use IAM Access Analyzer or policy simulation to tighten it, and review permissions every release.

> **Pitfall:** Running containers as root with a fat base image and secrets baked into layers. Use multi-stage builds, a non-root user, pinned base image digests, and inject secrets at runtime.

> **Production Check:** Run \`terraform plan\` in CI on every pull request, require approval before \`apply\`, store state remotely with locking, and never hand-edit resources that Terraform manages—drift is the enemy of handover.

### Quick Reference: Customer-Environment Delivery Checklist

| Area | Confirm Before Go-Live |
| --- | --- |
| Network | Private subnets, security groups least-privilege, VPC endpoints for managed services |
| Identity | Roles not users, no long-lived keys, cross-account access via assumed roles |
| Data | Encryption at rest with customer-managed keys, backups tested for restore |
| Delivery | Infrastructure as Code in the client's repo, CI/CD in the client's tooling |
| Operations | Alarms, dashboards, and a runbook the client's team has actually read |

## Module 5 Readiness Checklist

- [ ] Can select the right deployment model (SaaS, BYOC, Private VPC, Air-Gapped) for a client's security posture.
- [ ] Can architect a multi-AZ private VPC with PrivateLink endpoints so LLM and DB traffic never hits the public internet.
- [ ] Can build minimal non-root multi-stage Docker images and deploy them to ECS Fargate or Cloud Run.
- [ ] Can structure modular Terraform with encrypted remote state across \`dev\`, \`stage\`, and \`prod\`.
- [ ] Can translate architectures seamlessly across AWS, Azure, and GCP and justify Managed LLM vs. self-hosted \`vLLM\`.
- [ ] Can name the landing-zone constraints to collect from a client cloud team before proposing an architecture.
- [ ] Can explain why Terraform state needs remote storage with locking and why manual changes cause drift.`;

  C['module-06'] = `Retrieval-Augmented Generation (RAG) is the workhorse of enterprise AI. While a naive weekend RAG prototype takes 30 lines of code, an **enterprise RAG system** that parses dense financial tables accurately, enforces user-level SSO document permissions, updates incrementally when policies change, and cites exact clauses without hallucinating is a deep systems engineering discipline.

## 1. LLM Fundamentals for FDEs

- **Tokens & Context Windows:** Roughly \`1 token ≈ 0.75 English words\`, though dense JSON, SQL schemas, and non-Latin scripts consume significantly more tokens. Even when models advertise 128k–1M token windows, stuffing dozens of irrelevant pages degrades reasoning quality (**"lost in the middle"**), spikes Time-to-First-Token (TTFT), and multiplies inference cost.
- **Embeddings:** Dense numerical vectors (typically \`1024\`–\`3072\` dimensions) encoding semantic meaning. **Operational rule:** Always store \`embedding_model_version\` on every row—switching embedding models puts vectors in incompatible coordinate spaces and requires full corpus re-indexing.
- **Model Selection:** Match cognitive complexity to model tier. Use fast, inexpensive models for query rewriting and metadata extraction; reserve frontier reasoning models for complex synthesis across conflicting regulatory policies.

## 2. Document Ingestion: Where Most RAG Systems Silently Fail

Garbage-in guarantees hallucination-out. Enterprise knowledge lives in multi-column PDFs, nested financial tables, scanned faxes, HTML Confluence pages, and \`.docx\`/\`.pptx\` decks.

- **Layout-Aware PDF & Table Parsing:** Naive text extractors (\`pypdf\`) read left-to-right across multi-column PDFs and flatten tables into jumbled numbers. Use layout-aware parsers (**Docling**, **Unstructured**, **Azure Document Intelligence**, **AWS Textract**) that preserve reading order and emit **clean Markdown tables** keeping column headers intact.
- **Scanned Documents (OCR):** Automatically detect image-only PDF pages (zero extractable text layer) and route them through OCR or vision-language parsing before chunking.
- **Cleaning & Rich Metadata Attachment:** Strip repeated page headers, footers, and confidentiality watermarks. Attach structured metadata to *every* chunk: \`doc_id\`, \`source_url\`, \`doc_title\`, \`section_heading\`, \`effective_date\`, \`version\`, \`department\`, and \`allowed_groups\`.

## 3. Chunking Strategies

| Strategy | How It Works | Strengths | Failure Mode |
| --- | --- | --- | --- |
| **Fixed-Size** | Split every \`N\` tokens (e.g., 512) with \`M\` overlap | Predictable sizes, trivial code | Slices mid-sentence and breaks tables in half |
| **Recursive Character** | Split hierarchically along \`\\n\\n\`, \`\\n\`, \`. \`, space | Solid baseline for plain prose | Ignores logical section headings and clauses |
| **Structure-Aware** | Split along Markdown headings, HTML DOM, or legal clauses | Keeps complete rules & tables intact | Depends on clean upstream layout parsing |
| **Semantic / Parent-Child** | Embed small child chunks (200–350 tokens) for sharp retrieval; pass larger parent section (1,000+ tokens) to LLM | High precision matching + full reasoning context | Slightly higher storage and parent lookup join |

> **Field Note:** For enterprise policies, SOPs, and engineering manuals, **Structure-Aware + Parent-Child chunking**—prepending the document title and section breadcrumb (e.g., \`[APAC Customs SOP > Section 4.2 > Hazardous Cargo]\`) to each chunk before embedding—routinely lifts \`Recall@5\` by \`15–25%\`.

## 4. Choosing a Vector Database

| Vector Store | Best Fit for FDEs | Strengths | Trade-offs |
| --- | --- | --- | --- |
| **pgvector (PostgreSQL)** | Default for ~80% of client deployments | Already InfoSec-approved, transactional ACID joins with SSO ACLs & metadata, HNSW/BM25 in one DB | Needs index tuning (\`HNSW\`, \`halfvec\`) above tens of millions of vectors |
| **Pinecone** | Managed SaaS scale with minimal ops | Serverless elastic scaling, namespaces, fast metadata filtering | Requires external SaaS InfoSec & data-residency approval |
| **Weaviate / Qdrant** | Dedicated hybrid search at large scale | Native dense + sparse + BM25 fusion and rich payload filtering | Extra stateful distributed cluster to operate inside BYOC |
| **Chroma** | Local prototyping & unit test suites | Zero-config embedded Python library | Not designed for high-concurrency enterprise production |

## 5. End-to-End Enterprise RAG Pipeline

:::diagram{id="rag-enterprise-pipeline"}:::

1. **Ingest & Normalize:** Parse PDFs/Office docs with layout preservation, run OCR where needed, and attach ACL/version metadata.
2. **Embed & Index:** Persist both dense semantic embeddings (\`vector\`) and lexical search tokens (\`tsvector\` / BM25).
3. **Retrieve (Hybrid + ACL Pre-Filter):** Execute vector + BM25 search strictly pre-filtered by the authenticated user's SSO groups.
4. **Re-Rank:** Pass the top \`30–50\` fused candidates through a cross-encoder reranker (Cohere Rerank, BGE-Reranker) to keep the sharpest top \`5–8\` chunks. Unlike bi-encoders, cross-encoders inspect the query and chunk *jointly*, drastically improving precision.
5. **Assemble Context:** Format selected chunks cleanly with explicit \`[doc_id | page | section]\` citation anchors (merging any structured SQL results).
6. **Generate with Strict Citations:** Instruct the LLM to answer *only* from provided context, cite inline markers after factual claims, and return a safe refusal when evidence is absent.

## 6. Advanced RAG & Access-Controlled Retrieval

### Hybrid Search (BM25 + Vectors), Query Rewriting & Multi-Hop

Dense embeddings understand paraphrased intent (*"parental leave eligibility"*), yet perform poorly on exact part numbers, error codes, or contract clauses (*"ERR-4912"*, *"SKU-884-B"*, *"Clause 14.2(b)"*). **Hybrid Search** runs both **vector similarity** and **BM25 lexical search**, combining rankings with **Reciprocal Rank Fusion (RRF)**:

\`\`\`text
RRF_score(doc) = 1 / (k + rank_vector) + 1 / (k + rank_bm25)    [where smoothing constant k = 60]
\`\`\`

- **Query Rewriting / Expansion:** Rewrite ambiguous follow-up turns (*"What about for contractors?"*) into standalone queries (*"Parental leave eligibility for contractors in India"*) using chat history before querying the index.
- **Multi-Hop Retrieval:** For comparative questions spanning multiple documents (*"Compare our Q3 EU SLA with the Acme Corp addendum"*), decompose into sub-queries, retrieve each independently, and synthesize.

### Permission-Aware Retrieval (Never Post-Filter Leaks!)

Enterprise RAG must enforce document ACLs **inside the database query filter before top-K selection**. If you retrieve the global top 10 chunks and drop 8 afterward in Python because the user lacks access, two failures occur: the user receives only 2 chunks (degraded answers), and error/timing differences can leak existence of restricted files.

\`\`\`sql
-- Pre-filtered Hybrid Search with SSO Group ACL enforcement in PostgreSQL (pgvector)
WITH semantic AS (
    SELECT chunk_id, ROW_NUMBER() OVER (ORDER BY embedding <=> $1::vector) AS r_vec
    FROM kb_chunks
    WHERE tenant_id = $2
      AND allowed_groups && $3::text[]   -- Mandatory SSO group overlap pre-filter
      AND is_latest_version = TRUE
    ORDER BY embedding <=> $1::vector
    LIMIT 40
),
lexical AS (
    SELECT chunk_id, ROW_NUMBER() OVER (ORDER BY ts_rank_cd(tsv, plainto_tsquery('english', $4)) DESC) AS r_bm25
    FROM kb_chunks
    WHERE tenant_id = $2
      AND allowed_groups && $3::text[]
      AND is_latest_version = TRUE
      AND tsv @@ plainto_tsquery('english', $4)
    LIMIT 40
)
SELECT
    c.chunk_id,
    c.doc_title,
    c.section_path,
    c.content,
    COALESCE(1.0 / (60 + s.r_vec), 0) + COALESCE(1.0 / (60 + l.r_bm25), 0) AS rrf_score
FROM kb_chunks c
LEFT JOIN semantic s ON c.chunk_id = s.chunk_id
LEFT JOIN lexical l ON c.chunk_id = l.chunk_id
WHERE s.chunk_id IS NOT NULL OR l.chunk_id IS NOT NULL
ORDER BY rrf_score DESC
LIMIT 25;
\`\`\`

## 7. Keeping the Index Fresh & Structured Data (Text-to-SQL)

- **Incremental Re-Indexing & Hard Deletions:** Store \`source_etag\` or \`content_sha256\` per document. On SharePoint/S3 webhook or scheduled delta sync: skip unchanged files, atomically replace chunks in a single DB transaction for updated files, and **hard-delete** chunks when a document is removed or archived. Maintain \`is_latest_version\` so superseded 2024 policies never contradict active 2026 rules.
- **Structured Data Retrieval (Text-to-SQL):** Never embed 50,000 CSV rows into a vector store—vectors cannot compute \`SUM\`, \`AVG\`, or exact filters reliably. Instead, expose a **read-only SQL tool** backed by curated semantic views, schema descriptions, few-shot SQL examples, and SQL AST validation (allow only \`SELECT\`, enforce \`LIMIT\`, execute via a read-only DB role). Combine SQL numbers with unstructured RAG policy citations in one answer.

## 8. Diagnosing Common RAG Failures

| Symptom | Root Cause | Engineering Fix |
| --- | --- | --- |
| **Irrelevant Retrieval** | Broken chunk boundaries, missing exact-keyword match, vague follow-up query | Switch to hybrid BM25 + vector + cross-encoder reranker + query rewrite |
| **Hallucinated Facts** | Weak grounding instructions or no refusal path on low retrieval scores | Enforce inline citations, minimum rerank threshold, and explicit \`"Insufficient evidence"\` fallback |
| **Stale / Contradictory Answers** | Old SOP revisions remain active alongside updated versions | Track content hashes, run atomic chunk replacement + hard deletes, filter \`is_latest_version = TRUE\` |
| **Broken Table Answers** | Naive PDF extractor shredded column headers and merged cells | Re-ingest using layout-aware Markdown table parsing + parent-section context |

## 9. Field Notes, Pitfalls & Quick Reference

> **Field Note:** Build a 30–50 question retrieval test set from real user questions **before** tuning chunk size or models. Measure whether the right chunk appears in the top-k (recall@k); you cannot improve retrieval you are not measuring.

> **Pitfall:** Fixing wrong answers by editing the prompt when the real failure is retrieval. Inspect retrieved chunks first: if the answer is not in the context, no prompt will fix it; if it is, then investigate generation.

> **Pitfall:** Embedding documents once and never recording how they were produced. Store the embedding model, chunking config, and parser version on every chunk so you can re-index selectively and explain regressions.

> **Interview Tip:** When asked how to improve a weak RAG system, answer in order: fix ingestion and parsing, add metadata and hybrid search, add reranking, then consider query rewriting. Models and prompts come last.

### Quick Reference: RAG Debugging Order

| Step | Question |
| --- | --- |
| 1. Ingestion | Is the answer text present, correctly parsed, and not truncated? |
| 2. Chunking | Did chunking split the answer from its heading, table header, or unit? |
| 3. Retrieval | Is the right chunk in the top-k? Try hybrid search and metadata filters |
| 4. Ranking | Is it ranked high enough? Add a reranker |
| 5. Generation | Given the right chunks, does the model cite and answer faithfully? |
| 6. Permissions | Did ACL filtering remove a valid chunk, or leak an invalid one? |

## Module 6 Readiness Checklist

- [ ] Can build a layout-aware ingestion pipeline preserving tables, section breadcrumbs, and ACL metadata.
- [ ] Can compare fixed, recursive, structure-aware, and parent-child chunking and pick the right vector store.
- [ ] Can implement pre-filtered hybrid search (BM25 + pgvector + RRF + reranking) respecting SSO groups.
- [ ] Can architect incremental re-indexing, hard deletions, and versioned document control.
- [ ] Can combine safe read-only Text-to-SQL with unstructured document RAG and debug hallucination vs. retrieval failures systematically.
- [ ] Can debug a wrong RAG answer by checking ingestion, chunking, retrieval, ranking, generation, and permissions in order.
- [ ] Can describe the metadata to store per chunk so re-indexing and regressions can be traced.`;
})(window);
