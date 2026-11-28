# FaultNova — Architecture & Guide

## 1. Overview
**FaultNova** is an AI-powered autonomous testing, verification, and developer IDE SaaS platform. It combines autonomous browser exploration, intelligent network fault simulation, browser/server synchronization verification, adaptive AI-based test selection, and a built-in developer IDE powered by Monaco Editor with an integrated Google Gemini Assistant.

## 2. System Architecture

```mermaid
flowchart TB
    subgraph Frontend ["React 19 + TypeScript + Vite"]
        Shell["Application Shell"]
        Sidebar["Collapsible Navigation"]
        subgraph IDEWorkspace ["IDE Workspace"]
            Tabs["Switchable Tabs (Explorer / Gemini Chat)"]
            FileTree["File Explorer Tree"]
            Monaco["Monaco Editor (Code & Selection)"]
            GeminiUI["Gemini Assistant Chat"]
        end
        LiveCanvas["Live Canvas (Browser Preview & Network Timeline)"]
    end

    subgraph Backend ["FastAPI Modular Monolith"]
        APIRouter["API Router (/api/v1)"]
        FileAPI["Safe File API (Path Traversal Protected)"]
        HealthAPI["Health & Diagnostics"]
        ProjectAPI["Project Management"]
        AIModule["Gemini AI Module (google-genai SDK)"]
        WSManager["WebSocket Manager (/ws/canvas)"]
    end

    subgraph Storage ["Persistent Storage"]
        DB[(PostgreSQL / SQLite with Alembic)]
        Redis[(Redis Coordination)]
    end

    subgraph Worker ["Worker Subsystem"]
        Playwright["Playwright Chromium Automation"]
        ChaosEngine["Network Fault Simulator"]
        SyncEngine["Consistency Verification Engine"]
    end

    Shell --> Sidebar
    Sidebar --> IDEWorkspace
    Sidebar --> LiveCanvas
    Monaco -.->|"Code Context / Selection"| GeminiUI
    GeminiUI -->|"REST / SSE Stream"| AIModule
    FileTree -->|"Safe File Read/Save"| FileAPI
    LiveCanvas <-->|"Live WebSocket Frames"| WSManager
    APIRouter --> DB
    AIModule --> DB
    Worker <--> Redis
    Worker --> DB
```

## 3. Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, `@monaco-editor/react`, Lucide React, Axios.
- **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, Redis.
- **AI Integration:** Google's official `google-genai` SDK (`from google import genai`), multi-turn conversations, code-aware context attachments, streaming tokens, error resilience.
- **Testing Subsystem:** Playwright Chromium, Network fault injector (latency, timeouts, disconnection, recovery), data consistency assertions.
- **Infrastructure:** Docker, Docker Compose (`postgres`, `redis`, `backend`, `frontend`, `worker`).

## 4. Key Developer Features
1. **Integrated Gemini Chat inside IDE:**
   - Switch seamlessly between the project file explorer / Monaco editor and Gemini Chat.
   - Attach currently open files or highlighted code snippets as context with one click.
   - Code changes are shown with markdown syntax highlighting and one-click copy buttons.
2. **Path Traversal Protection:** File access and editing strictly confined to the workspace root.
3. **SSRF & Security Isolation:** Target URL allowlisting and cloud metadata IP (`169.254.169.254`) blocking.
4. **Resilient Local Mode:** Database automatically initializes with SQLite when PostgreSQL is offline, supporting zero-setup local development, while maintaining full PostgreSQL production migration readiness.
