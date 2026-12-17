Retrieval-Augmented Generation (RAG) is the workhorse of enterprise AI. Yet while a naive weekend RAG demo takes 30 lines of code, an **enterprise RAG system** that handles complex tables, respects user-level SSO permissions, stays fresh when policies change, and cites exact clauses without hallucinating is a serious systems engineering problem.

## 1. LLM Fundamentals for FDEs

- **Tokens & Context Windows:** Roughly `1 token ≈ 0.75 English words` (and far more tokens for dense JSON, SQL, or non-Latin scripts). Even with 128k–1M token windows, stuffing irrelevant pages degrades reasoning ("lost in the middle"), increases Time-to-First-Token (TTFT), and multiplies inference cost.
- **Embeddings:** Dense numerical vectors (e.g., `1024`–`3072` dimensions) capturing semantic meaning. Always store the `embedding_model_version` alongside vectors—switching embedding models requires re-indexing the corpus.
- **Model Selection:** Match the model to the cognitive task. Use fast, lower-cost models for query rewriting, metadata tagging, and entity extraction; reserve frontier reasoning models for complex synthesis across conflicting policy documents.

## 2. Document Ingestion: Where Most RAG Systems Silently Fail

Garbage-in guarantees hallucination-out. Enterprise knowledge lives in multi-column PDFs, nested financial tables, scanned fax images, messy HTML wikis, and `.docx`/`.pptx` decks.

- **Layout-Aware PDF & Table Parsing:** Simple text extraction (`pypdf`) shreds two-column layouts and collapses tables into unreadable gibberish. Use layout-aware parsers (Docling, Unstructured, Azure Document Intelligence, AWS Textract) that emit **clean Markdown tables** preserving row/column headers.
- **Scanned Documents (OCR):** Detect image-only pages automatically and route through high-accuracy OCR or vision-language parsing.
- **Cleaning & Rich Metadata Attachment:** Strip repeated page headers/footers and watermarks. Attach structured metadata to *every* chunk: `doc_id`, `source_url`, `title`, `section_heading`, `effective_date`, `version`, `department`, and `allowed_groups`.

## 3. Chunking Strategies

| Strategy | How It Works | Strengths | Failure Mode |
| --- | --- | --- | --- |
| **Fixed-Size** | Split every `N` tokens with `M` overlap | Predictable size, trivial to build | Slices mid-sentence and breaks tables |
| **Recursive Character** | Split along `\n\n`, `\n`, `. `, space hierarchically | Good general baseline for prose | Ignores logical section boundaries |
| **Structure-Aware** | Split along Markdown headings, HTML DOM, or legal clauses | Preserves complete clauses & tables | Requires clean upstream parsing |
| **Semantic / Parent-Child** | Embed small child chunks for retrieval, pass larger parent section to LLM | High retrieval precision + rich synthesis context | Slightly higher index storage |

> **Field Note:** For enterprise policies and technical manuals, **Structure-Aware + Parent-Child chunking** (prepend the document title and section breadcrumb to each chunk before embedding) routinely lifts Recall@5 by `15–25%` over naive fixed-size splitting.

## 4. Choosing a Vector Database

| Vector Store | Best Fit for FDEs | Strengths | Trade-offs |
| --- | --- | --- | --- |
| **pgvector (PostgreSQL)** | Default for 80% of client deployments | Already approved by InfoSec, transactional ACID joins with ACLs & metadata | Needs tuning (`HNSW` index, `halfvec`) above tens of millions of vectors |
| **Pinecone** | Managed SaaS scale without infra ops | Serverless scaling, strong metadata filtering, namespaces | External SaaS vendor review required |
| **Weaviate / Qdrant** | Dedicated hybrid search (BM25 + dense + sparse) | Rich built-in hybrid fusion & payload filtering | Additional stateful cluster to operate in BYOC |
| **Chroma** | Local prototyping & lightweight unit tests | Zero-config Python embeddable store | Not suited for high-concurrency enterprise prod |

## 5. End-to-End Enterprise RAG Pipeline

:::diagram{id="rag-enterprise-pipeline"}:::

