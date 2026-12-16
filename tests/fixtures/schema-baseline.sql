CREATE TABLE agreements (
  id                          TEXT PRIMARY KEY,
  quote_id                    TEXT NOT NULL UNIQUE,
  customer_id                 TEXT,
  version                     TEXT NOT NULL DEFAULT '1.0',
  customer_name               TEXT NOT NULL,
  property_address            TEXT NOT NULL,
  quote_number                TEXT NOT NULL,
  total_amount                INTEGER NOT NULL,
  scheduled_date              TEXT,
  deposit_required            INTEGER DEFAULT 0,
  deposit_paid                INTEGER DEFAULT 0,
  deposit_method              TEXT,
  deposit_paid_at             TEXT,
  scope_of_work               TEXT,
  included_items              TEXT,
  excluded_items              TEXT,
  cancellation_policy_accepted INTEGER DEFAULT 0,
  work_authorized             INTEGER DEFAULT 0,
  work_authorized_at          TEXT,
  before_photos               TEXT,
  customer_signature          TEXT,
  accepted_at                 TEXT,
  ip_address                  TEXT,
  device_info                 TEXT,
  status                      TEXT NOT NULL DEFAULT 'pending',
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT,
  FOREIGN KEY (quote_id) REFERENCES quotes(id)
);

CREATE TABLE audit_logs (
  id              TEXT PRIMARY KEY,
  entity_type     TEXT NOT NULL,
  entity_id       TEXT NOT NULL,
  action          TEXT NOT NULL,
  field_name      TEXT,
  old_value       TEXT,
  new_value       TEXT,
  changed_by      TEXT,
  ip_address      TEXT,
  created_at      TEXT NOT NULL
);

CREATE TABLE cancellation_acceptances (
  id                    TEXT PRIMARY KEY,
  quote_id              TEXT NOT NULL,
  client_name           TEXT NOT NULL,
  accepted_at           TEXT NOT NULL,
  ip_address            TEXT,
  device_info           TEXT,
  policy_version        TEXT NOT NULL,
  quote_amount          INTEGER NOT NULL,
  cancellation_percentage REAL NOT NULL,
  FOREIGN KEY (quote_id) REFERENCES quotes(id)
);

CREATE TABLE cancellation_events (
  id                  TEXT PRIMARY KEY,
  quote_id            TEXT NOT NULL,
  original_amount     INTEGER NOT NULL,
  flat_fee_30pct      REAL NOT NULL,
  actual_costs_total  REAL NOT NULL DEFAULT 0,
  selected_amount     REAL NOT NULL,
  selection_reason    TEXT,
  breakdown_json      TEXT,
  category            TEXT,
  reason              TEXT,
  status              TEXT NOT NULL DEFAULT 'pending',
  admin_override      INTEGER NOT NULL DEFAULT 0,
  admin_override_reason TEXT,
  admin_notes         TEXT,
  created_at          TEXT NOT NULL,
  created_by          TEXT,
  FOREIGN KEY (quote_id) REFERENCES quotes(id)
);

CREATE TABLE cancellation_invoices (
  id                    TEXT PRIMARY KEY,
  quote_id              TEXT NOT NULL,
  original_amount       INTEGER NOT NULL,
  fee_percentage        REAL NOT NULL,
  fee_amount            REAL NOT NULL,
  minimum_fee_applied   INTEGER NOT NULL DEFAULT 0,
  category              TEXT,
  reason                TEXT,
  status                TEXT NOT NULL DEFAULT 'pending',
  admin_override        INTEGER NOT NULL DEFAULT 0,
  admin_override_reason TEXT,
  admin_notes           TEXT,
  created_at            TEXT NOT NULL,
  created_by            TEXT,
  FOREIGN KEY (quote_id) REFERENCES quotes(id)
);

CREATE TABLE cancellation_policies (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  version         TEXT NOT NULL,
  default_percentage REAL NOT NULL DEFAULT 30.0,
  minimum_fee     INTEGER NOT NULL DEFAULT 50,
  policy_text     TEXT NOT NULL,
  categories_json TEXT NOT NULL DEFAULT '["customer-request","scheduling-conflict","no-show","work-started","other"]',
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL,
  created_by      TEXT NOT NULL DEFAULT 'system'
);

CREATE TABLE change_orders (
  id                TEXT PRIMARY KEY,
  quote_id          TEXT NOT NULL,
  customer_id       TEXT,
  original_amount   INTEGER NOT NULL,
  change_amount     INTEGER NOT NULL,
  new_total         INTEGER NOT NULL,
  description       TEXT,
  items_added       TEXT,
  approved          INTEGER NOT NULL DEFAULT 0,
  approved_at       TEXT,
  customer_signature TEXT,
  created_at        TEXT NOT NULL,
  FOREIGN KEY (quote_id) REFERENCES quotes(id)
);

