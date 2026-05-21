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
- Auth: Redis-backed sessions. Key `session:{uuid}` → `user_id`, 7-day TTL. HTTP-only `session_id` cookie, `SameSite=lax`. Three auth deps in `dependencies.py`: `require_auth` (raises 401), `get_optional_user` (returns User or None), `get_current_user` (reads cookie → Redis → DB).

**Access control for diagrams:**
- `user_id IS NULL` (orphaned) — public, no auth needed (backward compat)
- Owner (`user_id == current_user.id`) — full access
- Share-token holder (`?share_token=<uuid>` matching `diagram_access` row) — read + edit, not delete
- Everyone else — 403

**Auth endpoints:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`

**Share link endpoints:** `POST /api/diagrams/{id}/share` (generate/regenerate token), `GET /api/diagrams/{id}/share` (get current token), `DELETE /api/diagrams/{id}/share` (revoke), `GET /api/diagrams/share/{token}` (resolve token → diagram, no auth required). One token per diagram — upsert on POST.

**bcrypt:** CPU-bound — always call via `asyncio.to_thread()` in async routes. Login always runs `verify_password` even when user not found (constant-time, timing attack prevention).

**Adding a new endpoint:** add router in `app/routers/`, include it in `app/main.py`.

**Database migrations:**
```bash
# Generate a new migration after model changes
docker compose exec backend alembic revision --autogenerate -m "description"
docker compose exec backend alembic upgrade head
```

## AI Service (`backend/app/services/ai_service.py`)

- Uses synchronous `anthropic.Anthropic` client (not async). The system prompt is marked `cache_control: ephemeral` for prompt caching — keep it stable and long to maximize cache hits.
- Post-processing pipeline: `_extract_json` (with regex fallback) → `_stable_ids` (replace AI IDs with UUIDs) → `_cap_nodes` → Pydantic validation → dagre layout if all positions are `{0,0}`. Default layout direction: `TB` (top-to-bottom).
- Redis caches identical prompts for 5 min. Key: `ai_cache:{sha256(prompt)}`. Refine-mode prompts get a different key (`prompt|existing`).
- If Claude returns malformed JSON, `_extract_json` raises `ValueError` → router returns HTTP 422.

## Frontend

React + Vite + Tailwind + Zustand + React Flow (`@xyflow/react`).

**Data flow for AI generation:**
1. `AIChatPanel` calls `useAIGenerate.generate(prompt)`
2. Hook calls `POST /api/ai/generate`, gets `GenerateResponse`
3. `diagramStore.applyAIResult()` runs `applyLayout` (dagre TB, skips if nodes already positioned) then converts raw nodes to React Flow format (`type: "${node.type}Node"`)
4. React Flow renders using the `NODE_TYPES` map in `DiagramCanvas.jsx`
5. `fitView()` called after 50ms to frame the result

**React Flow node type naming convention:** backend type `"service"` → React Flow node type `"serviceNode"` → registered as `serviceNode: ServiceNode` in `NODE_TYPES`. The `NODE_TYPES` object in `DiagramCanvas.jsx` is defined **outside** the component — this is critical, changing it will cause all nodes to remount on every render.

**State:** four Zustand stores:
- `diagramStore` — nodes, edges, viewport, undo/redo history, dirty flag, version number, userId (owner), clipboard, persistence actions. Key actions: `applyAIResult`, `loadDiagram`, `toDiagramData`, `markDirty`, `markSaved`, `setVersion`, `reset`, `undo`, `redo`, `commitNodePositions`, `copySelected`, `cutSelected`, `pasteClipboard`, `selectAll`, `tidyLayout`, `deleteNode`, `deleteNodes` (batch), `deleteEdge`, `deleteEdges` (batch). Also contains 8 `applyRemote*` actions (`applyRemoteUpdateNode`, `applyRemoteAddNode`, `applyRemoteDeleteNode`, `applyRemoteAddEdge`, `applyRemoteUpdateEdge`, `applyRemoteDeleteEdge`, `applyRemoteCommitPositions`, `applyRemoteReplaceAll`) — these apply mutations from remote peers without pushing to undo history or setting `isDirty`. `reset()` clears all diagram state — called on logout to prevent data leaking between users.
- `authStore` — `user` (null | `{id, username, email}`), `isLoading`, `isChecked`. `checkAuth()` called once on app mount; `isChecked` gates `PrivateRoute`. `logout()` calls `diagramStore.reset()` before clearing user.
- `uiStore` — selected node/edge, chat history, panel open states (`isChatOpen`, `isSidebarOpen`, `isHistoryOpen`), generating/export status, theme preference, `authModal` state (`isOpen`, `pendingAction`). `setSelectedNode` and `setSelectedEdge` are mutually exclusive — selecting one clears the other. `closeHistory()` sets `isHistoryOpen: false` — called by `DiagramEditorInner` on every `diagramId` change to auto-close the panel when switching diagrams.
- `collaborationStore` — real-time collaboration state: `mySession` (own session identity), `peers` (map of `session_id → { display_name, color, cursor }`) , `sendWs` (fn reference set by `CanvasWithWS` on connect). Kept separate from `uiStore` so 20fps cursor updates don't re-render unrelated components.

**Theme:** dark/light toggle inside hamburger menu. Preference persisted in `localStorage`. Tailwind `darkMode: "class"` — `useTheme` hook applies `.dark` to `<html>`. All components have `dark:` variants.

**Floating UI layout (canvas-first):** Canvas is `fixed inset-0` — fills full viewport. All UI floats over it:
- `HamburgerMenu` (`fixed top-4 left-4 z-50`) — `☰` button opens a glassmorphism drawer below it (`top-14 left-4`) containing all toolbar actions: title, save dot, DiagramPicker, undo/redo/tidy, share/import/export, history toggle, theme toggle, user/logout.
- `ComponentSidebar` (`fixed top-16 left-4 z-40 w-56`) — always visible, floats over canvas left side.
- `FloatingControls` (`fixed bottom-[15px] left-4 z-40 w-56`) — two grouped pills: zoom `[−][%][+]` and undo/redo `[⟲][↷]`. Width matches sidebar.
- `AIChatFAB` — rendered inside RF `<Panel position="bottom-right">` (`marginBottom: 181px`) so it sits just above the MiniMap, right-aligned with it.
- `AIChatPanel` (`fixed bottom-[229px] right-4 z-30 w-80`) — opens above the FAB.
- `NodePropertiesPanel` / `EdgePropertiesPanel` (`fixed top-4 right-4 bottom-4 z-40`) — glassmorphism, appear on node/edge select.
- `VersionHistoryPanel` (`fixed top-4 right-4 bottom-4 z-50`) — toggled via hamburger or `Ctrl+H`.
- `MiniMap` — React Flow default `position: absolute; bottom: 0; right: 0; margin: 15px` inside the `fixed inset-0` RF container. Size 200×150px (default).

**Glassmorphism pattern** (all floating panels share this):
```
bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border border-gray-200/60 dark:border-gray-700/60 rounded-xl shadow-2xl
```

**uiStore** also has `isMenuOpen`/`toggleMenu`/`closeMenu` for the hamburger drawer, and `isImportOpen`/`openImport`/`closeImport` for the import modal — state lives in store so the `Ctrl+I` keyboard shortcut can open it from `DiagramEditor` without prop drilling.

**Hamburger menu auto-close behavior:** both the `☰` button and the drawer share a 300ms mouse-leave timer (`scheduleClose`/`cancelClose` via `closeTimer` ref). Entering either element cancels the timer — no flicker when moving between them. Outside-click (`mousedown` handler) also closes. `DiagramPicker` and `ExportMenu` sub-dropdowns close on mouse-leave (200ms timer, same pattern) — they do NOT call `closeMenu`, only their own `setOpen(false)`. They DO call `closeMenu()` when user selects an action (load, new, delete-confirm, export format).

Light theme color system (do not flatten back to `-50`/white):
- Canvas background: `bg-slate-200`, grid `#cbd5e1`
- Floating panels: glassmorphism (see above)
- Node cards: `-100` tint backgrounds, `-400` borders (defined in `COLOR_CLASSES` in `utils/componentTypes.js`)
- Inputs/textareas: `bg-white`, `border-gray-300`
- Dropdowns/modals: `bg-gray-50`, `border-gray-300`

