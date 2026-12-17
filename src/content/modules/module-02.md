Python is the universal glue of forward-deployed engineering. Inside a client account, you are rarely writing greenfield algorithms in isolation—you are wiring flaky third-party REST APIs, validating dirty spreadsheets, catching signed webhooks, building thin internal microservices, and shipping verifiable integrations fast.

## 1. Production Python Setup

Prototypes break during handover when dependencies are unpinned, secrets live in code, or local machine state cannot be reproduced inside a client's CI runner. Start every client repository with clean, reproducible hygiene on Day 1.

### Virtual Environments, `uv` / `pip`, and Dependency Pinning

Modern FDE teams prefer **`uv`** for deterministic, lockfile-backed dependency resolution that installs 10–50× faster than legacy `pip` workflows—critical when iterating inside Docker builds or constrained client VMs.

```bash
# Initialize a clean integration service with uv
uv init client-crm-sync --python 3.12
cd client-crm-sync

# Add runtime dependencies with explicit lockfile generation
uv add httpx pydantic pydantic-settings fastapi uvicorn tenacity structlog pandas

# Add development & test dependencies separately
uv add --dev pytest pytest-asyncio respx ruff mypy

# Reproduce exact pinned versions in CI / Docker
uv sync --frozen --no-dev
```

### Clean Project Structure & `.env` Configuration

```text
client-crm-sync/
├── pyproject.toml           # Single source of truth for deps, ruff, pytest
├── uv.lock                  # Deterministic lockfile committed to git
├── .env.example             # Documented keys only — NEVER commit .env
├── src/crm_sync/
│   ├── config.py            # Typed Pydantic BaseSettings loader
│   ├── clients/             # External API wrappers (Salesforce, ServiceNow)
│   ├── models/              # Pydantic domain & wire schemas
│   ├── services/            # Business & normalization logic
│   ├── api/                 # FastAPI routers & webhook handlers
│   └── cli.py               # Scheduled sync & backfill entry points
└── tests/
    ├── test_normalizer.py
    └── test_contracts.py
```

```python
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import HttpUrl, SecretStr

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    crm_base_url: HttpUrl
    crm_client_id: str
    crm_client_secret: SecretStr
    webhook_signing_secret: SecretStr
    request_timeout_sec: float = 15.0
    max_concurrency: int = 8

settings = Settings()
```

## 2. Type Hints & Data Validation with Pydantic

Enterprise payloads drift silently—a vendor starts returning `"N/A"` in a numeric field or omits an optional nested block. **Pydantic v2** turns untrusted JSON into strict, self-documenting Python contracts at the system boundary.

```python
from datetime import datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field, field_validator

class InvoiceRecord(BaseModel):
    invoice_id: str = Field(min_length=3)
    account_code: str
    amount_usd: Decimal = Field(gt=0)
    status: Literal["open", "paid", "disputed", "void"]
    issued_at: datetime

    @field_validator("account_code", mode="before")
    @classmethod
    def normalize_account_code(cls, value: str) -> str:
        return value.strip().upper()
```

## 3. Calling External APIs: `requests` vs `httpx`, Auth, Pagination & Rate Limits

- Use **`requests`** for quick synchronous one-off scripts where simplicity wins.
- Use **`httpx`** for production FDE integrations: it supports both sync and `async/await`, HTTP/2, connection pooling, explicit granular timeouts, and clean mocking via `respx`.

### Auth Headers, Pagination, and Respecting `Retry-After`

Enterprise APIs paginate in three common ways: **cursor-based** (most reliable for live syncing), **offset/page-based** (fragile if rows shift during reads), and **`Link` header / `next_url`** (Salesforce `nextRecordsUrl`, GitHub). Always stream pages via generators so memory stays flat.

