Almost every enterprise AI or operational software project fails or succeeds on its **data foundation**. Before a model can reason over customer accounts, supply-chain bottlenecks, or policy documents, an FDE must extract, join, reconcile, and govern data scattered across decades of enterprise systems.

## 1. The Enterprise Client Data Landscape

Inside a mid-to-large enterprise, truth is never stored in one clean database. Expect a patchwork of five categories:

| System Category | Typical Vendors / Tech | Access Pattern | Integration Reality |
| --- | --- | --- | --- |
| **CRM** | Salesforce, HubSpot, Dynamics 365 | REST / Bulk API 2.0 / SOQL | Heavy custom objects (`__c`), strict 24-hour API call quotas |
| **ERP & Finance** | SAP S/4HANA, NetSuite, Oracle Fusion | OData, RFC/BAPI, nightly SFTP dumps | Complex multi-table joins, strict change-control windows |
| **ITSM & Ticketing** | ServiceNow, Jira, Zendesk | REST Table API, webhooks | Deep comment threads, attachments, custom workflow states |
| **File Shares & Docs** | SharePoint, Google Drive, Box, S3 | Graph API, Drive API, S3 SDK | Nested folder permissions, duplicate drafts, scanned PDFs |
| **Legacy Databases** | Oracle, SQL Server, DB2, Postgres | Read-replica SQL, CDC (Debezium) | Undocumented schemas, missing foreign keys, brittle night windows |

## 2. Advanced SQL for FDEs

SQL is still the fastest diagnostic and transformation tool in an FDE's belt. You will regularly write queries to audit source data quality, reconcile record counts against finance reports, and build analytical marts.

### CTEs, Window Functions & Recursive Queries

```sql
-- Deduplicate raw CRM events using QUALIFY / ROW_NUMBER and compute 7-day rolling revenue
WITH ranked_events AS (
    SELECT
        order_id,
        account_id,
        event_ts,
        amount_usd,
        ROW_NUMBER() OVER (
            PARTITION BY order_id
            ORDER BY event_ts DESC, ingested_at DESC
        ) AS rn
    FROM raw_erp.order_events
    WHERE status = 'CONFIRMED'
),
latest_orders AS (
    SELECT order_id, account_id, DATE_TRUNC('day', event_ts) AS order_day, amount_usd
    FROM ranked_events
    WHERE rn = 1
)
SELECT
    account_id,
    order_day,
    SUM(amount_usd) AS daily_revenue,
    SUM(SUM(amount_usd)) OVER (
        PARTITION BY account_id
        ORDER BY order_day
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS rolling_7d_revenue
FROM latest_orders
GROUP BY 1, 2;
```

**Recursive CTEs** solve enterprise hierarchies—org charts, parent/child corporate accounts, and bill-of-materials trees—without pulling millions of rows into Python:

```sql
WITH RECURSIVE account_hierarchy AS (
    SELECT account_id, parent_account_id, account_name, 0 AS depth
    FROM dim_accounts
    WHERE parent_account_id IS NULL
    UNION ALL
    SELECT child.account_id, child.parent_account_id, child.account_name, parent.depth + 1
    FROM dim_accounts child
    JOIN account_hierarchy parent ON child.parent_account_id = parent.account_id
    WHERE parent.depth < 10
)
SELECT * FROM account_hierarchy;
```

### Reading `EXPLAIN ANALYZE` Plans

Before running a heavy query against a client's shared database, always inspect `EXPLAIN (ANALYZE, BUFFERS)`:
- Watch for **`Seq Scan`** on multi-million-row tables where a composite index on `(tenant_id, updated_at)` is missing.
- Look for large gaps between **estimated rows** and **actual rows** (stale statistics—run `ANALYZE` or rewrite non-SARGable predicates like `WHERE YEAR(created_at) = 2026` into `WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01'`).
- Watch for **External Merge Disk Sorts** or spilling hash joins that indicate missing filters or undersized `work_mem`.

## 3. OLTP vs. OLAP, Warehouses & Lakehouses

| Dimension | OLTP (Postgres, MySQL, Oracle) | Cloud Data Warehouse (Snowflake, BigQuery, Redshift) | Lakehouse (Databricks / Delta / Iceberg) |
| --- | --- | --- | --- |
| **Workload** | High-concurrency point reads/writes | Large-scale SQL analytics & BI | Unified SQL analytics, ML, unstructured & streaming |
| **Storage Layout** | Row-oriented | Columnar, compressed | Open columnar files (Parquet) + transaction log |
| **Compute Scaling** | Vertical + read replicas | Decoupled elastic SQL compute | Distributed Spark/Photon/Trino clusters |
| **FDE Rule** | Never run heavy analytics on primary OLTP | Preferred target for ELT & semantic metrics | Preferred when combining raw files, ML, and SQL |

## 4. ETL vs. ELT & Batch vs. Streaming

:::diagram{id="enterprise-data-pipeline"}:::

- **ETL (Extract → Transform → Load):** Transform in transit before writing. Still used when PII must be masked or dropped *before* landing in an analytics environment.
- **ELT (Extract → Load → Transform):** Land raw immutable data into a warehouse or lakehouse first, then transform in-place with SQL (`dbt`). Dominant modern pattern because raw history is preserved for re-processing when business logic changes.
- **Batch vs. Streaming:** Default to **incremental micro-batch (every 15 min to hourly)** unless a real operational workflow genuinely demands sub-second latency (e.g., fraud blocking, live logistics alerts). Streaming adds significant operational complexity—do not pay that tax without a business KPI requiring it.

