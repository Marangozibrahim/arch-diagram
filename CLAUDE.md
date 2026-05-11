# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

Browser-based system architecture diagram tool. User describes a system in plain English → Claude API generates a semantically rich interactive diagram. Every node is typed (service, database, cache, queue, gateway, etc.) — not a generic box.

## Running the Stack

```bash
# Dev (hot reload for both backend and frontend)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up

# After first start or model changes, run migrations
docker compose exec backend alembic upgrade head

# Rebuild a single service after Dockerfile or requirements changes
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build backend
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build frontend
```

URLs in dev: frontend `http://localhost:5173`, backend `http://localhost:8000`, docs `http://localhost:8000/docs`.

## Environment

Copy `.env.example` → `.env`. Only required field: `ANTHROPIC_API_KEY`. All other values have working defaults for the Docker dev setup.

## Backend

FastAPI + SQLAlchemy (async) + asyncpg + Redis.

**Key architectural facts:**
- Redis client lives on `app.state.redis` (set in lifespan). All services that need it receive it as a parameter — no global access.
- All DB operations are async via `async_session_factory`. Sessions are yielded by `get_db()` dependency.
- Rate limiting: Redis counter `rl:{ip}` with 60s TTL. Applied only to `POST /api/ai/generate`.
- Diagram data is stored as a single JSONB column (`data`) containing `{nodes, edges, viewport, meta}`. Schema is defined in `app/schemas/diagram.py` — Pydantic models are the source of truth.
- Version history: every `PUT`/`PATCH` snapshots the current `data` into `diagram_versions` before updating.

**Adding a new endpoint:** add router in `app/routers/`, include it in `app/main.py`.

**Database migrations:**
```bash
# Generate a new migration after model changes
docker compose exec backend alembic revision --autogenerate -m "description"
docker compose exec backend alembic upgrade head
```

## AI Service (`backend/app/services/ai_service.py`)

- Uses synchronous `anthropic.Anthropic` client (not async). The system prompt is marked `cache_control: ephemeral` for prompt caching — keep it stable and long to maximize cache hits.
- Post-processing pipeline: `_extract_json` (with regex fallback) → `_stable_ids` (replace AI IDs with UUIDs) → `_cap_nodes` → Pydantic validation → dagre layout if all positions are `{0,0}`.
- Redis caches identical prompts for 5 min. Key: `ai_cache:{sha256(prompt)}`. Refine-mode prompts get a different key (`prompt|existing`).
- If Claude returns malformed JSON, `_extract_json` raises `ValueError` → router returns HTTP 422.

## Frontend

React + Vite + Tailwind + Zustand + React Flow (`@xyflow/react`).

**Data flow for AI generation:**
1. `AIChatPanel` calls `useAIGenerate.generate(prompt)`
2. Hook calls `POST /api/ai/generate`, gets `GenerateResponse`
3. `diagramStore.applyAIResult()` runs `applyLayout` (dagre) then converts raw nodes to React Flow format (`type: "${node.type}Node"`)
4. React Flow renders using the `NODE_TYPES` map in `DiagramCanvas.jsx`
5. `fitView()` called after 50ms to frame the result

**React Flow node type naming convention:** backend type `"service"` → React Flow node type `"serviceNode"` → registered as `serviceNode: ServiceNode` in `NODE_TYPES`. The `NODE_TYPES` object in `DiagramCanvas.jsx` is defined **outside** the component — this is critical, changing it will cause all nodes to remount on every render.

**State:** two Zustand stores:
- `diagramStore` — nodes, edges, viewport, undo/redo history, dirty flag, persistence actions
- `uiStore` — selected node, chat history, panel open states, generating/export status

**Diagram format in the store:** React Flow nodes have `{ id, type, position, data: { ...rawNode } }` where `rawNode` matches the backend schema. `toDiagramData()` reverses this by extracting `node.data` and `edge.data`.

**Adding a new node type:**
1. Add to `COMPONENT_TYPES` in `utils/componentTypes.js` (type, icon, color, category, defaultProperties)
2. Add to valid types in `backend/app/schemas/diagram.py` (`NodeType` literal)
3. Add to `_SYSTEM_PROMPT` valid types list in `ai_service.py`
4. Create `src/components/canvas/nodes/XxxNode.jsx` (can be one-liner delegating to `BaseNode`)
5. Register in `NODE_TYPES` in `DiagramCanvas.jsx` and `ExportRender.jsx`

## WebSocket Protocol

`WS /ws/diagrams/{id}` — server broadcasts patches to all other clients on the same diagram.

Message format:
```json
{ "type": "patch", "op": "replace_all|update_node|add_node|delete_node|update_edge", "payload": {} }
```

`replace_all` is sent after AI generation and triggers `fitView`. Other ops are surgical.

## Export

JSON export: direct serialization of `diagram.data`, no Playwright needed.
PNG/SVG export: Playwright navigates to `/export-render/{id}?token={token}` (short-lived Redis token), screenshots the React Flow canvas. The `ExportRender` page renders the diagram full-screen with no UI chrome.

## Workflow

After every change, commit with a clear git message describing what changed and why.

## Known Constraints

- `httpx` must be pinned to `0.27.2` — newer versions break the `anthropic` SDK (`proxies` argument conflict).
- `npm ci` requires a lockfile; `Dockerfile.dev` uses `npm install` instead.
- Alembic `server_default` for JSONB columns must use `sa.text("'{}'")`  not a plain string — plain strings get double-quoted by SQLAlchemy.
