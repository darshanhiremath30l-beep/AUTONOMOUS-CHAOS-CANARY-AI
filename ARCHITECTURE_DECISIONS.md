# Architecture Decisions Record (ADR)

## ADR 001: Modular Monolith with Isolated Worker Processes
- **Context:** The application coordinates real-time API requests, Monaco IDE file operations, Live Canvas WebSockets, AI model requests, and long-running Playwright browser automation with network fault injection.
- **Decision:** Adopt a modular monolith backend (FastAPI) paired with separate background workers (Redis-coordinated) for browser testing tasks.
- **Rationale:** Avoid premature microservice overhead while isolating heavy browser workloads and fault simulation from user-facing API and WebSocket request loops.

## ADR 002: Dual Database Strategy for Production & Zero-Setup Local Dev
- **Context:** Production requires PostgreSQL with pgvector for relational data and semantic embedding retrieval. Developers need immediate friction-free local execution even when a local PostgreSQL server is not actively running.
- **Decision:** Configure SQLAlchemy 2 with async/sync capabilities targeting PostgreSQL (`postgresql+psycopg2://` / `asyncpg`) with automated fallback or selectable SQLite (`sqlite:///./chaos_canary.db`) for lightweight local development mode, while maintaining strict Alembic migration compatibility for PostgreSQL in production.

## ADR 003: Provider-Agnostic AI Architecture with Official Google Gen AI SDK
- **Context:** The IDE workspace requires an AI assistant (Gemini Chat tab) and AI reasoning engine for test selection, explanation, and minimization.
- **Decision:** Use Google's official new `google-genai` SDK (`from google import genai`) via an extensible provider interface (`BaseAIProvider`).
- **Rationale:** Enables direct support for Gemini 2.5/Gemini 1.5/Gemini 2.0 models via the developer API, while isolating the core application from provider-specific APIs to facilitate future local LLM or cloud provider integration.
- **Security:** API keys are loaded strictly on the backend (`GEMINI_API_KEY`). The frontend never receives or handles the key. Missing keys trigger a graceful configuration prompt rather than fatal crashes.

## ADR 004: Workspace Layout and Integrated Gemini Assistant
- **Context:** Developer IDE requires simultaneous code inspection/editing and live visualization without context switching.
- **Decision:** Maintain a persistent three-pane shell:
  1. Collapsible left navigation sidebar.
  2. Main IDE panel with switchable tabs:
     - **Explorer**: File tree, Monaco editor, syntax highlighting, unsaved state.
     - **Gemini Chat**: Multi-turn conversation, streaming, code context attachments (file, selected code), copy actions.
  3. Resizable right-side Live Canvas connected via WebSocket, displaying live browser preview, network events, and sync status.

## ADR 005: Deferred Authentication with Tenant-Scoped Context
- **Context:** Platform authentication is explicitly deferred per project specification.
- **Decision:** Implement tenant-aware data models (`Organization`, `Project`, `User`) and attach a mock/development identity context (`tenant_id="dev-org-01"`, `user_id="dev-user-01"`). Service boundaries remain tenant-scoped to ensure zero architectural debt when auth is integrated in a future phase.
