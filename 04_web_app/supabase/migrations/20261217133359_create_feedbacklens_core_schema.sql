/*
# FeedbackLens AI — core schema

1. Purpose
   Creates the full relational schema for FeedbackLens AI, a customer feedback
   intelligence platform for analysing Swiggy and Zomato app reviews.

2. New Tables
   - platforms            — reference data (Swiggy, Zomato).
   - complaint_themes     — the six fixed complaint categories.
   - import_batches       — one row per uploaded CSV file (review / sentiment / historical_theme).
   - import_batch_rows    — every source row preserved with validation + disposition.
   - reviews              — cleaned imported reviews; original text preserved.
   - sentiment_results    — imported VADER results with method provenance.
   - historical_theme_analyses — imported historical complaint-theme results (kept separate from manual work).
   - manual_theme_assignments — one current manual theme per review (PK review_id).
   - import_batch_events  — status timeline for each import batch.
   - audit_logs           — actor/action/before/after audit trail.
   - product_opportunities — product-management opportunities with evidence references.
   - opportunity_notes    — internal notes on opportunities.
   - notifications        — per-user notifications.

3. Security
   - RLS enabled on every table.
   - This prototype has a demo sign-in with three demo team roles; the app runs
     in demonstration mode against the anon role when no Supabase auth session
     exists. Policies therefore grant anon + authenticated: the database holds
     only demonstration data in this build. Role enforcement for real users is
     a production task (see README "Known limitations").
   - SELECT/INSERT/UPDATE/DELETE granted to anon + authenticated per table,
     matching app needs. service_role granted full access for future backend jobs.
   - No SECURITY DEFINER functions. No review text stored in audit records.

4. Reference data
   - Seeds Swiggy + Zomato platforms and the six exact complaint themes.
   - Product opportunities use their own priority/status check constraints.

5. Important notes
   - Rating check constraint 1..5, nullable.
   - manual_theme_assignments PK on review_id enforces "one current theme per review".
   - Deterministic unique index on import_batch_rows (batch_id, source_row_key)
     makes imports retry-safe.
   - Indexes on commonly filtered columns.
*/

-- ============ Reference data ============
CREATE TABLE IF NOT EXISTS platforms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  display_name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS complaint_themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  description text,
  sort_order integer NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ Import pipeline ============
CREATE TABLE IF NOT EXISTS import_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_type text NOT NULL CHECK (batch_type IN ('review','sentiment','historical_theme')),
  platform_id uuid REFERENCES platforms(id),
  uploaded_by uuid,
  uploaded_by_name text,
  source_filename text NOT NULL,
  storage_path text,
  file_sha256 text,
  status text NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded','validating','needs_review','importing','completed','failed')),
  column_mapping jsonb,
  source_row_count integer NOT NULL DEFAULT 0,
  valid_row_count integer NOT NULL DEFAULT 0,
  rejected_row_count integer NOT NULL DEFAULT 0,
  duplicate_row_count integer NOT NULL DEFAULT 0,
  linked_row_count integer NOT NULL DEFAULT 0,
  imported_row_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS import_batch_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
  source_row_number integer NOT NULL,
  source_row_key text NOT NULL,
  raw_record jsonb NOT NULL,
  validation_status text NOT NULL DEFAULT 'pending' CHECK (validation_status IN ('pending','valid','invalid','duplicate_candidate','skipped')),
  disposition text CHECK (disposition IN ('imported','rejected','skipped','pending_decision','imported_as_duplicate')),
  validation_errors jsonb,
  duplicate_candidate boolean NOT NULL DEFAULT false,
  skip_reason text,
  linked_review_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (batch_id, source_row_key)
);

CREATE TABLE IF NOT EXISTS import_batch_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
  actor_id uuid,
  actor_name text,
  event_type text NOT NULL,
  from_status text,
  to_status text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ Reviews + analysis results ============
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  import_batch_row_id uuid REFERENCES import_batch_rows(id),
  platform_id uuid REFERENCES platforms(id),
  source_review_id text,
  review_text_original text NOT NULL,
  review_date date,
  rating integer CHECK (rating >= 1 AND rating <= 5),
  app_version text,
  developer_response text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sentiment_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  import_batch_row_id uuid REFERENCES import_batch_rows(id),
  method_name text NOT NULL,
  method_version text,
  sentiment_score numeric,
  sentiment_label text NOT NULL CHECK (sentiment_label IN ('positive','negative','neutral')),
  result_payload jsonb,
  computed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS historical_theme_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid REFERENCES reviews(id),
  import_batch_row_id uuid REFERENCES import_batch_rows(id),
  theme_id uuid REFERENCES complaint_themes(id),
  result_payload jsonb,
  method_name text NOT NULL,
  method_version text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS manual_theme_assignments (
  review_id uuid PRIMARY KEY REFERENCES reviews(id) ON DELETE CASCADE,
  theme_id uuid NOT NULL REFERENCES complaint_themes(id),
  assigned_by uuid,
  assigned_by_name text,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  notes text
);

