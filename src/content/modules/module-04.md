Enterprise deals rarely stall because an AI demo failed; they stall in **Security & Identity Review**. An FDE who fluently speaks OIDC, SAML, SCIM, RBAC/ABAC, mTLS, and secrets rotation turns a 90-day InfoSec bottleneck into a smooth two-week sign-off.

## 1. Authentication vs. Authorization & Enterprise IdPs

- **Authentication (AuthN — "Who are you?"):** Verifying identity via an enterprise **Identity Provider (IdP)** such as **Okta**, **Microsoft Entra ID (Azure AD)**, or self-hosted **Keycloak**. Enterprises enforce MFA, conditional access, and centralized offboarding through their IdP—never build standalone password login for enterprise deployments.
- **Authorization (AuthZ — "What are you allowed to do?"):** Enforcing permissions inside your application based on verified roles, group claims, and resource ownership.

## 2. OAuth 2.0 Flows

OAuth 2.0 is a **delegated authorization framework**. Choosing the wrong grant type is one of the fastest ways to fail a security audit.

| OAuth 2.0 Flow | When to Use | Key Security Mechanism |
| --- | --- | --- |
| **Authorization Code + PKCE** | Browser SPAs, mobile apps, and modern web apps | `code_verifier` / `code_challenge` prevents authorization code interception |
| **Authorization Code (Confidential)** | Traditional server-side web apps with secure backend | Client secret + PKCE exchanged strictly server-to-server |
| **Client Credentials** | Machine-to-machine / background sync jobs (no human user) | Service principal `client_id` + secret or signed JWT assertion |
| **Refresh Token Rotation** | Long-lived sessions without forcing frequent re-login | Single-use refresh tokens with reuse detection & short-lived access tokens (5–15 min) |

> **Anti-Pattern:** Never use the deprecated **Implicit Grant** (`response_type=token`) or **Resource Owner Password Credentials (ROPC)** flow. Both leak credentials or tokens and are rejected outright by enterprise security teams.

## 3. OpenID Connect (OIDC)

OIDC sits cleanly on top of OAuth 2.0 to add an **identity layer**:

- **ID Token (JWT):** Cryptographically signed JSON Web Token proving the user authenticated. Contains standard claims (`sub`, `iss`, `aud`, `exp`, `email`, `groups`).
- **Scopes:** `openid` (required), `profile`, `email`, plus custom scopes for API permissions.
- **UserInfo Endpoint:** Standardized endpoint (`/userinfo`) returning additional profile attributes using the access token.

### Always Verify JWTs Strictly on the Backend

```python
import jwt
from jwt import PyJWKClient

jwks_client = PyJWKClient("https://corp.okta.com/oauth2/default/v1/keys")

def verify_oidc_token(token: str, expected_audience: str, expected_issuer: str) -> dict:
    signing_key = jwks_client.get_signing_key_from_jwt(token)
    return jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],  # NEVER allow 'none' or unvalidated alg header
        audience=expected_audience,
        issuer=expected_issuer,
        options={"require": ["exp", "iat", "sub"]},
    )
```

:::diagram{id="auth-oidc-scim"}:::

## 4. SAML 2.0 & SCIM User Provisioning

### SAML 2.0 Basics

Many legacy and Fortune 500 environments mandate **SAML 2.0** for web SSO:
- **IdP (Identity Provider):** Authenticates the user (Okta/Entra ID) and signs an XML **SAML Assertion** containing user identity and group attributes.
- **SP (Service Provider):** Your application—receives the signed assertion at its ACS (Assertion Consumer Service) URL and establishes a session.
- **Metadata Exchange:** IdP and SP exchange XML metadata files containing X.509 signing certificates, Entity IDs, and SSO URLs.

### SCIM 2.0: Automated Lifecycle & Offboarding

SSO alone does **not** revoke an employee's database records or pre-provision their workspace when they join or leave HR. **SCIM (System for Cross-domain Identity Management)** exposes standard REST endpoints (`/Users`, `/Groups`) so Okta or Entra ID automatically creates accounts on Day 1, updates department/group memberships on transfer, and **immediately deactivates access upon termination**.