**Undo/redo:** `diagramStore.history` is a stack of `{ nodes, edges }` snapshots. `historyIndex` points to current state. Every mutation (`addNode`, `deleteNode`, `deleteNodes`, `deleteEdge`, `deleteEdges`, `updateNode`, `onConnect`, `applyAIResult`, `commitNodePositions`) pushes to history. `commitNodePositions` is called on both `onNodeDragStop` and `onSelectionDragStop` to snapshot positions after drag (single or group). History seeded with `[{ nodes:[], edges:[] }]` so undo always returns to blank canvas. **Delete key** deletes are routed through `deleteNodes`/`deleteEdges` (not `onNodesChange`) so they are undoable — `DiagramCanvas.handleNodesChange` intercepts `remove`-type changes and calls the store actions directly.

**Multi-select + group move:** React Flow built-in selection. Hold `Shift` to add to selection. Drag on empty canvas to box-select (`selectionOnDrag`, `selectionMode="partial"` — node is selected if box overlaps any part of it). Drag any selected node to move the whole group. `onSelectionDragStop` calls `commitNodePositions` so group moves are undoable. `NodePropertiesPanel` only renders when exactly one node is selected (`selectedCount === 1`).

**Inline node editing:** double-click a node label or property hint to edit it in place. Implemented in `BaseNode.jsx` — `Enter`/blur commits via `updateNode`, `Escape` cancels. Uses a hidden sizer span to auto-size the input width.

