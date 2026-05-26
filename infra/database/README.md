# ReqPilot Database

`init/001_reqpilot_schema.sql` is the PostgreSQL platform schema for ReqPilot itself. It does not execute generated target-system DDL.

The script includes:

- Account and rotating authentication sessions.
- Personal/team workspaces and membership roles.
- Projects, immutable requirement versions and confirmations.
- Generation runs, steps, artifact versioning and feedback.
- Export metadata, model usage, encrypted provider configuration and audit events.

When PostgreSQL is first created through Compose, scripts in `init/` run automatically. To re-run from a clean local database, remove the local Docker volume explicitly and restart the database container.

For a database already initialized with `001_reqpilot_schema.sql`, apply the account/model/project extension without deleting existing users:

```cmd
docker compose -f infra\docker-compose.yml exec -T postgres psql -U reqpilot -d reqpilot -f /docker-entrypoint-initdb.d/002_account_models_and_project_briefs.sql
```

`model_provider_configs.api_key_ciphertext` stores encrypted provider credentials only. The browser receives whether a key exists and its masked suffix, never its plaintext value.
