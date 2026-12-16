PRAGMA defer_foreign_keys = ON;
ALTER TABLE "price_feedback" ADD COLUMN "estimated_truckloads" INTEGER;
ALTER TABLE "price_feedback" ADD COLUMN "scope_uncertainty" INTEGER;
ALTER TABLE "price_feedback" ADD COLUMN "estimator_version" TEXT;
ALTER TABLE "price_feedback" ADD COLUMN "photo_mismatch" INTEGER;
ALTER TABLE "price_feedback" ADD COLUMN "unlisted_items_detected" INTEGER;
ALTER TABLE "price_feedback" ADD COLUMN "scope_areas" TEXT;
CREATE TABLE quote_owner_notifications (
  quote_id TEXT PRIMARY KEY REFERENCES quotes(id),
  status TEXT NOT NULL CHECK (status IN ('unconfigured', 'pending', 'attempting', 'accepted', 'failed')),
  created_at TEXT NOT NULL,
  attempted_at TEXT,
  accepted_at TEXT,
  provider_message_id TEXT,
  error_code TEXT
);
CREATE TABLE quote_owner_price_drafts (
  quote_id TEXT PRIMARY KEY REFERENCES quotes(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents BETWEEN 1 AND 10000000),
  included_work TEXT NOT NULL CHECK (length(trim(included_work)) BETWEEN 1 AND 2000),
  excluded_conditions TEXT NOT NULL DEFAULT '' CHECK (length(excluded_conditions) <= 2000),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  last_action_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE quote_photo_analyses (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL REFERENCES quotes(id),
  analysis_revision INTEGER NOT NULL CHECK (typeof(analysis_revision) = 'integer' AND analysis_revision >= 1),
  provider TEXT NOT NULL CHECK (length(trim(provider)) BETWEEN 1 AND 80),
  model TEXT NOT NULL CHECK (length(trim(model)) BETWEEN 1 AND 160),
  schema_version TEXT NOT NULL CHECK (schema_version = 'photo-analysis.v1'),
  analysis_version TEXT NOT NULL CHECK (length(trim(analysis_version)) BETWEEN 1 AND 160),
  input_digest TEXT NOT NULL CHECK (length(input_digest) = 64 AND input_digest NOT GLOB '*[^0-9a-f]*'),
  status TEXT NOT NULL CHECK (status IN ('processing', 'completed', 'failed')),
  result_json TEXT CHECK (result_json IS NULL OR (length(CAST(result_json AS BLOB)) <= 65536 AND json_valid(result_json) = 1)),
  error_code TEXT CHECK (error_code IS NULL OR length(trim(error_code)) BETWEEN 1 AND 80),
  created_at TEXT NOT NULL CHECK (julianday(created_at) IS NOT NULL),
  completed_at TEXT CHECK (completed_at IS NULL OR julianday(completed_at) IS NOT NULL), queue_job_id TEXT, attempt_id TEXT, lease_expires_at TEXT, lease_token TEXT,
  CHECK (
    (status = 'processing' AND result_json IS NULL AND error_code IS NULL AND completed_at IS NULL) OR
    (status = 'completed' AND result_json IS NOT NULL AND error_code IS NULL AND completed_at IS NOT NULL) OR
    (status = 'failed' AND result_json IS NULL AND error_code IS NOT NULL AND completed_at IS NOT NULL)
  ),
  UNIQUE (quote_id, input_digest),
  UNIQUE (quote_id, analysis_revision)
);
CREATE TABLE quote_rate_buckets (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE quote_reviewed_acceptances (
  id TEXT PRIMARY KEY,
  offer_id TEXT NOT NULL UNIQUE,
  quote_id TEXT NOT NULL UNIQUE REFERENCES quotes(id),
  source_draft_revision INTEGER NOT NULL CHECK (typeof(source_draft_revision) = 'integer' AND source_draft_revision >= 1),
  amount_cents INTEGER NOT NULL CHECK (typeof(amount_cents) = 'integer' AND amount_cents BETWEEN 1 AND 10000000),
  policy_version TEXT NOT NULL,
  snapshot_sha256 TEXT NOT NULL,
  offer_expires_at TEXT NOT NULL,
  consent_confirmed INTEGER NOT NULL CHECK (typeof(consent_confirmed) = 'integer' AND consent_confirmed = 1),
  consent_statement TEXT NOT NULL CHECK (length(trim(consent_statement)) BETWEEN 1 AND 500),
  accepted_at TEXT NOT NULL CHECK (julianday(accepted_at) IS NOT NULL),
  idempotency_sha256 TEXT NOT NULL UNIQUE CHECK (length(idempotency_sha256) = 64 AND idempotency_sha256 NOT GLOB '*[^0-9a-f]*'),
  ip_address TEXT CHECK (ip_address IS NULL OR length(ip_address) <= 64),
  device_info TEXT CHECK (device_info IS NULL OR length(device_info) <= 256),
  FOREIGN KEY (offer_id, quote_id, source_draft_revision, amount_cents, policy_version, snapshot_sha256, offer_expires_at)
    REFERENCES quote_reviewed_offers(id, quote_id, source_draft_revision, amount_cents, policy_version, snapshot_sha256, expires_at)
);
CREATE TABLE quote_reviewed_offers (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL REFERENCES quotes(id),
  source_draft_revision INTEGER NOT NULL CHECK (typeof(source_draft_revision) = 'integer' AND source_draft_revision >= 1),
  amount_cents INTEGER NOT NULL CHECK (typeof(amount_cents) = 'integer' AND amount_cents BETWEEN 1 AND 10000000),
  included_work TEXT NOT NULL CHECK (length(trim(included_work)) BETWEEN 1 AND 2000),
  excluded_conditions TEXT NOT NULL CHECK (length(excluded_conditions) <= 2000),
  policy_version TEXT NOT NULL CHECK (length(trim(policy_version)) BETWEEN 1 AND 64),
  policy_terms TEXT NOT NULL CHECK (length(trim(policy_terms)) BETWEEN 1 AND 20000),
  snapshot_sha256 TEXT NOT NULL CHECK (length(snapshot_sha256) = 64 AND snapshot_sha256 NOT GLOB '*[^0-9a-f]*'),
  credential_sha256 TEXT NOT NULL UNIQUE CHECK (length(credential_sha256) = 64 AND credential_sha256 NOT GLOB '*[^0-9a-f]*'),
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  is_current INTEGER NOT NULL DEFAULT 1 CHECK (typeof(is_current) = 'integer' AND is_current IN (0, 1)),
  revoked_at TEXT,
  revocation_reason TEXT,
  revocation_action_id TEXT UNIQUE,
  CHECK (julianday(issued_at) IS NOT NULL AND julianday(expires_at) IS NOT NULL AND julianday(expires_at) > julianday(issued_at)),
  CHECK ((is_current = 1 AND revoked_at IS NULL AND revocation_reason IS NULL AND revocation_action_id IS NULL) OR
         (is_current = 0 AND revoked_at IS NOT NULL AND julianday(revoked_at) IS NOT NULL AND
          revocation_reason IS NOT NULL AND length(trim(revocation_reason)) BETWEEN 1 AND 500 AND
          revocation_action_id IS NOT NULL)),
  UNIQUE (id, quote_id, source_draft_revision, amount_cents, policy_version, snapshot_sha256, expires_at)
);
CREATE TABLE quote_submission_requests (
  key_hash TEXT PRIMARY KEY,
  state TEXT NOT NULL CHECK (state IN ('processing', 'complete', 'failed')),
  quote_id TEXT,
  response_json TEXT,
  created_at TEXT NOT NULL
);
ALTER TABLE "quotes" ADD COLUMN "human_check_method" TEXT;
ALTER TABLE "quotes" ADD COLUMN "human_checked_at" TEXT;
ALTER TABLE "quotes" ADD COLUMN "estimate_expires_at" TEXT;
ALTER TABLE "quotes" ADD COLUMN "customer_access_hash" TEXT;
ALTER TABLE "quotes" ADD COLUMN "customer_requested_at" TEXT;
ALTER TABLE "quotes" ADD COLUMN "customer_request_id" TEXT;
ALTER TABLE "quotes" ADD COLUMN "owner_approved_at" TEXT;
ALTER TABLE "quotes" ADD COLUMN "submission_key_hash" TEXT;
CREATE TABLE reviewed_job_approvals (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL UNIQUE REFERENCES quotes(id),
  offer_id TEXT NOT NULL UNIQUE,
  acceptance_id TEXT NOT NULL UNIQUE,
  owner_action_id TEXT NOT NULL UNIQUE REFERENCES audit_logs(id),
  actor_kind TEXT NOT NULL CHECK (actor_kind = 'signed_owner_session'),
  approved_at TEXT NOT NULL CHECK (julianday(approved_at) IS NOT NULL AND substr(approved_at, -1) = 'Z'),
  FOREIGN KEY (acceptance_id, quote_id, offer_id)
    REFERENCES quote_reviewed_acceptances(id, quote_id, offer_id)
);
CREATE INDEX idx_quote_photo_analyses_processing_lease
  ON quote_photo_analyses(status, lease_expires_at);
CREATE UNIQUE INDEX idx_quote_photo_analyses_queue_job
  ON quote_photo_analyses(queue_job_id)
  WHERE queue_job_id IS NOT NULL;
CREATE INDEX idx_quote_photo_analyses_quote_created
  ON quote_photo_analyses(quote_id, created_at DESC);
CREATE UNIQUE INDEX idx_quote_reviewed_offers_one_current
  ON quote_reviewed_offers(quote_id) WHERE is_current = 1;
CREATE INDEX idx_quote_reviewed_offers_quote
  ON quote_reviewed_offers(quote_id, issued_at);
CREATE UNIQUE INDEX idx_quotes_submission_key ON quotes(submission_key_hash);
CREATE UNIQUE INDEX idx_reviewed_acceptance_approval_identity
  ON quote_reviewed_acceptances(id, quote_id, offer_id);
CREATE TRIGGER trg_quote_owner_draft_keep_issued_history
BEFORE DELETE ON quote_owner_price_drafts
WHEN EXISTS (SELECT 1 FROM quote_reviewed_offers WHERE quote_id = OLD.quote_id)
BEGIN SELECT RAISE(ABORT, 'draft with issued offer history cannot be deleted'); END;
CREATE TRIGGER trg_quote_owner_draft_no_edit_while_issued
BEFORE UPDATE ON quote_owner_price_drafts
WHEN EXISTS (SELECT 1 FROM quote_reviewed_offers WHERE quote_id = OLD.quote_id AND is_current = 1)
BEGIN SELECT RAISE(ABORT, 'revoke the current offer before revising its draft'); END;
CREATE TRIGGER trg_quote_reviewed_acceptance_eligible
BEFORE INSERT ON quote_reviewed_acceptances
WHEN NOT EXISTS (
  SELECT 1 FROM quote_reviewed_offers AS o JOIN quotes AS q ON q.id = o.quote_id
  WHERE o.id = NEW.offer_id AND o.quote_id = NEW.quote_id
    AND o.is_current = 1 AND o.revoked_at IS NULL
    AND julianday(o.expires_at) > julianday('now')
    AND julianday(NEW.accepted_at) >= julianday(o.issued_at)
    AND julianday(NEW.accepted_at) <= julianday('now', '+1 minute')
    AND q.status = 'pending_review' AND q.quote_amount IS NULL
    AND q.customer_request_id IS NULL AND q.owner_approved_at IS NULL
)
BEGIN SELECT RAISE(ABORT, 'offer is not currently acceptable'); END;
CREATE TRIGGER trg_quote_reviewed_acceptance_immutable
BEFORE UPDATE ON quote_reviewed_acceptances
BEGIN SELECT RAISE(ABORT, 'reviewed acceptance is immutable'); END;
CREATE TRIGGER trg_quote_reviewed_acceptance_no_delete
BEFORE DELETE ON quote_reviewed_acceptances
BEGIN SELECT RAISE(ABORT, 'reviewed acceptance history cannot be deleted'); END;
CREATE TRIGGER trg_quote_reviewed_offer_immutable
BEFORE UPDATE OF id, quote_id, source_draft_revision, amount_cents, included_work,
  excluded_conditions, policy_version, policy_terms, snapshot_sha256, credential_sha256,
  issued_at, expires_at ON quote_reviewed_offers
BEGIN SELECT RAISE(ABORT, 'issued offer snapshot is immutable'); END;
CREATE TRIGGER trg_quote_reviewed_offer_no_delete
BEFORE DELETE ON quote_reviewed_offers
BEGIN SELECT RAISE(ABORT, 'issued offer history cannot be deleted'); END;
CREATE TRIGGER trg_quote_reviewed_offer_revoke_only
BEFORE UPDATE OF is_current, revoked_at, revocation_reason, revocation_action_id ON quote_reviewed_offers
WHEN OLD.is_current <> 1 OR NEW.is_current <> 0 OR NEW.revoked_at IS NULL OR
     EXISTS (SELECT 1 FROM quote_reviewed_acceptances WHERE offer_id = OLD.id)
BEGIN SELECT RAISE(ABORT, 'offer can only be revoked once before acceptance'); END;
CREATE TRIGGER trg_quote_reviewed_offer_source
BEFORE INSERT ON quote_reviewed_offers
WHEN NOT EXISTS (
  SELECT 1 FROM quotes AS q JOIN quote_owner_price_drafts AS d ON d.quote_id = q.id
  WHERE q.id = NEW.quote_id AND q.status = 'pending_review' AND q.human_check_method = 'turnstile'
    AND q.quote_amount IS NULL AND q.customer_request_id IS NULL AND q.owner_approved_at IS NULL
    AND d.revision = NEW.source_draft_revision AND d.amount_cents = NEW.amount_cents
    AND d.included_work = NEW.included_work AND d.excluded_conditions = NEW.excluded_conditions
)
BEGIN SELECT RAISE(ABORT, 'issued offer requires the current eligible owner draft'); END;
CREATE TRIGGER trg_reviewed_job_approval_audit_immutable
BEFORE UPDATE ON audit_logs
WHEN EXISTS (SELECT 1 FROM reviewed_job_approvals WHERE owner_action_id = OLD.id)
BEGIN SELECT RAISE(ABORT, 'reviewed owner approval audit is immutable'); END;
CREATE TRIGGER trg_reviewed_job_approval_audit_no_delete
BEFORE DELETE ON audit_logs
WHEN EXISTS (SELECT 1 FROM reviewed_job_approvals WHERE owner_action_id = OLD.id)
BEGIN SELECT RAISE(ABORT, 'reviewed owner approval audit cannot be deleted'); END;
CREATE TRIGGER trg_reviewed_job_approval_eligible
BEFORE INSERT ON reviewed_job_approvals
WHEN NOT EXISTS (
  SELECT 1 FROM quotes AS q
    JOIN quote_reviewed_acceptances AS a ON a.quote_id = q.id
    JOIN quote_reviewed_offers AS o ON o.id = a.offer_id AND o.quote_id = q.id
  WHERE q.id = NEW.quote_id AND a.id = NEW.acceptance_id AND o.id = NEW.offer_id
    AND q.status = 'pending_review' AND q.human_check_method = 'turnstile'
    AND q.quote_amount IS NULL AND q.customer_request_id IS NULL AND q.owner_approved_at IS NULL
    AND o.is_current = 1 AND o.revoked_at IS NULL
    AND a.consent_confirmed = 1 AND julianday(a.accepted_at) <= julianday(o.expires_at)
    AND julianday(NEW.approved_at) >= julianday(a.accepted_at)
    AND julianday(NEW.approved_at) <= julianday('now', '+1 minute')
    AND EXISTS (SELECT 1 FROM audit_logs AS log
      WHERE log.id = NEW.owner_action_id AND log.entity_type = 'quote'
        AND log.entity_id = NEW.quote_id AND log.action = 'reviewed_job_approved'
        AND log.changed_by = 'owner_session' AND log.created_at = NEW.approved_at)
)
BEGIN SELECT RAISE(ABORT, 'reviewed owner approval requires current accepted offer'); END;
CREATE TRIGGER trg_reviewed_job_approval_immutable
BEFORE UPDATE ON reviewed_job_approvals
BEGIN SELECT RAISE(ABORT, 'reviewed owner approval is immutable'); END;
CREATE TRIGGER trg_reviewed_job_approval_no_delete
BEFORE DELETE ON reviewed_job_approvals
BEGIN SELECT RAISE(ABORT, 'reviewed owner approval cannot be deleted'); END;