```python
import asyncio
import httpx
from typing import AsyncIterator

async def iter_paginated_records(
    client: httpx.AsyncClient,
    endpoint: str,
    bearer_token: str,
) -> AsyncIterator[dict]:
    cursor: str | None = None
    headers = {"Authorization": f"Bearer {bearer_token}", "Accept": "application/json"}

    while True:
        params = {"limit": 100, **({"cursor": cursor} if cursor else {})}
        resp = await client.get(endpoint, headers=headers, params=params)

        if resp.status_code == 429:
            retry_after = float(resp.headers.get("Retry-After", "2"))
            await asyncio.sleep(retry_after)
            continue

        resp.raise_for_status()
        payload = resp.json()
        for item in payload.get("data", []):
            yield item

        cursor = payload.get("next_cursor")
        if not cursor:
            break
```

## 4. Making Integrations Reliable

:::diagram{id="python-integration-flow"}:::

### Retries with Exponential Backoff & Jitter, Timeouts, and Idempotency

Never use bare `client.get(url)` without an explicit timeout—a hung upstream socket can exhaust your worker pool indefinitely. Retry **only transient failures** (`429`, `502`, `503`, `504`, network timeouts), never permanent client errors (`400`, `401`, `403`, `404`).

```python
import httpx
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential_jitter

class TransientAPIError(Exception):
    pass

@retry(
    retry=retry_if_exception_type((httpx.TimeoutException, httpx.NetworkError, TransientAPIError)),
    stop=stop_after_attempt(5),
    wait=wait_exponential_jitter(initial=0.5, max=20.0),
    reraise=True,
)
async def upsert_ticket(client: httpx.AsyncClient, payload: dict, idempotency_key: str) -> dict:
    resp = await client.post(
        "/v2/tickets",
        json=payload,
        headers={"Idempotency-Key": idempotency_key},
        timeout=httpx.Timeout(connect=5.0, read=15.0, write=10.0, pool=5.0),
    )
    if resp.status_code in {429, 500, 502, 503, 504}:
        raise TransientAPIError(f"Transient HTTP {resp.status_code}")
    resp.raise_for_status()
    return resp.json()
```

**Idempotency Rule:** Every sync job or webhook processor will eventually receive the same event twice. Design writes using deterministic natural keys (`source_system + external_id`) and SQL `INSERT ... ON CONFLICT DO UPDATE` so replaying a batch produces the exact same final state with zero duplicates.

## 5. Webhooks: Receiving, Validating Signatures, and Queuing

Webhook senders expect a `200 OK` response within 2–5 seconds. Never run slow LLM calls or multi-API enrichment inline inside the webhook HTTP handler. Instead:
1. Read raw request bytes and verify the **HMAC-SHA256 signature** using constant-time comparison (`hmac.compare_digest`).
2. Check timestamp freshness (e.g., reject events older than 5 minutes to prevent replay attacks).
3. Persist or enqueue the raw event ID idempotently, then acknowledge immediately (`202 Accepted`).

```python
import hashlib
import hmac
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException, Request

app = FastAPI(title="Enterprise Integration Bridge")

def verify_signature(raw_body: bytes, signature: str, secret: str) -> bool:
    expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(f"sha256={expected}", signature)

@app.post("/webhooks/crm", status_code=202)
async def receive_crm_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    x_signature_256: str = Header(...),
):
    raw_body = await request.body()
    if not verify_signature(raw_body, x_signature_256, settings.webhook_signing_secret.get_secret_value()):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    event = await request.json()
    background_tasks.add_task(process_crm_event, event)
    return {"accepted": True, "event_id": event.get("id")}
```

> **Production Check:** FastAPI `BackgroundTasks` works well for lightweight PoCs and non-critical notifications, but in-process tasks vanish on container restart. For production deployments, enqueue verified webhook payloads into SQS, Redis/Celery, or a Postgres outbox table.

## 6. Building Services with FastAPI

FastAPI is the FDE default for internal connectors, tool servers, and orchestration APIs because it gives you Pydantic validation, async concurrency, **dependency injection (`Depends`)**, and auto-generated **OpenAPI (`/docs`)** that client platform engineers can test immediately.