CREATE TABLE customers (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  phone           TEXT NOT NULL,
  email           TEXT,
  address         TEXT,
  notes           TEXT,
  created_at      TEXT NOT NULL
);

CREATE TABLE d1_migrations(
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT UNIQUE,
		applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE expenses (
  id              TEXT PRIMARY KEY,
  quote_id        TEXT NOT NULL,
  category        TEXT NOT NULL,
  amount          REAL NOT NULL,
  description     TEXT,
  receipt_url     TEXT,
  created_at      TEXT NOT NULL,
  created_by      TEXT,
  FOREIGN KEY (quote_id) REFERENCES quotes(id)
);

CREATE TABLE job_status_history (
  id              TEXT PRIMARY KEY,
  quote_id        TEXT NOT NULL,
  customer_id     TEXT,
  from_status     TEXT,
  to_status       TEXT NOT NULL,
  changed_by      TEXT,
  reason          TEXT,
  metadata_json   TEXT,
  created_at      TEXT NOT NULL,
  FOREIGN KEY (quote_id) REFERENCES quotes(id)
);

CREATE TABLE labor_records (
  id              TEXT PRIMARY KEY,
  quote_id        TEXT NOT NULL,
  worker_name     TEXT,
  hours           REAL NOT NULL DEFAULT 0,
  hourly_rate     REAL DEFAULT 0,
  total_wage      REAL DEFAULT 0,
  work_date       TEXT,
  description     TEXT,
  created_at      TEXT NOT NULL,
  created_by      TEXT,
  FOREIGN KEY (quote_id) REFERENCES quotes(id)
);

CREATE TABLE price_feedback ( id TEXT PRIMARY KEY, quote_id TEXT NOT NULL, estimated_total INTEGER NOT NULL, actual_total INTEGER NOT NULL, description TEXT NOT NULL DEFAULT '', scope_type TEXT, item_count INTEGER DEFAULT 0, photo_count INTEGER DEFAULT 0, created_at TEXT NOT NULL );

CREATE TABLE quotes (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  client_address TEXT,
  description TEXT NOT NULL,
  photo_keys TEXT NOT NULL,
  vision_result TEXT,
  quote_amount INTEGER,
  quote_details TEXT,
  checker_verdict TEXT,
  checker_notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review',
  created_at TEXT NOT NULL,
  accepted_at TEXT,
  confirmed_at TEXT
, payment_method TEXT, phone_verified INTEGER DEFAULT 0, phone_otp_hash TEXT, phone_otp_attempts INTEGER DEFAULT 0, phone_otp_sent_at TEXT, phone_verified_at TEXT, verification_method TEXT, cancellation_status TEXT, cancelled_at TEXT, cancellation_invoice_id TEXT, scheduled_date TEXT, deposit_amount INTEGER DEFAULT 0, deposit_paid INTEGER DEFAULT 0, agreement_id TEXT, estimated_truckloads INTEGER DEFAULT 1, scope_uncertainty INTEGER DEFAULT 0, estimator_version TEXT);

CREATE INDEX idx_agreements_customer ON agreements(customer_id);

CREATE INDEX idx_agreements_quote ON agreements(quote_id);

CREATE INDEX idx_al_created ON audit_logs(created_at);

CREATE INDEX idx_al_entity ON audit_logs(entity_type, entity_id);

CREATE INDEX idx_cancel_accept_quote ON cancellation_acceptances(quote_id);

CREATE INDEX idx_cancel_inv_quote ON cancellation_invoices(quote_id);

CREATE INDEX idx_ce_quote ON cancellation_events(quote_id);

CREATE INDEX idx_co_quote ON change_orders(quote_id);

CREATE INDEX idx_customers_phone ON customers(phone);

CREATE INDEX idx_expenses_quote ON expenses(quote_id);

CREATE INDEX idx_jsh_created ON job_status_history(created_at);

CREATE INDEX idx_jsh_quote ON job_status_history(quote_id);

CREATE INDEX idx_labor_quote ON labor_records(quote_id);

CREATE INDEX idx_price_feedback_created ON price_feedback(created_at);

CREATE INDEX idx_price_feedback_quote ON price_feedback(quote_id);

CREATE INDEX idx_quotes_created ON quotes(created_at);

CREATE INDEX idx_quotes_status ON quotes(status);

CREATE INDEX idx_quotes_truckloads ON quotes(estimated_truckloads);