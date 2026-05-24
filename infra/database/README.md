# ReqPilot Database

`init/001_reqpilot_schema.sql` is the PostgreSQL platform schema for ReqPilot itself. It does not execute generated target-system DDL.

The script includes:

- Account and rotating authentication sessions.
- Personal/team workspaces and membership roles.
- Projects, immutable requirement versions and confirmations.
- Generation runs, steps, artifact versioning and feedback.
- Export metadata, model usage and audit events.

When PostgreSQL is first created through Compose, scripts in `init/` run automatically. To re-run from a clean local database, remove the local Docker volume explicitly and restart the database container.
