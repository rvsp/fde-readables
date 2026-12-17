Shipping software on your own laptop is easy; shipping inside a regulated customer's locked-down AWS, Azure, or GCP landing zone—where outbound internet is blocked, IAM roles are tightly audited, and infrastructure must be reproducible via Terraform—is what separates a true FDE from a prototype builder.

## 1. Enterprise Deployment Models

| Deployment Model | Where Compute & Data Live | Ops Ownership | Typical Customer Profile |
| --- | --- | --- | --- |
| **Vendor Multi-Tenant SaaS** | Vendor cloud | Vendor | Startups, mid-market, low-sensitivity workflows |
| **Single-Tenant / Dedicated VPC** | Isolated VPC in vendor cloud | Vendor | Enterprise SaaS buyers wanting logical isolation |
| **BYOC (Bring Your Own Cloud)** | Customer's AWS/Azure/GCP account | Shared (vendor control plane, client data plane) | Regulated fintech, healthcare, Fortune 500 |
| **On-Premises** | Customer data center / Kubernetes | Customer + FDE | Legacy banking, telecom, manufacturing |
| **Air-Gapped** | Physically isolated network (zero internet) | Customer (cleared FDEs) | Defense, intelligence, critical infrastructure |

## 2. AWS Networking in Depth

Most client deployment blockers happen at the network layer. Master how traffic moves safely inside a private VPC:

:::diagram{id="aws-vpc-privatelink"}:::

- **VPC & Subnets:** Carve a VPC CIDR (e.g., `10.20.0.0/16`) across at least **2 Availability Zones** into **Public Subnets** (Load Balancers, NAT Gateways) and **Private Subnets** (ECS tasks, RDS/pgvector, Lambda functions). Application workloads and databases should **never** have public IP addresses.
- **Security Groups vs. NACLs:** Security Groups are **stateful** instance/ENI-level firewalls (allow inbound `443` from ALB SG → return traffic allowed automatically). NACLs are stateless subnet-level guardrails.
- **NAT Gateway:** Allows private subnets controlled outbound egress (e.g., reaching an external SaaS API) without allowing unsolicited inbound internet traffic.
- **VPC Endpoints & AWS PrivateLink:** Keep traffic to S3, Secrets Manager, CloudWatch, and **Amazon Bedrock** strictly inside the AWS private backbone—zero traversal over the public internet, drastically simplifying client firewall approvals.

## 3. Advanced IAM: Least Privilege & Cross-Account Access

- **Prefer Roles over Static Access Keys:** Attach IAM Roles directly to ECS tasks, Lambda functions, or EKS pods (IRSA). Never generate long-lived IAM user keys for production services.
- **Least Privilege Scoping:** Scope policies down to exact resource ARNs and actions (e.g., `bedrock:InvokeModel` on specific foundation model ARNs, `secretsmanager:GetSecretValue` only on `/prod/fde-app/*`).
- **Cross-Account `sts:AssumeRole`:** In BYOC deployments, your deployment pipeline or support tooling assumes a time-bounded role in the customer's AWS account using an explicit **`ExternalId`** to prevent confused-deputy attacks.

## 4. Containerization for Delivery

### Multi-Stage Dockerfiles

Multi-stage builds keep production container images tiny, fast to pull inside private registries (ECR/ACR/GAR), and free of build tools that trigger CVE security scans (Trivy/Snyk).

```dockerfile
# Stage 1: Build dependencies cleanly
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
```

### Choosing Compute: ECS Fargate vs. Cloud Run vs. Lambda

- **AWS ECS Fargate / GCP Cloud Run:** Default FDE choice for FastAPI services, MCP servers, and RAG APIs—no servers to patch, predictable scaling, long request timeouts for streaming LLMs.
- **AWS Lambda / Cloud Functions:** Ideal for event-driven webhook ingestion, S3 document triggers, and lightweight scheduled jobs with spiky traffic.

## 5. Infrastructure as Code with Terraform

Never click-ops a client's production environment through the AWS console. **Terraform** gives client security teams a reviewable diff (`terraform plan`) before anything changes and guarantees `dev`, `stage`, and `prod` stay structurally identical.

```hcl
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
  service_name       = "com.amazonaws.${var.region}.bedrock-runtime"
  security_group_ids = [aws_security_group.app_sg.id]
}

output "service_endpoint_dns" {
  value = module.rag_vpc_endpoint.dns_entry
}
```

- **State & Remote Backends:** Always store state encrypted in a remote backend (S3, Azure Storage, GCS) with state locking enabled so two engineers never corrupt state concurrently.
- **Environment Separation:** Isolate `dev`, `stage`, and `prod` via separate state files and `.tfvars` (or separate cloud accounts), reusing shared versioned modules.

## 6. Configuration, Managed LLMs & Self-Hosted Options

- **Config vs. Secrets:** Put non-sensitive tuning knobs (`RAG_TOP_K`, `MODEL_ID`) in **SSM Parameter Store** and sensitive credentials (`DB_PASSWORD`, `OKTA_SECRET`) in **Secrets Manager**, injected securely at container startup.
- **Managed Enterprise LLM Platforms:**
  - **AWS Bedrock:** Native IAM auth, PrivateLink, cross-region inference profiles, zero training on customer data.
  - **Azure OpenAI Service:** Entra ID RBAC, Private Endpoints, strict regional data zones (EU/US/India).
  - **Google Vertex AI:** VPC Service Controls, CMEK encryption, regional model endpoints.
- **Self-Hosted Models (`vLLM`, `Ollama`):** Use `Ollama` for local developer laptops or offline demos; use **`vLLM`** (PagedAttention, continuous batching, OpenAI-compatible API) on dedicated GPU nodes only when a client is **air-gapped**, requires custom fine-tuned open weights, or has strict sovereign hardware mandates.

## 7. CI/CD & Cloud-Agnostic Mapping

Automate lint, tests, container vulnerability scanning, `terraform plan`, and deployment via **GitHub Actions** using **OIDC federation** (zero static cloud keys stored in GitHub secrets).

### Cloud-Agnostic Equivalent Services Matrix

| Capability | AWS | Microsoft Azure | Google Cloud (GCP) |
| --- | --- | --- | --- |
| **Virtual Network** | VPC + PrivateLink | VNet + Private Link | VPC + Private Service Connect |
| **Serverless Containers** | ECS Fargate / App Runner | Azure Container Apps | Cloud Run |
| **Managed Postgres** | RDS / Aurora PostgreSQL | Flexible Server Postgres | Cloud SQL / AlloyDB |
| **Secrets & Config** | Secrets Manager / SSM | Azure Key Vault | Secret Manager |
| **Managed LLMs** | Amazon Bedrock | Azure OpenAI / AI Foundry | Vertex AI |
| **Object Storage** | Amazon S3 | Azure Blob Storage | Cloud Storage (GCS) |

## Module 5 Readiness Checklist

- [ ] Can select the right deployment model (SaaS, BYOC, Private VPC, Air-Gapped) for a client's security posture.
- [ ] Can architect a multi-AZ private VPC with PrivateLink endpoints so LLM and DB traffic never hits the public internet.
- [ ] Can build minimal non-root multi-stage Docker images and deploy them to ECS Fargate or Cloud Run.
- [ ] Can structure modular Terraform with encrypted remote state across `dev`, `stage`, and `prod`.
- [ ] Can translate architectures seamlessly across AWS, Azure, and GCP and justify Managed LLM vs. self-hosted `vLLM`.
