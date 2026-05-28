BEGIN;

CREATE TABLE IF NOT EXISTS user_profiles (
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

CREATE TABLE IF NOT EXISTS model_provider_configs (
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

ALTER TABLE projects ADD COLUMN IF NOT EXISTS objective text NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS target_users text NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS core_features text NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS permission_notes text NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS constraints text NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS excluded_scope text NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS technical_preferences text NOT NULL DEFAULT '';

ALTER TABLE model_usage ADD COLUMN IF NOT EXISTS cached_input_tokens integer NOT NULL DEFAULT 0 CHECK (cached_input_tokens >= 0);
ALTER TABLE model_usage ADD COLUMN IF NOT EXISTS reasoning_tokens integer NOT NULL DEFAULT 0 CHECK (reasoning_tokens >= 0);
ALTER TABLE model_usage ADD COLUMN IF NOT EXISTS status varchar(20) NOT NULL DEFAULT 'succeeded';

DROP TRIGGER IF EXISTS user_profiles_touch_updated_at ON user_profiles;
CREATE TRIGGER user_profiles_touch_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS model_provider_configs_touch_updated_at ON model_provider_configs;
CREATE TRIGGER model_provider_configs_touch_updated_at BEFORE UPDATE ON model_provider_configs
    FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE UNIQUE INDEX IF NOT EXISTS model_provider_configs_user_active_idx
    ON model_provider_configs (user_id) WHERE is_active;

COMMIT;
