BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TYPE workspace_member_role AS ENUM ('owner', 'editor', 'viewer');
CREATE TYPE project_status AS ENUM ('draft', 'generating', 'ready', 'iterating', 'archived');
CREATE TYPE generation_run_type AS ENUM ('full', 'revision');
CREATE TYPE generation_run_status AS ENUM (
    'queued',
    'running',
    'awaiting_confirmation',
    'partially_completed',
    'succeeded',
    'failed',
    'cancelled'
);
CREATE TYPE run_step_status AS ENUM ('pending', 'running', 'waiting', 'succeeded', 'failed', 'cancelled');
CREATE TYPE artifact_type AS ENUM (
    'requirement_summary',
    'blueprint',
    'user_stories',
    'er_diagram',
    'schema_design',
    'openapi',
    'ui_spec',
    'prototype_tree',
    'frontend_scaffold',
    'design_markdown'
);
CREATE TYPE feedback_status AS ENUM ('submitted', 'impact_ready', 'accepted', 'rejected', 'applied');
CREATE TYPE confirmation_gate AS ENUM ('scope_confirmation', 'blueprint_confirmation', 'export_confirmation');
CREATE TYPE export_format AS ENUM ('design_markdown', 'frontend_scaffold');
CREATE TYPE export_status AS ENUM ('queued', 'building', 'ready', 'failed');

CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email citext NOT NULL UNIQUE,
    password_hash text NOT NULL,
    display_name varchar(120) NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE auth_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash char(64) NOT NULL UNIQUE,
    user_agent varchar(320),
    ip_hash char(64),
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_used_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT auth_session_revocation_order CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE TABLE workspaces (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name varchar(160) NOT NULL,
    owner_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_profiles (
    user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    headline varchar(120) NOT NULL DEFAULT '',
    organization varchar(160) NOT NULL DEFAULT '',
    bio text NOT NULL DEFAULT '',
    avatar_url text NOT NULL DEFAULT '',
    github_url text NOT NULL DEFAULT '',
    website_url text NOT NULL DEFAULT '',
    location varchar(160) NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE model_provider_configs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider varchar(40) NOT NULL,
    model varchar(120) NOT NULL,
    base_url text,
    api_key_ciphertext text,
    is_active boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, provider)
);

CREATE TABLE workspace_members (
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role workspace_member_role NOT NULL DEFAULT 'viewer',
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE projects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name varchar(180) NOT NULL,
    scenario varchar(120) NOT NULL DEFAULT '',
    objective text NOT NULL DEFAULT '',
    target_users text NOT NULL DEFAULT '',
    core_features text NOT NULL DEFAULT '',
    permission_notes text NOT NULL DEFAULT '',
    constraints text NOT NULL DEFAULT '',
    excluded_scope text NOT NULL DEFAULT '',
    technical_preferences text NOT NULL DEFAULT '',
    status project_status NOT NULL DEFAULT 'draft',
    current_requirement_version_id uuid,
    created_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    archived_at timestamptz
);

CREATE TABLE requirement_versions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    version_no integer NOT NULL CHECK (version_no > 0),
    raw_requirement text NOT NULL,
    normalized_requirement jsonb NOT NULL DEFAULT '{}'::jsonb,
    clarification_answers jsonb NOT NULL DEFAULT '{}'::jsonb,
    parent_version_id uuid REFERENCES requirement_versions(id) ON DELETE SET NULL,
    created_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (project_id, version_no)
);

ALTER TABLE projects
    ADD CONSTRAINT projects_current_requirement_fk
    FOREIGN KEY (current_requirement_version_id) REFERENCES requirement_versions(id) ON DELETE SET NULL;

CREATE TABLE generation_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    requirement_version_id uuid NOT NULL REFERENCES requirement_versions(id) ON DELETE RESTRICT,
    run_type generation_run_type NOT NULL DEFAULT 'full',
    status generation_run_status NOT NULL DEFAULT 'queued',
    input_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
    quality_score jsonb,
    idempotency_key varchar(120),
    requested_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    started_at timestamptz,
    completed_at timestamptz,
    UNIQUE (project_id, idempotency_key),
    CONSTRAINT generation_completion_order CHECK (completed_at IS NULL OR started_at IS NULL OR completed_at >= started_at)
);

CREATE TABLE run_steps (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id uuid NOT NULL REFERENCES generation_runs(id) ON DELETE CASCADE,
    step_type varchar(80) NOT NULL,
    status run_step_status NOT NULL DEFAULT 'pending',
    attempt_no integer NOT NULL DEFAULT 1 CHECK (attempt_no > 0),
    progress smallint NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    error_detail jsonb,
    started_at timestamptz,
    completed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (run_id, step_type, attempt_no)
);