**Edge interactions:**
- **Click** — selects edge, opens `EdgePropertiesPanel` (right side panel, same position as `NodePropertiesPanel`). Panel shows type toggle (Sync/Async) and label text input. Delete button removes edge. `selectedEdgeId` in `uiStore` drives visibility.
- **Double-click on label** — inline edit: renders a text input at the label position inside `EdgeLabelRenderer`. `Enter` or blur commits via `updateEdge`. `Escape` cancels. Both `SyncEdge` and `AsyncEdge` implement this via local `editing` state.
- **Edge label visibility** — labels always rendered. On hover or select, z-index raises to 50 and a ring appears so the label floats above overlapping neighbors. `hovered` local state drives this in both edge components.

**Keyboard shortcuts:** all wired in `DiagramEditor.jsx` via capture-phase listener. All shortcuts except `Ctrl+S` are suppressed when an INPUT, TEXTAREA, SELECT, or contenteditable is focused (covers import modal, chat, edge label inputs).
- `Ctrl/Cmd+S` — save (always active)
- `Ctrl/Cmd+I` — open import modal
- `Ctrl/Cmd+Z` — undo
- `Ctrl/Cmd+Y` — redo
- `Ctrl/Cmd+A` — select all nodes
- `Ctrl/Cmd+C` — copy selected nodes + internal edges to clipboard
- `Ctrl/Cmd+X` — cut selected nodes + internal edges (removes originals, pushes undo)
- `Ctrl/Cmd+V` — paste clipboard; if pasted content is off-screen it is shifted to visible canvas center
- `Ctrl/Cmd+H` — toggle version history panel (no-op without a saved diagram)
- `Ctrl/Cmd+Shift+F` — tidy layout: re-applies dagre TB layout to all nodes, pushes undo, fits view

Hamburger menu rows show faded `Ctrl+X` kbd hints on the right for: Import (`Ctrl+I`), Tidy layout (`Ctrl+Shift+F`), Version history (`Ctrl+H`).

**Layout engine** (`utils/layoutEngine.js`): two exported functions — `applyLayout` (skips if nodes already positioned, used by AI generation) and `tidyLayout` (always re-layouts, used by tidy action). Both default to dagre `TB` direction with `ranksep: 80, nodesep: 50`. `tidyLayout` returns the repositioned nodes array so callers can broadcast `commit_positions` over WebSocket.

