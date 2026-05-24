# ReqPilot API

The first backend delivery implements authentication against the PostgreSQL platform schema:

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

Passwords are stored only as Argon2 hashes. The server sends a short-lived JWT access cookie and an opaque rotating refresh cookie; only the SHA-256 digest of each refresh token is saved in `auth_sessions`.

## Local Start

From the repository root on the local Windows setup:

```cmd
docker compose -f infra/docker-compose.yml up -d postgres redis
D:\Miniconda3\Scripts\conda.exe create -y --prefix D:\Miniconda3\envs\reqpilot-api python=3.12 pip
D:\Miniconda3\envs\reqpilot-api\python.exe -m pip install -e "E:\2026jhp\reqpilot\apps\api[test]"
D:\Miniconda3\envs\reqpilot-api\python.exe -m uvicorn app.main:app --app-dir apps\api --reload --port 8000
```

Configure the web application with:

```dotenv
NEXT_PUBLIC_AUTH_MODE=api
NEXT_PUBLIC_DATA_MODE=mock
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
```

This enables real authentication while the unimplemented project/generation backend modules continue using the frontend demonstration adapter.
