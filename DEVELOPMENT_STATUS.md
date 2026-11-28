# FaultNova - Development Status

## Project Overview
**FaultNova** is an AI-powered autonomous testing, verification, and developer IDE SaaS platform combining:
- Autonomous browser exploration (Playwright)
- Intelligent network failure simulation (fault injection)
- Browser/server synchronization verification
- Adaptive AI-based test selection & risk prediction
- Automatic bug reproduction and minimization
- Built-in developer IDE (Monaco Editor) with integrated Gemini AI Assistant
- Live browser & test visualization canvas with real-time WebSockets
- GitHub integration and CI/CD workflows

---

## Phase Status Summary

| Phase | Description | Status | Verification / Notes |
|-------|-------------|--------|----------------------|
| **Phase 1** | Project Foundation (FastAPI, React 19 / Vite, Tailwind CSS 4, Monaco, Docker, Redis, DB) | **COMPLETED** | Verified: Alembic migrations, backend pytest tests passing, Vite frontend compiled with zero errors, Docker Compose created |
| **Phase 2** | Platform Authentication | *DEFERRED* | Per requirements, auth screens/onboarding deferred to future phase; dev tenant identity active |
| **Feature 01** | **Complete Project & Environment Management** | **COMPLETED** | Verified: Full Project CRUD, Archive & Restore, Active Project Selection, Environment isolation & lifecycle, SSRF protection, Frontend Views & Modals, 11 backend tests passing, Vite production build clean |
| **Phase 4** | Dashboard & Real-Time Workspace | Pending | Live Canvas WebSocket pipeline initialized; real-time event distribution active |
| **Phase 5** | Monaco IDE & Live Canvas with Integrated Gemini Chat | **COMPLETED** | Verified: Switchable Explorer / Gemini Chat tabs inside IDE panel, multi-turn history, code attachments, streaming, copy actions |
| **Phase 6** | AI Autonomous Browser Exploration | Pending | Playwright Chromium runner, element discovery, state tracking |
| **Phase 7** | Intelligent Network Failure Simulation | Pending | Offline, latency, timeouts, packet drop, intermittent reconnection |
| **Phase 8** | Synchronization Consistency Verification | Pending | LocalStorage/IndexedDB vs Server API verification engine |
| **Phase 9** | Adaptive AI-Based Testing Engine | Pending | Scikit-learn risk prediction, explainable fault selection |
| **Phase 10** | Automatic Bug Reproduction & Minimization | Pending | Replay execution, delta-debugging action minimization |
| **Phase 11** | Coverage, Security & Predictive Intelligence | Pending | Workflow coverage, replay defense, data integrity checks |
| **Phase 12** | AI Analysis & Bug Report Generation | Pending | Vector search (pgvector / local embeddings), hypothesis generation |
| **Phase 13** | Team Collaboration Foundations | Pending | Shared sessions, failure annotations, comments |
| **Phase 14** | GitHub Integration & CI/CD | Pending | OAuth/PAT securely handled, PR status reporting, Actions |
| **Phase 15** | Final Testing & Production Deployment | Pending | Unit, integration, E2E tests, production Docker Compose |

---

## Verified Deliverables in Current Milestone (Feature 01: Project & Environment Management)

### Backend Architecture & Database
- [x] **Alembic Schema & DDL Migration**: Populated `backend/alembic/versions/f16534741b24_initial_schema.py` with explicit DDL for both PostgreSQL and SQLite (`organizations`, `users`, `projects`, `environments`, `chat_conversations`, `chat_messages`).
- [x] **SQLAlchemy Models**:
  - `Environment` model in `backend/app/models/environment.py` with project foreign key cascade, environment type (`development`, `testing`, `staging`, `production`, custom), target URL, allowed domains, and active status flag.
  - `Project` model in `backend/app/models/project.py` with `is_archived` column and bidirectional `environments` cascade relationship.
- [x] **SSRF & Security Validation**:
  - Enforced in `backend/app/core/security.py`: HTTP/HTTPS protocol validation, cloud metadata block (`169.254.169.254`, `metadata.google.internal`), and strict allowed domains check.
- [x] **RESTful APIs**:
  - `GET /api/v1/projects` (with `include_archived` and `search` query parameters).
  - `POST /api/v1/projects` (creates project and auto-provisions default active environment).
  - `GET /api/v1/projects/active` (retrieves active project context).
  - `GET /api/v1/projects/{id}` & `PATCH /api/v1/projects/{id}`.
  - `DELETE /api/v1/projects/{id}` (cascade deletion with safe active-project reassignment).
  - `POST /api/v1/projects/{id}/activate`, `POST /api/v1/projects/{id}/archive`, `POST /api/v1/projects/{id}/restore`.
  - `GET /api/v1/projects/{id}/environments` (lists environments, auto-seeds default if empty).
  - `POST /api/v1/projects/{id}/environments` (creates environment scoped to project with SSRF check).
  - `GET /api/v1/projects/{id}/environments/{env_id}` & `PATCH /api/v1/projects/{id}/environments/{env_id}`.
  - `DELETE /api/v1/projects/{id}/environments/{env_id}` & `POST /api/v1/projects/{id}/environments/{env_id}/activate`.

### Frontend State & User Interface
- [x] **TypeScript Interfaces & API Services**:
  - `frontend/src/types/environment.ts` & `frontend/src/types/project.ts`.
  - `frontend/src/services/environmentService.ts` & `frontend/src/services/projectService.ts`.
- [x] **Workspace Context**:
  - Extended `frontend/src/context/WorkspaceContext.tsx` with project and environment state, CRUD actions, active project / environment selection, and `localStorage` persistence across sessions.
- [x] **Projects View & UI Components**:
  - `frontend/src/features/projects/ProjectsView.tsx`: Full project dashboard with search, active/archived tabs, project cards, quick activate, environment manager triggers, settings triggers, archive/restore, and delete.
  - `frontend/src/features/projects/ProjectCreateModal.tsx`: Modal for project creation with custom or auto-slug, allowed domains manager, target URL, and initial environment type.
  - `frontend/src/features/environments/EnvironmentManagerModal.tsx`: Modal to view all environments for any project, activate target, edit, delete, or create new environments.
  - `frontend/src/features/environments/EnvironmentModal.tsx`: Modal to create/edit individual environment settings.
  - `frontend/src/features/settings/ProjectSettingsModal.tsx`: Global modal to configure project settings, verification headers, and allowed domains.
- [x] **Application Navigation & Live Canvas Integration**:
  - Updated `Sidebar.tsx` with dedicated `Projects & Envs` navigation item (`FolderKanban`).
  - Updated `Navbar.tsx` displaying active project badge and active environment pill with quick switcher modals.
  - Updated `LiveCanvas.tsx` to dynamically bind target URL and environment indicator (`[DEVELOPMENT]`, `[STAGING]`, etc.) to the active environment.
  - Preserved Monaco IDE, Gemini Chat, and file explorer without any UI regressions.

---

## Test Verification Summary
- **Backend Tests**: 11 out of 11 tests passed in 4.08s (`pytest -v`).
  - `tests/backend/test_gemini_chat.py` (multi-turn & error handling)
  - `tests/backend/test_health_and_ai.py` (health, ai status, files tree)
  - `tests/backend/test_projects.py` (project retrieval, patch, SSRF & protocol validation)
  - `tests/backend/test_projects_and_environments.py` (project lifecycle, archive/restore, delete cascade, environment isolation, environment activation, environment SSRF)
- **Frontend Build**: Zero errors or warnings (`tsc -b && vite build` bundled in 4.79s).
