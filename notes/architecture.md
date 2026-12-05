# Studio / Relay: production architecture (proposal)

The public preview is static and memory-only. This is the design for when real users connect real accounts.

## 1. OLTP: one Postgres, many tenants
- **Postgres 16** (managed: Neon / RDS / Cloud SQL). Every row carries `tenant_id`; Row-Level Security on every table:
  `CREATE POLICY t_iso ON messages USING (tenant_id = current_setting('app.tenant')::uuid);` The API sets `app.tenant` per request from the session, never from the client.
- Core tables: `tenants`, `members(role)`, `profiles(kind: person|company|team, jsonb facts, source refs)`, `connections(provider, scopes[], token_ref)`,
  `threads`, `messages`, `tickets_cache`, `drafts(status: draft|approved|sent, used_facts[])`, `approvals(first_by, second_by)`, `audit_log` (append-only, hash-chained per tenant), `jobs`, `applications`.
- **Encryption:** message bodies, drafts and profile private fields are envelope-encrypted per tenant (KMS data key per tenant, AES-256-GCM in the app). OAuth tokens live in a secrets manager; Postgres holds only a reference. TLS everywhere. This is encryption at rest and in transit, not end-to-end.
- **Redaction before storage and before any model call:** card numbers (Luhn), CVV, OTPs, passwords, API keys, IBAN, CNIC are masked at ingest; the raw value is never written.
- Writes to outside apps (Jira, Gmail, Slack...) only happen from an `approvals` row; a worker executes it with the narrowest scope and logs the provider's response id.

## 2. CDC → warehouse (when clients grow)
- **Debezium** (Postgres logical replication, `pgoutput`) → **Kafka** (one topic per table, keyed by primary key, Avro + Schema Registry) → **ClickHouse** via Kafka engine tables + materialized views into `ReplacingMergeTree(version)` tables partitioned by day.
- **Dedup:** a daily **D-1 job** rewrites yesterday's partition (`INSERT ... SELECT ... LIMIT 1 BY id ORDER BY version DESC` into a fresh partition, then `REPLACE PARTITION`). No `FINAL` in dashboards; today's partition is read with `argMax` where it matters.
- Tenant isolation in the warehouse: `tenant_id` is the first ORDER BY key; row policies per tenant role; Insights queries always filter by tenant.
- PII stays encrypted or tokenised in the warehouse; Insights only needs counts, timings and ids.

## 3. Insights served from the warehouse
Waiting-longest, recurring issues, promise slippage, best contact time, where-time-goes, outreach win patterns, sprint risk: all are daily rollups over `messages`, `drafts`, `tickets_cache`, `calendar_events`, built by the same D-1 job.

## 4. Phases and rough monthly cost
| Phase | Users | Stack | ~Cost / month |
|---|---|---|---|
| 0 (now) | preview | GitHub Pages, static, memory-only | $0 |
| 1 | first 50 | 1 API container (Fly/Render), managed Postgres, KMS, LLM API with per-tenant caps | $60–150 + model usage |
| 2 | 50–1,000 | +queue workers, Redis, object storage for attachments, read replica | $300–800 + model usage |
| 3 | 1,000+ | +Debezium/Kafka (managed, e.g. Confluent/Redpanda), ClickHouse Cloud, D-1 dedup job | $1.5k–4k + model usage |

## 5. What a live model adds
The preview uses fixed rules. With a model: free-form ticket matching beyond the synonym list, better plain-language rewrites, summarising long threads and attachments, and multilingual replies (Urdu/Roman Urdu). Every model output still goes through redaction, shows its sources and waits for approval.