## 5. Transformations with `dbt`

**dbt (data build tool)** brings software engineering discipline—version control, modular SQL, dependency graphs (`ref`), automated data tests, and lineage documentation—to analytics transformations.

```sql
-- models/marts/fct_net_revenue.sql
{{ config(materialized='incremental', unique_key='order_id') }}

WITH orders AS (
    SELECT * FROM {{ source('raw_erp', 'orders') }}
    {% if is_incremental() %}
    WHERE updated_at > (SELECT MAX(updated_at) FROM {{ this }})
    {% endif %}
),
customers AS (
    SELECT * FROM {{ ref('stg_crm__accounts') }}
)
SELECT
    o.order_id,
    o.account_id,
    c.segment,
    o.gross_amount - o.discount_amount AS net_revenue_usd,
    o.updated_at
FROM orders o
LEFT JOIN customers c ON o.account_id = c.account_id
```

```yaml
# models/marts/schema.yml (run `dbt test` and `dbt docs generate` for lineage)
sources:
  - name: raw_erp
    tables:
      - name: orders
models:
  - name: fct_net_revenue
    description: "Canonical daily net revenue reconciled with Finance GL."
    columns:
      - name: order_id
        tests: [not_null, unique]
      - name: segment
        tests:
          - accepted_values:
              values: ['Enterprise', 'Mid-Market', 'SMB']
```

## 6. Orchestration with Apache Airflow

Airflow models pipelines as **DAGs (Directed Acyclic Graphs)** of idempotent tasks with explicit retries, SLAs, backfill support, and dependency ordering.

```python
from datetime import datetime, timedelta
from airflow.decorators import dag, task

@dag(
    dag_id="salesforce_to_warehouse_hourly",
    schedule="0 * * * *",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    default_args={"retries": 3, "retry_delay": timedelta(minutes=5)},
)
def salesforce_sync():
    @task
    def extract_incremental(data_interval_start=None, data_interval_end=None):
        return pull_sf_delta(start=data_interval_start, end=data_interval_end)

    @task
    def load_raw(batch_uri: str):
        copy_into_warehouse(batch_uri)

    @task
    def run_dbt_models():
        trigger_dbt_build(select="tag:salesforce+")

    load_raw(extract_incremental()) >> run_dbt_models()

salesforce_sync()
```

## 7. Event Streaming & Kafka Basics (with CDC)

When clients need near-real-time synchronization across services without polling production databases aggressively, **Apache Kafka** + **Change Data Capture (CDC)** is the enterprise standard:

- **Topics & Partitions:** Append-only distributed logs partitioned by a key (e.g., `account_id`) to preserve ordering per entity while scaling horizontally.
- **Producers & Consumer Groups:** Producers publish events; consumer groups share partitions so multiple workers scale read throughput while tracking offsets independently.
- **Change Data Capture (Debezium):** Tails the source database's write-ahead log (WAL / binlog) and streams every `INSERT`, `UPDATE`, and `DELETE` as a Kafka event—eliminating heavy polling queries on production OLTP databases.

## 8. Data Quality, Semantic Layer & Incremental Loading

### Four Pillars of Enterprise Data Quality

1. **Schema Checks:** Alert or quarantine when upstream columns vanish or types mutate.
2. **Completeness & Uniqueness:** Null-rate thresholds and primary-key duplicate checks on every pipeline run.
3. **Freshness SLOs:** Monitor `MAX(updated_at)` vs. current time; alert before executives notice stale dashboards.
4. **Reconciliation:** Compare row counts and monetary sums (`SUM(amount)`) between source ERP and target warehouse—a 0.5% drift breaks executive trust immediately.

### The Semantic Layer: Making "Revenue" Mean One Thing Everywhere

In most enterprises, Sales defines "revenue" as booked ARR, Finance defines it as recognized GAAP revenue, and Support counts gross invoice totals. A **semantic layer** (dbt Semantic Layer, Cube, LookML) codifies canonical metric formulas, grain, and filters in one versioned place—so BI dashboards, SQL analysts, and Text-to-SQL AI agents all compute the exact same number.

### Parallel Processing & Incremental Loading Patterns

Avoid full-table reloads as tables grow past millions of rows. Use **high-watermark incremental loads** (`updated_at > last_watermark` with a small lookback buffer to catch late-arriving records), **partition pruning** (by `event_date`), and bounded parallel worker pools respecting upstream connection limits.

## Module 3 Readiness Checklist

- [ ] Can map a client's CRM, ERP, ticketing, and file repositories into a clean ingestion architecture.
- [ ] Can write window functions, deduplication CTEs, and recursive queries, and diagnose slow queries with `EXPLAIN ANALYZE`.
- [ ] Can explain OLTP vs. OLAP, ETL vs. ELT, and when incremental batch beats Kafka streaming.
- [ ] Can build an incremental `dbt` model with schema tests and orchestrate it via an Airflow DAG.
- [ ] Can implement the four data quality checks and explain why a semantic layer is essential for enterprise AI accuracy.
