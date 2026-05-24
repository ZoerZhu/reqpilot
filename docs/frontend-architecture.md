# ReqPilot Frontend Architecture

## 1. Implementation Target

The frontend implements the P0 product loop defined in `ReqPilot-Design-Document.md`:

1. Authenticate and enter a personal project workspace.
2. Create a project, submit a requirement version, analyze gaps, and confirm scope.
3. Observe a generation run and its recoverable step states.
4. Inspect stories, ER design, generated OpenAPI, safe UI prototypes, and generated code.
5. Submit feedback, review version changes, and produce export packages.

The platform frontend does not execute model-generated code. A `UISpec` whitelist renderer is the only interactive target-application preview surface.

## 2. Visual Direction

The design system uses a quiet monochrome palette, high whitespace, rounded geometry, and layered glass surfaces:

- Canvas: soft white-to-gray radial gradients with fine monochrome contrast.
- Cards and modals: translucent backgrounds, subtle borders, and backdrop blur.
- Primary action: near-black fill; secondary actions use transparent glass pills.
- Shape: `12px` to `30px` radii; sharp corners are intentionally absent from primary surfaces.
- Motion: short opacity/translate transitions and restrained hover elevation.
- Accessibility: clear focus rings, keyboard-reachable controls, and high-contrast text.

All visual decisions are encoded in `src/app/globals.css` as reusable tokens and component classes, allowing future migration to shadcn/ui components without changing page behavior.

## 3. Application Structure

```text
apps/web/src/
├─ app/
│  ├─ (workspace)/projects/...       authenticated product routes
│  ├─ auth/login|register/           authentication routes
│  ├─ layout.tsx                     providers and global surface
│  └─ page.tsx                       public product introduction
├─ components/
│  ├─ layout/                        workspace shell and navigation
│  ├─ ui/                            glass cards, fields, modal, badges
│  └─ studio/                        ER, flow, code and UISpec views
├─ features/                         route-level product screens/forms
├─ lib/
│  ├─ api/                           contracts, HTTP client and mock adapter
│  ├─ hooks/                         TanStack Query API hooks and SSE bridge
│  ├─ stores/                        session and transient studio state
│  └─ ui-spec.ts                     safe prototype schema validation
└─ providers.tsx                     query/session providers
```

Next.js App Router pages remain thin. Interactive product behavior is in client feature components; browser-only Mermaid, React Flow, and Monaco rendering stay behind client component boundaries.

## 4. Routes

| Route | Screen Responsibility |
| --- | --- |
| `/` | Public product pitch and workflow introduction |
| `/` auth modal; `/auth/login`, `/auth/register` redirect to `/` | Glass modal account entry and account creation |
| `/projects` | Project inventory and current generation status |
| `/projects/new` | Scenario template and initial requirement composition |
| `/projects/[id]` | Project dashboard, quality, shortcuts, latest output |
| `/projects/[id]/requirements` | Immutable requirement versions, analysis and G1 confirmation |
| `/projects/[id]/runs/[runId]` | Asynchronous step timeline, errors, retry and completion |
| `/projects/[id]/studio` | Artifact workspace: blueprint/stories/ER/API/prototype/code |
| `/projects/[id]/versions` | Feedback, changes, baseline and generated version history |
| `/projects/[id]/exports` | Markdown and Next.js skeleton export requests |

## 5. Data and Integration Boundary

`lib/api/contracts.ts` is the frontend-facing contract vocabulary. `lib/api/client.ts` maps screen actions only to platform endpoints already specified in the design document.

| User Action | Platform API |
| --- | --- |
| Register / login / refresh | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` |
| List, create or update project | `GET/POST /projects`, `GET/PATCH /projects/{projectId}` |
| Version and analyze requirement | `GET/POST /projects/{id}/requirements`, `POST /projects/{id}/analysis-runs` |
| Confirm scope | `POST /projects/{id}/confirmations` |
| Generate and track artifacts | `POST /projects/{id}/generation-runs`, `GET /generation-runs/{runId}`, `GET /generation-runs/{runId}/events` |
| Retry failure | `POST /generation-runs/{runId}/retry` |
| Read artifacts and diff | `GET /projects/{id}/artifacts`, `GET /artifacts/{artifactId}/versions/{versionId}`, `GET /artifacts/{artifactId}/diff` |
| Feedback and apply revision | `POST /projects/{id}/feedback`, `POST /feedback/{id}/apply` |
| Export | `POST /projects/{id}/exports`, `GET /exports/{exportId}/download` |

Two adapters expose this same typed surface:

- `NEXT_PUBLIC_AUTH_MODE=api` connects only authentication to the FastAPI implementation while other modules remain demonstrable.
- `NEXT_PUBLIC_DATA_MODE=mock` is the default product-data adapter. It stores project state in browser storage and simulates run progress without inventing page-level dependencies.
- `NEXT_PUBLIC_DATA_MODE=api` uses `NEXT_PUBLIC_API_BASE_URL`, cookie credentials, `Idempotency-Key` headers for generation/export, and SSE event invalidation once those endpoints exist.

The artifacts shown inside Studio are generated target-system assets. They are deliberately labelled separately from ReqPilot's own platform API contract.

## 6. State Model

| State | Owner | Reason |
| --- | --- | --- |
| Projects, versions, runs, artifacts | TanStack Query | Caching, mutation invalidation and polling/SSE updates |
| Logged-in identity | Zustand persisted session | Lightweight navigation/session handling until backend cookies are connected |
| Studio active selection | URL search parameter plus local UI state | Shareable artifact links and inexpensive canvas state |
| Forms | React Hook Form + Zod | User-visible validation and API-ready DTOs |

In production API mode the backend remains authoritative for auth and authorization. The persisted display session is not treated as an authorization decision.

## 7. Backend Handoff Rules

1. Keep the base route at `/api/v1`; do not make components concatenate backend-specific paths.
2. Return the documented error envelope so forms can show request failures consistently.
3. Serve auth through secure cookies in deployed mode; the frontend sends `credentials: "include"`.
4. Deliver run events with documented SSE event names; polling remains a reconnect fallback.
5. Return artifact `structuredContent` matching `SolutionBlueprint`, `UISpec`, story, and OpenAPI typed structures.
6. Treat code ZIP and Markdown packages as download outputs, never executable content within ReqPilot.

For the P0 revision transition, the frontend expects `POST /feedback/{id}/apply` to return the applied feedback together with the newly queued revision run, so it can immediately navigate to `/projects/[id]/runs/[runId]`.

## 8. Implemented Authentication

The backend module at `apps/api` implements the first live API boundary:

| Endpoint | Behavior |
| --- | --- |
| `POST /auth/register` | Hash password with Argon2, create user and personal owner workspace, issue cookies |
| `POST /auth/login` | Validate credentials and issue a new refresh-backed session |
| `POST /auth/refresh` | Revoke consumed refresh session, rotate token and renew access cookie |
| `POST /auth/logout` | Revoke current refresh session and clear cookies |
| `GET /auth/me` | Resolve the user from the short-lived access JWT cookie |

The PostgreSQL schema in `infra/database/init/001_reqpilot_schema.sql` covers every platform entity defined in the product document. Generated target application schemas remain artifact content and are never applied to this database.