```python
from typing import Annotated
from fastapi import Depends, FastAPI

def get_crm_client() -> CRMClient:
    return CRMClient(base_url=str(settings.crm_base_url), token=settings.crm_client_secret.get_secret_value())

@app.get("/v1/accounts/{account_id}/summary", response_model=AccountSummary)
async def account_summary(
    account_id: str,
    crm: Annotated[CRMClient, Depends(get_crm_client)],
):
    return await crm.fetch_summary(account_id)
```

## 7. Working with Messy Enterprise Data

Client exports routinely mix ISO and US date formats, trailing whitespace, UTF-8 BOM headers, merged Excel cells, and inconsistent currency strings (`"$1,250.00"` vs `"1250"`). Build explicit, testable normalization functions using `pandas`:

```python
import pandas as pd

def normalize_client_orders(path: str) -> pd.DataFrame:
    df = pd.read_excel(path, sheet_name=0, dtype={"order_id": str})
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    df["order_id"] = df["order_id"].str.strip()
    df["amount"] = (
        df["amount"].astype(str).str.replace(r"[^0-9.\-]", "", regex=True).pipe(pd.to_numeric, errors="coerce")
    )
    df["created_at"] = pd.to_datetime(df["created_at"], utc=True, errors="coerce")
    return df.dropna(subset=["order_id", "amount"]).drop_duplicates(subset=["order_id"], keep="last")
```

## 8. Scripting, Structured Logging & Testing

- **CLI & Scheduled Scripts:** Use `typer` or `argparse` with `--dry-run`, `--since`, and `--limit` flags so operators can safely backfill or test against production APIs without surprises.
- **Structured Logging (`structlog`):** Emit JSON logs containing `correlation_id`, `customer_tenant`, `record_count`, and `duration_ms`—never log raw bearer tokens or PII.
- **Testing with `pytest` & `respx`:** Mock upstream HTTP calls deterministically and write **contract tests** that validate recorded real vendor JSON fixtures against your Pydantic schemas so upstream field renames fail loudly in CI.

```python
import httpx
import pytest
import respx

@pytest.mark.asyncio
@respx.mock
async def test_handles_rate_limit_and_pagination():
    route = respx.get("https://api.example.com/v1/items").mock(
        side_effect=[
            httpx.Response(429, headers={"Retry-After": "0.01"}),
            httpx.Response(200, json={"data": [{"id": "1"}], "next_cursor": None}),
        ]
    )
    async with httpx.AsyncClient(base_url="https://api.example.com") as client:
        items = [r async for r in iter_paginated_records(client, "/v1/items", "tok_test")]
    assert items == [{"id": "1"}]
    assert route.call_count == 2
```

## 9. AI-Assisted Development & Quick Demo UIs

Tools like **Claude Code, Cursor, and GitHub Copilot** dramatically compress FDE boilerplate—generating Pydantic models from 300-line JSON samples, writing `pytest` fixtures, or scaffolding FastAPI routes in minutes.

**Non-negotiable FDE Code Review Discipline for AI-Generated Code:**
1. Verify all timeouts, retry limits, and auth header handling—AI defaults frequently omit timeouts or catch overly broad `Exception` blocks silently.
2. Check for subtle concurrency bugs (blocking `requests.get()` inside an `async def` FastAPI endpoint starves the event loop).
3. Inspect SQL queries and shell commands for string-interpolation injection risks.

For rapid stakeholder feedback in Week 2, wrap your Python logic in **Streamlit** or **Gradio** (`< 80` lines of Python) so domain experts can upload real files, test edge cases live, and give concrete feedback before anyone builds a custom React frontend.

## Module 2 Readiness Checklist

- [ ] Can bootstrap a reproducible Python service with `uv`, pinned lockfiles, and Pydantic `BaseSettings`.
- [ ] Can write an async `httpx` connector handling cursor pagination, `429 Retry-After`, timeouts, and exponential backoff.
- [ ] Can verify webhook HMAC-SHA256 signatures safely and design idempotent upserts.
- [ ] Can normalize messy Excel/CSV/JSON client exports cleanly and cover external APIs with `pytest` + contract tests.
- [ ] Can ship a working Streamlit or Gradio prototype in under half a day while reviewing AI-assisted code rigorously.