**Shared layout helper:** `toReactFlowGraph(nodes, edges, layoutHints)` in `diagramStore.js` — pure function converting backend node/edge format to React Flow format with dagre layout applied. Used by both `applyAIResult` (local, pushes history) and `applyRemoteReplaceAll` (remote, no history).

**Save:** no Save button. Orange dot in hamburger menu = unsaved (click or Ctrl+S to save). Gray dot = saved. Save is a no-op when `isDirty` is false.

**Diagram format in the store:** React Flow nodes have `{ id, type, position, data: { ...rawNode } }` where `rawNode` matches the backend schema. `toDiagramData()` reverses this by extracting `node.data` and `edge.data`.

**Adding a new node type:**
1. Add to `COMPONENT_TYPES` in `utils/componentTypes.js` (type, icon, color, category, defaultProperties)
2. Add to valid types in `backend/app/schemas/diagram.py` (`NodeType` literal)
3. Add to `_SYSTEM_PROMPT` valid types list in `ai_service.py`
4. Create `src/components/canvas/nodes/XxxNode.jsx` (can be one-liner delegating to `BaseNode`)
5. Register in `NODE_TYPES` in `DiagramCanvas.jsx` and `ExportRender.jsx`

## Diagram CRUD (DiagramPicker)

`DiagramPicker.jsx` inside the hamburger menu drawer — "Open" button opens a dropdown with full CRUD. Auth-gated (requires login).

- **"+ New diagram"** at top → `reset()` → blank canvas
- **Diagram list** — `GET /api/diagrams` on open. Click row → `load(id)`. Current diagram row highlighted blue.
- **Delete** — trash icon revealed on row hover. Click shows inline confirm row ("Delete X?" + Delete/Cancel). Confirm calls `deleteDiagram(id)`. If deleted diagram is the current one, `reset()` is called first.
- No inline rename — title edited via the toolbar input directly.

`deleteDiagram(id)` is already in `api/diagrams.js` (`DELETE /api/diagrams/{id}`).

## Dashboard (`/dashboard`)

Not implemented. DiagramPicker dropdown is the diagram management surface.



`WS /ws/diagrams/{id}` — server broadcasts typed ops to all other clients on the same diagram.

**Message format (flat envelope):**
```json
{ "op": "...", "session_id": "...", "payload": {} }
```

**Session lifecycle:** on connect, server reads `session_id` cookie + optional `?share_token` query param to authenticate. Rejects with WS close code `4003` (forbidden) or `4004` (not found) if access denied. Then assigns a WS session (`session_id`, `display_name` = authenticated username or "User N", `color` from 10-color palette) and sends back `session_assigned`. Broadcasts `presence_update` to all clients. On disconnect, broadcasts updated `presence_update` to remaining clients. Session identity stamped server-side on every broadcast — clients cannot spoof `session_id`.

**Ops:**
| Op | Direction | Description |
|---|---|---|
| `session_assigned` | server→client | Own session identity on connect |
| `presence_update` | server→all | Full peer list (on join/leave) |
| `cursor_move` | client→others | Throttled 20fps, flow-space `{x, y}` coords |
| `replace_all` | client→others | Full diagram replace after AI generation |
| `update_node` | client→others | Node property change |
| `add_node` | client→others | New node dropped onto canvas |
| `delete_node` | client→others | Node removed (Delete key or panel button) |
| `add_edge` | client→others | New connection drawn |
| `update_edge` | client→others | Edge type toggle or label edit |
| `delete_edge` | client→others | Edge removed |
| `commit_positions` | client→others | Node positions after drag or tidy layout |

**Loop prevention:** local mutations call `updateNode`/`addNode`/etc. (push history, set `isDirty`). Remote mutations call `applyRemote*` (no history, no dirty). The WS hook only calls `applyRemote*` — no way for remote path to re-broadcast.

