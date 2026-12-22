-- OPTIONAL TEMPLATE FOR THE RELYING APPLICATION'S OWN DATABASE, NOT AUTH'S.
-- Review/adapt to the application's migration/role conventions. No identity data.
BEGIN;
CREATE SCHEMA netgarage_consumer;
REVOKE ALL ON SCHEMA netgarage_consumer FROM PUBLIC;
CREATE TABLE netgarage_consumer.inbox (
 issuer text NOT NULL, event_id uuid NOT NULL, received_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(issuer,event_id)
);
CREATE INDEX ON netgarage_consumer.inbox(received_at);
CREATE TABLE netgarage_consumer.reconciliation (
 issuer text NOT NULL, company_id uuid NOT NULL, required_version bigint NOT NULL, checked_version bigint NOT NULL DEFAULT 0,
 checked_at timestamptz, PRIMARY KEY(issuer,company_id)
);
ALTER TABLE netgarage_consumer.inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE netgarage_consumer.reconciliation ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA netgarage_consumer FROM PUBLIC;
-- Grant only the relying application's trusted server role and add matching RLS
-- policies there. Do not grant browser/API roles. Never connect to Auth's database.
-- Atomically apply an authoritative snapshot to app-owned permissions and update
-- checked_version/checked_at; do not copy required_version into checked_version.
-- Keep failed/gap reconciliation pending. Recheck no later than 60 seconds.
-- After verification, prune inbox receipts older than 35 days in a bounded job;
-- preserve reconciliation state until the application has safely reconciled it.
COMMIT;
