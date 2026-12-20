# CodeFlow

### Your code. Your tasks. Your progress.

A developer productivity extension that brings project-aware task
management, hybrid time tracking, and progress analytics directly into
your code editor.

[![Status](https://img.shields.io/badge/status-in%20development-blue)](#roadmap)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Editor](https://img.shields.io/badge/Editor-VS%20Code%20compatible-007ACC?logo=visualstudiocode&logoColor=white)](https://code.visualstudio.com/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## Overview

**CodeFlow** is an offline-first task and work-session tracking
extension for developers. It detects the project currently open in a
supported code editor, lets developers create project-specific tasks,
and tracks time spent working on each task.

Instead of switching between a code editor and a separate productivity
app, developers can manage their work from an editor sidebar.

CodeFlow combines **manual task selection** with **automatic
editor-activity detection**. The developer remains in control: activity
can inform time tracking, but it never silently marks a task as
completed.

### The problem CodeFlow solves

Developers often track work across notes, issue trackers, timers, and
multiple projects. This makes it difficult to answer simple questions:

- What am I currently working on?
- Which tasks are still pending?
- What have I completed?
- How much active time did I spend on a task or project?
- How has my project progressed over time?

CodeFlow brings these answers into one developer-focused workflow.

## Product principles

- **Project-aware:** Tasks belong to the workspace they relate to.
- **Offline-first:** Core task and time-tracking features work without
  internet access.
- **Developer-controlled:** Tasks are created and completed by the
  developer.
- **Privacy-conscious:** No source-code contents or keystroke contents
  are collected by default.
- **Modular:** Core business logic stays independent from
  editor-specific APIs.
- **Sync-ready:** Local data can synchronize with a user's cloud
  account.

## Features

### MVP

- [ ] Detect the currently opened workspace.
- [ ] Create and manage project-specific tasks.
- [ ] Update task status and priority.
- [ ] Start, pause, resume, switch, and complete tasks.
- [ ] Track active work sessions and session history.
- [ ] Detect editor inactivity and account for idle time.
- [ ] Persist projects, tasks, and sessions locally with SQLite.
- [ ] Recover interrupted sessions after an editor restart.
- [ ] Show project progress and basic time summaries.

### Planned

- [ ] Supabase authentication and cloud synchronization.
- [ ] Offline sync queue and conflict handling.
- [ ] Daily and weekly productivity reports.
- [ ] Git commit-to-task associations.
- [ ] Optional web dashboard.
- [ ] Additional editor compatibility testing.
- [ ] AI-assisted task and work-summary suggestions.

> The checklist reflects the planned product scope. A feature should
> only be marked complete after it has been implemented and tested.

## How it works

1.  Open a project in a supported editor.
2.  CodeFlow detects the workspace and loads its project record.
3.  Create tasks manually for that project.
4.  Select a task and start a work session.
5.  CodeFlow tracks the session and observes permitted editor activity
    signals.
6.  Pause, resume, or switch tasks when needed.
7.  Mark the task as done when the work is complete.
8.  Data is saved locally; cloud synchronization can run when configured
    and online.

## Architecture

CodeFlow follows an **offline-first, layered architecture**. The local
database is the primary source for day-to-day operation. The
synchronization layer transfers eligible changes to Supabase when cloud
sync is enabled.

### High-level system architecture

```mermaid
flowchart TB
    subgraph Editor["Code Editor"]
        VS["VS Code API / Compatible Editor"]
        UI["CodeFlow Sidebar and Webview"]
        SB["Status Bar and Commands"]
    end

    subgraph Extension["CodeFlow Extension"]
        ADAPTER["Editor Adapter"]
        CORE["Application Core"]
        PROJECT["Project Manager"]
        TASK["Task Manager"]
        TIMER["Timer and Session Engine"]
        ACTIVITY["Activity Monitor and Idle Detector"]
        REPO["Repository Interfaces"]
        SYNC["Synchronization Engine"]
    end

    subgraph Local["Local Device"]
        DB[("SQLite Database")]
        QUEUE[("Sync Queue")]
        SECRETS["Editor Secret Storage"]
    end

    subgraph Cloud["Cloud Services - Optional"]
        AUTH["Supabase Auth"]
        API["Supabase Client / API"]
        PG[("Supabase PostgreSQL")]
    end

    VS --> ADAPTER
    UI <--> CORE
    SB <--> CORE
    ADAPTER --> PROJECT
    ADAPTER --> ACTIVITY
    CORE --> PROJECT
    CORE --> TASK
    CORE --> TIMER
    ACTIVITY --> TIMER
    PROJECT --> REPO
    TASK --> REPO
    TIMER --> REPO
    REPO <--> DB
    REPO --> QUEUE
    SYNC <--> QUEUE
    SYNC <--> API
    API <--> AUTH
    API <--> PG
    SECRETS -. credentials .-> API
```

### Architecture layers

---

Layer Responsibility

---

Editor integration Workspace detection, editor events,
commands, sidebar, and status bar

Presentation React-based Webview UI and user
interactions

Application core Project, task, timer, session, and
reporting use cases

Tracking Activity signals, idle detection,
and session segment management

Local persistence SQLite schema, migrations,
repositories, and transactions

Synchronization Queue processing, retries, version
checks, and conflict handling

Cloud Supabase authentication,
PostgreSQL, and row-level security
-----------------------------------------------------------------------

### Core design rules

- Keep task, timer, and project logic independent of the VS Code API.
- Use an editor adapter to isolate editor-specific integration.
- Keep UI components separate from business logic.
- Save local changes before attempting cloud synchronization.
- Use a queue for retryable cloud operations.
- Validate all data at application boundaries.
- Do not block the editor extension host with long-running work.

## Time-tracking model

CodeFlow uses manual task selection with automatic activity signals.

```mermaid
stateDiagram-v2
    [*] --> Todo
    Todo --> InProgress: Start task
    InProgress --> Paused: Pause / idle threshold
    Paused --> InProgress: Resume / activity confirmed
    InProgress --> InProgress: Record active segment
    Paused --> Done: Complete task
    InProgress --> Done: Complete task
    Done --> Todo: Reopen task
```

A task's selected/active state is distinct from its status. The active
task is the task currently associated with the developer's work session.

### Session accounting

A work session is made up of time segments:

- `active` --- counts toward tracked working time.
- `idle` --- inactivity detected by the configured policy.
- `paused` --- time explicitly paused by the developer.

The initial idle threshold is planned to be **5 minutes**, configurable
by the user.

Store timestamps and derive durations from them. Do not rely on an
in-memory interval as the source of truth; this allows session recovery
after an editor restart or extension reload.

Editor activity is only a signal. It cannot reliably determine a
developer's intent, and it must not automatically complete tasks or
infer task status.

## Data model

The initial local schema is organized around projects, tasks, work
sessions, session segments, and synchronization operations.

```mermaid
erDiagram
    PROJECTS ||--o{ TASKS : contains
    TASKS ||--o{ WORK_SESSIONS : has
    WORK_SESSIONS ||--o{ SESSION_SEGMENTS : contains

    PROJECTS {
        string id PK
        string name
        string workspace_uri
        datetime created_at
        datetime updated_at
        boolean archived
    }

    TASKS {
        string id PK
        string project_id FK
        string title
        string description
        string status
        string priority
        datetime due_date
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    WORK_SESSIONS {
        string id PK
        string task_id FK
        datetime started_at
        datetime ended_at
        integer duration_seconds
        string status
    }

    SESSION_SEGMENTS {
        string id PK
        string session_id FK
        datetime started_at
        datetime ended_at
        string segment_type
    }
```

## Local-first cloud synchronization

Cloud sync is optional. CodeFlow must remain useful when the user is
offline or has not connected an account.

```mermaid
flowchart TD
    A["User creates or updates data"] --> B["Validate and save to SQLite"]
    B --> C["Add operation to sync queue"]
    C --> D{"Cloud sync enabled and online?"}
    D -->|No| E["Keep local data and queue operation"]
    D -->|Yes| F["Send operation to Supabase"]
    F --> G{"Server accepted change?"}
    G -->|Yes| H["Update sync state"]
    G -->|No| I["Retry with backoff or flag conflict"]
    I --> F
    E --> D
```

Synchronization requirements:

- Generate stable IDs on the client.
- Track record versions and update timestamps.
- Make operations safe to retry.
- Use soft deletes/tombstones.
- Apply explicit conflict-resolution rules.
- Never silently overwrite an active session from another device.
- Keep credentials in the editor's secure SecretStorage facility.
- Protect user-owned cloud records with Supabase Row Level Security.

For the first cloud-enabled release, use a clear
single-active-session-per-account policy. If another device attempts to
start a session, ask the user how to proceed rather than silently
switching or merging sessions.

## Technology stack

Area Technology

---

Extension platform VS Code Extension API
Language TypeScript
UI React
Styling Tailwind CSS
UI state Zustand
Local database SQLite
Cloud database Supabase PostgreSQL
Authentication Supabase Auth
Build esbuild
Package manager pnpm
Unit testing Vitest
Extension testing VS Code Extension Test Framework
Code quality ESLint and Prettier
CI GitHub Actions

Use compatible, maintained package versions and verify editor/runtime
compatibility before selecting native SQLite dependencies.

## Repository structure

The repository is planned as a pnpm monorepo:

```text
codeflow/
├── apps/
│   ├── extension/
│   │   ├── src/
│   │   │   ├── commands/
│   │   │   ├── providers/
│   │   │   ├── core/
│   │   │   ├── storage/
│   │   │   ├── sync/
│   │   │   ├── tracking/
│   │   │   ├── services/
│   │   │   ├── utils/
│   │   │   └── extension.ts
│   │   ├── webview/
│   │   │   └── src/
│   │   │       ├── components/
│   │   │       ├── pages/
│   │   │       ├── hooks/
│   │   │       ├── store/
│   │   │       └── styles/
│   │   ├── tests/
│   │   ├── package.json
│   │   └── esbuild.js
│   │
│   └── dashboard/
│       └── src/
│
├── packages/
│   ├── shared/
│   │   └── src/
│   │       ├── types/
│   │       ├── constants/
│   │       └── validators/
│   └── database/
│       ├── schema/
│       └── migrations/
│
├── supabase/
│   └── migrations/
│
├── docs/
│   ├── PRD.md
│   ├── architecture.md
│   ├── design.md
│   ├── database.md
│   ├── privacy.md
│   └── development-roadmap.md
│
├── .github/
│   └── workflows/
├── package.json
├── pnpm-workspace.yaml
├── README.md
├── LICENSE
└── CONTRIBUTING.md
```

The structure may evolve during implementation, but editor integration,
business logic, UI, persistence, and synchronization should remain
clearly separated.

## Getting started

> **Development setup is a planned workflow.** Exact commands and
> scripts should match the package manifests created in the repository.

### Prerequisites

- Node.js LTS
- pnpm
- Git
- Visual Studio Code
- A C/C++ build toolchain if required by the selected native SQLite
  package
- Supabase project (only for cloud-sync development)

### Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/codeflow.git
cd codeflow
```

### Install dependencies

```bash
pnpm install
```

### Start extension development

Open the repository in VS Code, select the extension app, and run its
configured development/build task. Press `F5` to launch the Extension
Development Host.

The exact workspace scripts will be documented once the initial project
scaffold is implemented.

## Development roadmap

Phase Scope Status

---

1 Extension foundation and workspace detection Planned
2 Task creation and management Planned
3 Timer, sessions, and idle detection Planned
4 SQLite persistence and session recovery Planned
5 Dashboard and productivity summaries Planned
6 Supabase authentication and cloud sync Planned
7 Testing, compatibility, and release Planned

### MVP acceptance criteria

- Extension launches in the Extension Development Host.
- Sidebar displays the current project.
- Developer can create, edit, and complete tasks.
- Tasks remain available after restarting the editor.
- Timer supports start, pause, resume, and task switching.
- Session duration is calculated from persisted timestamps.
- Idle periods do not count as active work.
- Interrupted sessions can be recovered safely.
- Core functionality works without an internet connection.

## Editor compatibility

CodeFlow targets the VS Code Extension API. Compatibility with other
editors depends on their support for the required extension APIs and
runtime behavior.

Editor Target

---

Visual Studio Code Primary target
Cursor Compatibility testing
VSCodium Compatibility testing
Windsurf Compatibility testing

Do not assume full compatibility until each target editor has been
tested.

## Privacy and security

CodeFlow is designed to collect only the information required to manage
tasks and work sessions.

By default, CodeFlow should **not** collect:

- Source-code contents
- Keystroke contents
- Passwords or API keys
- Environment variables
- Terminal command contents

Privacy requirements:

- Make activity tracking visible and configurable.
- Keep cloud sync optional.
- Store authentication credentials securely.
- Never ship Supabase service-role keys in the extension.
- Apply Row Level Security to cloud data.
- Validate inputs and enforce ownership checks.
- Provide data export and account-data deletion workflows.
- Document exactly what activity metadata is stored and synchronized.

See [`docs/privacy.md`](docs/privacy.md) for the detailed privacy policy
and implementation notes.

## Contributing

Contributions, bug reports, feature suggestions, and documentation
improvements are welcome.

1.  Fork the repository.
2.  Create a focused feature branch.
3.  Make your changes.
4.  Run the relevant checks and tests.
5.  Open a pull request with a clear description and testing notes.

Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) before submitting a
contribution.

## License

This project is intended to be released under the MIT License. Add the
`LICENSE` file before publishing a release, and ensure the repository's
license metadata matches the actual license text.

## Project status

**CodeFlow is currently in the planning / early development stage.**
Features, architecture, and implementation details may change as the MVP
is built and tested.

---

**CodeFlow - Focus on your code. Stay in control of your progress.**