**`sendWs` access:** stored in `collaborationStore.sendWs`. Set once by `CanvasWithWS` via `useEffect` when WS connects. Any component can read it via `useCollabStore(s => s.sendWs)` — no prop drilling.

**Cursor rendering:** `RemoteCursors.jsx` uses `useReactFlow().flowToScreenPosition()` to convert flow-space peer cursor coords to screen-space. Rendered with `position: fixed` (not `absolute`) so coordinates align with `flowToScreenPosition` page-relative output.

**Presence avatars:** `PresenceAvatars.jsx` in hamburger menu drawer header — shows colored circular avatars for all connected users. Hidden when alone (`allSessions.length <= 1`).

## Import

"Import" button in hamburger menu drawer opens `ImportModal.jsx` with two tabs:
- **Paste JSON** — textarea, validates inline, shows errors in red without closing modal.
- **Upload File** — drag-and-drop zone or browse, accepts `.json`.

Hook: `useImport.js`. Both paths return `{ error? }` (no `alert()`).

Two import paths inside `useImport.applyData()`:
- **App export** (has `viewport` + all nodes have `position.x`) → `loadDiagram({ id: null, ... })` + `markDirty()` to preserve positions and show orange dot.
- **AI-agent output** (raw nodes without positions) → `applyAIResult()` which runs dagre layout.

Both paths call `fitView({ duration: 600, padding: 0.15 })` after 50ms.

Validation in `useImport.validate()`: non-empty nodes array, unique IDs, valid `NodeType`, required `label`, edge source/target must reference existing node IDs, valid `edge_type` if present.

## Version History

History icon in hamburger menu drawer (disabled until diagram is saved) opens `VersionHistoryPanel.jsx` — a fixed glassmorphism panel (`top-4 right-4 bottom-4 z-50`). No backdrop; canvas stays fully interactive while open. Toggle with `Ctrl/Cmd+H`. Rendered in `DiagramEditorInner` (not inside Toolbar).

Panel lists all snapshots (`GET /api/diagrams/{id}/versions`) ordered newest-first. Each entry shows version number, timestamp, node/edge counts. Hover reveals a Restore button.

Restore flow: `GET /api/diagrams/{id}/versions/{num}` → `loadDiagram({ id, title, data })` → `markDirty()` → `fitView()` → panel closes. User must save to persist.

List auto-refreshes when `version` in `diagramStore` changes (i.e. after every save). `setVersion()` is called with the API response after both `createDiagram` and `updateDiagram`.

## Export

JSON export: direct serialization of `diagram.data`, no Playwright needed.
PNG/SVG export: Playwright navigates to `/export-render/{id}?token={token}` (short-lived Redis token), screenshots the React Flow canvas at 3200×1800 with `device_scale_factor=2` (effective 6400×3600). The `ExportRender` page renders the diagram full-screen with no UI chrome.

SVG export embeds the PNG as a base64 `<image>` inside an SVG wrapper — not true vector, because React Flow renders nodes as HTML (not SVG shapes). The result is valid SVG openable in browsers and Inkscape.

## Workflow

After every change, commit with a clear git message describing what changed and why.

## Known Constraints

- `httpx` must be pinned to `0.27.2` — newer versions break the `anthropic` SDK (`proxies` argument conflict).
- `npm ci` requires a lockfile; `Dockerfile.dev` uses `npm install` instead. `frontend/package-lock.json` is committed.
- Alembic `server_default` for JSONB columns must use `sa.text("'{}'")`  not a plain string — plain strings get double-quoted by SQLAlchemy.
- Playwright: do NOT use `playwright install --with-deps` in Docker slim images — font packages (`ttf-unifont`, `ttf-ubuntu-font-family`) are missing. Instead install Chromium deps via `apt-get` manually and run `playwright install chromium`.
- `FRONTEND_URL` in `.env` must be `http://frontend:5173` (container hostname), not `localhost`, so Playwright can reach the frontend from inside the backend container.
- Vite must have `allowedHosts: ["frontend"]` in `server.allowedHosts` (`vite.config.js`) so Playwright requests are not blocked by the host check.