CREATE TABLE artifacts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    artifact_type artifact_type NOT NULL,
    current_version_id uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (project_id, artifact_type)
);

CREATE TABLE artifact_versions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    artifact_id uuid NOT NULL REFERENCES artifacts(id) ON DELETE CASCADE,
    generation_run_id uuid NOT NULL REFERENCES generation_runs(id) ON DELETE RESTRICT,
    version_no integer NOT NULL CHECK (version_no > 0),
    structured_content jsonb NOT NULL DEFAULT '{}'::jsonb,
    rendered_content text,
    content_hash char(64) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (artifact_id, version_no)
);

ALTER TABLE artifacts
    ADD CONSTRAINT artifacts_current_version_fk
    FOREIGN KEY (current_version_id) REFERENCES artifact_versions(id) ON DELETE SET NULL;

CREATE TABLE feedback (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    artifact_version_id uuid REFERENCES artifact_versions(id) ON DELETE SET NULL,
    baseline_requirement_version_id uuid REFERENCES requirement_versions(id) ON DELETE SET NULL,
    content text NOT NULL,
    status feedback_status NOT NULL DEFAULT 'submitted',
    impact_analysis jsonb,
    submitted_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    applied_at timestamptz
);

CREATE TABLE confirmations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    requirement_version_id uuid REFERENCES requirement_versions(id) ON DELETE SET NULL,
    gate confirmation_gate NOT NULL,
    snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
    confirmed_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    confirmed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE export_packages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    requirement_version_id uuid REFERENCES requirement_versions(id) ON DELETE SET NULL,
    format export_format NOT NULL,
    status export_status NOT NULL DEFAULT 'queued',
    object_key text,
    file_name varchar(260),
    warnings jsonb NOT NULL DEFAULT '[]'::jsonb,
    idempotency_key varchar(120),
    requested_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    ready_at timestamptz,
    UNIQUE (project_id, idempotency_key)
);

CREATE TABLE model_usage (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id uuid NOT NULL REFERENCES generation_runs(id) ON DELETE CASCADE,
    provider varchar(80) NOT NULL,
    model varchar(120) NOT NULL,
    node_type varchar(80) NOT NULL,
    input_tokens integer NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
    output_tokens integer NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
    cached_input_tokens integer NOT NULL DEFAULT 0 CHECK (cached_input_tokens >= 0),
    reasoning_tokens integer NOT NULL DEFAULT 0 CHECK (reasoning_tokens >= 0),
    latency_ms integer NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
    cost_estimate numeric(12, 6),
    status varchar(20) NOT NULL DEFAULT 'succeeded',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    workspace_id uuid REFERENCES workspaces(id) ON DELETE SET NULL,
    action varchar(100) NOT NULL,
    target_type varchar(80) NOT NULL,
    target_id uuid,
    outcome varchar(32) NOT NULL,
    ip_hash char(64),
    detail jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER users_touch_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER workspaces_touch_updated_at BEFORE UPDATE ON workspaces
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER user_profiles_touch_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER model_provider_configs_touch_updated_at BEFORE UPDATE ON model_provider_configs
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER projects_touch_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER artifacts_touch_updated_at BEFORE UPDATE ON artifacts
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE INDEX auth_sessions_user_revoked_idx ON auth_sessions (user_id, revoked_at);
CREATE INDEX auth_sessions_expires_idx ON auth_sessions (expires_at);
CREATE INDEX workspace_members_user_idx ON workspace_members (user_id);
CREATE UNIQUE INDEX model_provider_configs_user_active_idx ON model_provider_configs (user_id) WHERE is_active;
CREATE INDEX projects_workspace_updated_idx ON projects (workspace_id, updated_at DESC);
CREATE INDEX requirements_project_version_idx ON requirement_versions (project_id, version_no DESC);
CREATE INDEX runs_project_created_idx ON generation_runs (project_id, created_at DESC);
CREATE INDEX runs_status_created_idx ON generation_runs (status, created_at);
CREATE INDEX steps_run_idx ON run_steps (run_id, created_at);
CREATE INDEX artifact_versions_artifact_version_idx ON artifact_versions (artifact_id, version_no DESC);
CREATE INDEX feedback_project_status_created_idx ON feedback (project_id, status, created_at DESC);
CREATE INDEX confirmations_project_confirmed_idx ON confirmations (project_id, confirmed_at DESC);
CREATE INDEX export_project_created_idx ON export_packages (project_id, created_at DESC);
CREATE INDEX model_usage_run_idx ON model_usage (run_id);
CREATE INDEX model_usage_created_idx ON model_usage (created_at);
CREATE INDEX audit_actor_created_idx ON audit_logs (actor_user_id, created_at DESC);

COMMIT;