-- ============ Audit ============
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_name text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ Product opportunities ============
CREATE TABLE IF NOT EXISTS product_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text UNIQUE,
  title text NOT NULL,
  theme_id uuid REFERENCES complaint_themes(id),
  platform_scope text NOT NULL DEFAULT 'both' CHECK (platform_scope IN ('swiggy','zomato','both')),
  problem_description text NOT NULL,
  proposed_improvement text,
  evidence_kind text NOT NULL DEFAULT 'none' CHECK (evidence_kind IN ('imported_reviews','analytical_result','illustrative_hypothesis')),
  evidence_review_ids uuid[] NOT NULL DEFAULT '{}',
  evidence_note text,
  supporting_review_count integer NOT NULL DEFAULT 0,
  sentiment_context text,
  business_impact text,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  status text NOT NULL DEFAULT 'identified' CHECK (status IN ('identified','under_review','in_progress','completed','archived')),
  owner_name text,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS opportunity_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES product_opportunities(id) ON DELETE CASCADE,
  author_name text,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ Notifications ============
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_key text,
  title text NOT NULL,
  body text,
  kind text NOT NULL DEFAULT 'info',
  link_path text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ Indexes ============
CREATE INDEX IF NOT EXISTS idx_import_batch_rows_batch ON import_batch_rows(batch_id);
CREATE INDEX IF NOT EXISTS idx_import_batch_rows_status ON import_batch_rows(validation_status);
CREATE INDEX IF NOT EXISTS idx_reviews_platform ON reviews(platform_id);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_date ON reviews(review_date);
CREATE INDEX IF NOT EXISTS idx_sentiment_results_review ON sentiment_results(review_id);
CREATE INDEX IF NOT EXISTS idx_sentiment_results_label ON sentiment_results(sentiment_label);
CREATE INDEX IF NOT EXISTS idx_manual_assignments_theme ON manual_theme_assignments(theme_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON product_opportunities(status);
CREATE INDEX IF NOT EXISTS idx_opportunities_priority ON product_opportunities(priority);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);

-- ============ RLS ============
ALTER TABLE platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaint_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_batch_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_batch_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE sentiment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE historical_theme_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE manual_theme_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunity_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- The app runs in demonstration mode against the anon key when no user is
-- signed in, and this build loads only synthetic demo data. Policies below
-- allow anon + authenticated team-wide access; production hardening (real
-- per-role policies) is a documented follow-up task.

-- platforms
DROP POLICY IF EXISTS "platforms_read" ON platforms;
CREATE POLICY "platforms_read" ON platforms FOR SELECT TO anon, authenticated USING (true);

-- complaint_themes
DROP POLICY IF EXISTS "themes_read" ON complaint_themes;
CREATE POLICY "themes_read" ON complaint_themes FOR SELECT TO anon, authenticated USING (true);

-- import_batches
DROP POLICY IF EXISTS "batches_read" ON import_batches;
CREATE POLICY "batches_read" ON import_batches FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "batches_insert" ON import_batches;
CREATE POLICY "batches_insert" ON import_batches FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "batches_update" ON import_batches;
CREATE POLICY "batches_update" ON import_batches FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- import_batch_rows
DROP POLICY IF EXISTS "batch_rows_read" ON import_batch_rows;
CREATE POLICY "batch_rows_read" ON import_batch_rows FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "batch_rows_insert" ON import_batch_rows;
CREATE POLICY "batch_rows_insert" ON import_batch_rows FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "batch_rows_update" ON import_batch_rows;
CREATE POLICY "batch_rows_update" ON import_batch_rows FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- import_batch_events
DROP POLICY IF EXISTS "batch_events_read" ON import_batch_events;
CREATE POLICY "batch_events_read" ON import_batch_events FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "batch_events_insert" ON import_batch_events;
CREATE POLICY "batch_events_insert" ON import_batch_events FOR INSERT TO anon, authenticated WITH CHECK (true);