## 5. Access Control: RBAC, ABAC & IdP Group Mapping

- **RBAC (Role-Based Access Control):** Users inherit permissions through roles (`viewer`, `analyst`, `admin`). Simple to audit and ideal for coarse application capabilities.
- **ABAC (Attribute-Based Access Control):** Decisions evaluate dynamic attributes of the **user** (`department == 'Legal'`, `region == 'IN'`), **resource** (`classification == 'Confidential'`), and **context** (`ip_in_corp_vpn == true`). Essential for fine-grained RAG document filtering and multi-region compliance.
- **Mapping IdP Groups:** Never hardcode individual emails. Map IdP group IDs (e.g., `ENTRA_GRP_FINANCE_ANALYSTS`) to application roles via configuration so client IT manages membership directly inside their IdP.

## 6. API Security Patterns & OWASP API Top 10

Harden every FDE-deployed API before exposing it inside a client network:

1. **BOLA (Broken Object Level Authorization — OWASP API1):** Always scope every query by the authenticated user's `tenant_id` and `resource_permissions`—never trust an object ID passed in the URL alone.
2. **Input Validation & Schema Enforcement:** Reject unexpected fields (`extra="forbid"` in Pydantic), enforce payload size limits, and parameterize every SQL query.
3. **API Gateways & Rate Limiting:** Enforce per-client/per-user token-bucket rate limits (AWS API Gateway, Kong, Envoy) to prevent runaway loops and LLM cost spikes.
4. **Prevent SSRF (OWASP API7):** If an integration fetches URLs supplied by users or webhooks, allowlist domains and block link-local/private metadata IPs (`169.254.169.254`).

## 7. Service-to-Service Auth: API Keys vs. OAuth Client Credentials vs. mTLS

| Mechanism | Strengths | Trade-offs | Best Fit |
| --- | --- | --- | --- |
| **API Keys** | Trivial to configure and debug | Static, long-lived, coarse scope, painful rotation | Low-risk dev/internal utilities with IP allowlisting |
| **OAuth Client Credentials** | Short-lived JWTs, granular scopes, standard IdP audit | Requires token fetch & caching logic | Cloud-to-cloud APIs and scheduled integration jobs |
| **mTLS (Mutual TLS)** | Cryptographic two-way identity at transport layer | PKI certificate lifecycle & rotation complexity | High-security banking, defense, and internal service meshes |

## 8. Secrets Management & Rotation

Never store credentials in source code, Docker images, Terraform state plaintext, or Slack messages.

- **Local Development:** `.env` files excluded via `.gitignore`, paired with a checked-in `.env.example`.
- **AWS Secrets Manager / Azure Key Vault / GCP Secret Manager:** Central encrypted storage with IAM-scoped retrieval, audit logs, and **automated zero-downtime rotation** (dual-secret staging).
- **HashiCorp Vault:** Preferred in hybrid or multi-cloud enterprises for dynamic short-lived database credentials (generated per lease and revoked automatically).

## 9. Building Connectors on Top of Client SSO

When an embedded app queries downstream enterprise tools (SharePoint, Salesforce, Jira) on behalf of a logged-in user, decide cleanly between:
- **Delegated User Token (On-Behalf-Of / OAuth Token Exchange):** Downstream calls run strictly with *that user's* native permissions—zero risk of privilege escalation.
- **Service Principal + Permission Mirroring:** Used for background RAG indexing; requires syncing ACL metadata alongside every document and enforcing ABAC filtering at query time (covered deeply in Module 6).

## Module 4 Readiness Checklist

- [ ] Can choose the right OAuth 2.0 flow for SPAs, backend web apps, and service-to-service jobs.
- [ ] Can validate OIDC JWTs securely against an IdP's JWKS endpoint and explain how SAML 2.0 differs.
- [ ] Can articulate why enterprises require SCIM alongside SSO for offboarding compliance.
- [ ] Can design RBAC + ABAC group mappings and remediate OWASP API Top 10 risks like BOLA and SSRF.
- [ ] Can compare API keys, OAuth Client Credentials, and mTLS, and architect automated secrets rotation.