1. **Ingest & Normalize:** Parse documents, extract tables, attach ACL and version metadata.
2. **Embed & Index:** Write both dense vectors (semantic) and lexical tokens (BM25/tsvector).
3. **Retrieve (Hybrid + ACL Pre-Filter):** Run dense + BM25 search strictly pre-filtered by the caller's verified SSO groups.
4. **Re-Rank:** Pass top `30–50` candidates through a cross-encoder reranker (Cohere Rerank, BGE-Reranker) to select the sharpest top `5–8` chunks.
5. **Assemble Context:** Order chunks cleanly with explicit `[doc_id | page | section]` citation anchors.
6. **Generate with Strict Citations:** Instruct the LLM to answer *only* from supplied context, cite inline markers, and refuse gracefully when evidence is missing.

## 6. Advanced RAG & Access-Controlled Retrieval

### Hybrid Search (BM25 + Vectors), Query Rewriting & Multi-Hop

Dense embeddings excel at paraphrased intent (*"parental leave rules"*) but miss exact identifiers (*"Error Code ERR-4912"*, *"SKU-884-B"*, *"Clause 14.2(b)"*). **Hybrid Search** fuses BM25 lexical scores with vector cosine similarity using **Reciprocal Rank Fusion (RRF)**.

- **Query Rewriting / Expansion:** Expand conversational follow-ups (*"What about for contractors?"*) into standalone queries using recent conversation history before hitting the index.
- **Multi-Hop Retrieval:** When a question spans multiple documents (*"Compare our Q3 EU SLA with the Acme Corp addendum"*), decompose into sub-queries, retrieve independently, and synthesize.

### Permission-Aware Retrieval (Never Post-Filter Leaks!)

Enterprise RAG must enforce document ACLs **inside the database query filter before top-K selection**—never retrieve 10 documents and drop 8 afterward, or the user gets empty/degraded results and risks cache leaks.

```sql
-- Pre-filtered Hybrid Search with SSO Group ACL enforcement in PostgreSQL (pgvector)
WITH semantic AS (
    SELECT chunk_id, ROW_NUMBER() OVER (ORDER BY embedding <=> $1::vector) AS r_vec
    FROM kb_chunks
    WHERE tenant_id = $2
      AND allowed_groups && $3::text[]   -- Mandatory SSO group overlap filter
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
```

## 7. Keeping the Index Fresh & Structured Data (Text-to-SQL)

- **Incremental Re-Indexing & Deletions:** Track `source_etag` or `content_sha256` per document. On webhook or delta crawl: skip unchanged files, atomically replace chunks for modified files, and **hard-delete** chunks when a source document is removed or archived. Maintain `is_latest_version` flags so superseded policies never contradict current ones.
- **Structured Data Retrieval (Text-to-SQL):** Never stuff 50,000 CSV rows into a vector database. Give the system a **read-only SQL tool** backed by curated semantic views, few-shot query examples, and strict SQL AST validation (only `SELECT`, bounded `LIMIT`, read-only DB role). Combine SQL metrics with unstructured RAG policy citations into a unified answer.

## 8. Diagnosing Common RAG Failures

| Symptom | Root Cause | Engineering Fix |
| --- | --- | --- |
| **Irrelevant Retrieval** | Poor chunk boundaries, missing exact-keyword matching, vague query | Switch to hybrid BM25 + vector + cross-encoder reranker + query rewrite |
| **Hallucinated Facts** | Weak grounding prompt or missing refusal path when context is empty | Add strict citation schema, confidence threshold, and explicit `"Insufficient evidence"` fallback |
| **Stale / Contradictory Answers** | Old SOP versions still indexed alongside new revisions | Track document hashes, enforce soft/hard deletes, filter `is_latest_version = TRUE` |
| **Broken Table Answers** | Naive PDF parser stripped column headers | Re-ingest with layout-aware Markdown table extraction + parent-section context |

## Module 6 Readiness Checklist

- [ ] Can build a layout-aware ingestion pipeline preserving tables, section breadcrumbs, and ACL metadata.
- [ ] Can compare fixed, recursive, structure-aware, and parent-child chunking and pick the right vector store.
- [ ] Can implement pre-filtered hybrid search (BM25 + pgvector + RRF + reranking) respecting SSO groups.
- [ ] Can architect incremental re-indexing, hard deletions, and versioned document control.
- [ ] Can combine safe read-only Text-to-SQL with unstructured document RAG and debug hallucination vs. retrieval failures systematically.