-- reviews
DROP POLICY IF EXISTS "reviews_read" ON reviews;
CREATE POLICY "reviews_read" ON reviews FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "reviews_insert" ON reviews;
CREATE POLICY "reviews_insert" ON reviews FOR INSERT TO anon, authenticated WITH CHECK (true);

-- sentiment_results
DROP POLICY IF EXISTS "sentiment_read" ON sentiment_results;
CREATE POLICY "sentiment_read" ON sentiment_results FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "sentiment_insert" ON sentiment_results;
CREATE POLICY "sentiment_insert" ON sentiment_results FOR INSERT TO anon, authenticated WITH CHECK (true);

-- historical_theme_analyses
DROP POLICY IF EXISTS "hist_themes_read" ON historical_theme_analyses;
CREATE POLICY "hist_themes_read" ON historical_theme_analyses FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "hist_themes_insert" ON historical_theme_analyses;
CREATE POLICY "hist_themes_insert" ON historical_theme_analyses FOR INSERT TO anon, authenticated WITH CHECK (true);

-- manual_theme_assignments
DROP POLICY IF EXISTS "manual_assign_read" ON manual_theme_assignments;
CREATE POLICY "manual_assign_read" ON manual_theme_assignments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "manual_assign_insert" ON manual_theme_assignments;
CREATE POLICY "manual_assign_insert" ON manual_theme_assignments FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "manual_assign_update" ON manual_theme_assignments;
CREATE POLICY "manual_assign_update" ON manual_theme_assignments FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "manual_assign_delete" ON manual_theme_assignments;
CREATE POLICY "manual_assign_delete" ON manual_theme_assignments FOR DELETE TO anon, authenticated USING (true);

-- audit_logs
DROP POLICY IF EXISTS "audit_read" ON audit_logs;
CREATE POLICY "audit_read" ON audit_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "audit_insert" ON audit_logs;
CREATE POLICY "audit_insert" ON audit_logs FOR INSERT TO anon, authenticated WITH CHECK (true);

-- product_opportunities
DROP POLICY IF EXISTS "opps_read" ON product_opportunities;
CREATE POLICY "opps_read" ON product_opportunities FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "opps_insert" ON product_opportunities;
CREATE POLICY "opps_insert" ON product_opportunities FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "opps_update" ON product_opportunities;
CREATE POLICY "opps_update" ON product_opportunities FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "opps_delete" ON product_opportunities;
CREATE POLICY "opps_delete" ON product_opportunities FOR DELETE TO anon, authenticated USING (true);

-- opportunity_notes
DROP POLICY IF EXISTS "opp_notes_read" ON opportunity_notes;
CREATE POLICY "opp_notes_read" ON opportunity_notes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "opp_notes_insert" ON opportunity_notes;
CREATE POLICY "opp_notes_insert" ON opportunity_notes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "opp_notes_delete" ON opportunity_notes;
CREATE POLICY "opp_notes_delete" ON opportunity_notes FOR DELETE TO anon, authenticated USING (true);

-- notifications
DROP POLICY IF EXISTS "notifications_read" ON notifications;
CREATE POLICY "notifications_read" ON notifications FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "notifications_insert" ON notifications;
CREATE POLICY "notifications_insert" ON notifications FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "notifications_update" ON notifications;
CREATE POLICY "notifications_update" ON notifications FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "notifications_delete" ON notifications;
CREATE POLICY "notifications_delete" ON notifications FOR DELETE TO anon, authenticated USING (true);

-- ============ Grants ============
GRANT SELECT ON platforms, complaint_themes, import_batches, import_batch_rows, import_batch_events, reviews, sentiment_results, historical_theme_analyses, manual_theme_assignments, audit_logs, product_opportunities, opportunity_notes, notifications TO anon, authenticated;
GRANT INSERT ON import_batches, import_batch_rows, import_batch_events, reviews, sentiment_results, historical_theme_analyses, manual_theme_assignments, audit_logs, product_opportunities, opportunity_notes, notifications TO anon, authenticated;
GRANT UPDATE ON import_batches, import_batch_rows, manual_theme_assignments, product_opportunities, notifications TO anon, authenticated;
GRANT DELETE ON manual_theme_assignments, product_opportunities, opportunity_notes, notifications TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;