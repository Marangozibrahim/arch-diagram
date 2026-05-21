import { ReactFlow, Background, MiniMap, Panel, useReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useRef } from "react";
import { useDiagramStore } from "../../store/diagramStore";
import { useUIStore } from "../../store/uiStore";
import { useCollabStore } from "../../store/collaborationStore";
import { COMPONENT_TYPES } from "../../utils/componentTypes";
import RemoteCursors from "./overlays/RemoteCursors";
import AIChatFAB from "../chat/AIChatFAB";

import ServiceNode from "./nodes/ServiceNode";
import DatabaseNode from "./nodes/DatabaseNode";
import CacheNode from "./nodes/CacheNode";
import QueueNode from "./nodes/QueueNode";
import GatewayNode from "./nodes/GatewayNode";
import LoadBalancerNode from "./nodes/LoadBalancerNode";
import CDNNode from "./nodes/CDNNode";
import ClientNode from "./nodes/ClientNode";
import StorageNode from "./nodes/StorageNode";
import FunctionNode from "./nodes/FunctionNode";
import ExternalNode from "./nodes/ExternalNode";
import AuthNode from "./nodes/AuthNode";
import MonitoringNode from "./nodes/MonitoringNode";
import SyncEdge from "./edges/SyncEdge";
import AsyncEdge from "./edges/AsyncEdge";
import NodePropertiesPanel from "./overlays/NodePropertiesPanel";
import EdgePropertiesPanel from "./overlays/EdgePropertiesPanel";

// CRITICAL: defined outside component — stable reference prevents node remounts
const NODE_TYPES = {
  serviceNode: ServiceNode,
  databaseNode: DatabaseNode,
  cacheNode: CacheNode,
  queueNode: QueueNode,
  gatewayNode: GatewayNode,
  load_balancerNode: LoadBalancerNode,
  cdnNode: CDNNode,
  clientNode: ClientNode,
  storageNode: StorageNode,
  functionNode: FunctionNode,
  externalNode: ExternalNode,
  authNode: AuthNode,
  monitoringNode: MonitoringNode,
};

const EDGE_TYPES = {
  syncEdge: SyncEdge,
  asyncEdge: AsyncEdge,
};

const COLOR_MAP = { blue: "#3b82f6", green: "#22c55e", yellow: "#eab308", orange: "#f97316", purple: "#a855f7", indigo: "#6366f1", sky: "#0ea5e9", slate: "#64748b", stone: "#78716c", teal: "#14b8a6", gray: "#6b7280", rose: "#f43f5e", amber: "#f59e0b" };

function resolvedDark(theme) {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export default function DiagramCanvas() {
  const nodes = useDiagramStore((s) => s.nodes);
  const edges = useDiagramStore((s) => s.edges);
  const onNodesChange = useDiagramStore((s) => s.onNodesChange);
  const onEdgesChange = useDiagramStore((s) => s.onEdgesChange);
  const onConnect = useDiagramStore((s) => s.onConnect);
  const addNode = useDiagramStore((s) => s.addNode);
  const setViewport = useDiagramStore((s) => s.setViewport);
  const commitNodePositions = useDiagramStore((s) => s.commitNodePositions);
  const deleteNodes = useDiagramStore((s) => s.deleteNodes);
  const deleteEdges = useDiagramStore((s) => s.deleteEdges);
  const setSelectedNode = useUIStore((s) => s.setSelectedNode);
  const setSelectedEdge = useUIStore((s) => s.setSelectedEdge);
  const selectedNodeId = useUIStore((s) => s.selectedNodeId);
  const selectedEdgeId = useUIStore((s) => s.selectedEdgeId);
  const theme = useUIStore((s) => s.theme);
  const sendWs = useCollabStore((s) => s.sendWs);

  const isDark = resolvedDark(theme);

  const reactFlowWrapper = useRef(null);
  const lastCursor = useRef(0);
  const { screenToFlowPosition } = useReactFlow();

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData("application/reactflow");
      if (!raw) return;
      const { type } = JSON.parse(raw);
      const meta = COMPONENT_TYPES[type];
      if (!meta) return;

      const position = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const id = crypto.randomUUID();
      const newNode = {
        id,
        type: `${type}Node`,
        position,
        data: {
          id,
          type,
          label: meta.label,
          description: meta.description,
          icon_type: meta.icon_type,
          properties: { ...meta.defaultProperties },
          style: { color_scheme: meta.color },
        },
      };
      addNode(newNode);
      sendWs?.("add_node", newNode);
    },
    [screenToFlowPosition, addNode, sendWs]
  );

  const handleNodesChange = useCallback(
    (changes) => {
      const removes = changes.filter((c) => c.type === "remove");
      const others = changes.filter((c) => c.type !== "remove");
      // Route removes through history-aware deleteNodes so undo works
      if (removes.length) {
        const ids = removes.map((c) => c.id);
        deleteNodes(ids);
        ids.forEach((id) => sendWs?.("delete_node", { id }));
      }
      if (others.length) onNodesChange(others);
    },
    [onNodesChange, deleteNodes, sendWs]
  );

  const handleEdgesChange = useCallback(
    (changes) => {
      const removes = changes.filter((c) => c.type === "remove");
      const others = changes.filter((c) => c.type !== "remove");
      // Route removes through history-aware deleteEdges so undo works
      if (removes.length) {
        const ids = removes.map((c) => c.id);
        deleteEdges(ids);
        ids.forEach((id) => sendWs?.("delete_edge", { id }));
      }
      if (others.length) onEdgesChange(others);
    },
    [onEdgesChange, deleteEdges, sendWs]
  );

  const handleConnect = useCallback(
    (connection) => {
      const edgeId = crypto.randomUUID();
      onConnect(connection, edgeId);
      sendWs?.("add_edge", {
        id: edgeId,
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle,
        targetHandle: connection.targetHandle,
        type: "syncEdge",
        data: { edge_type: "sync", label: "", description: "", properties: {} },
      });
    },
    [onConnect, sendWs]
  );

  const handleDragStop = useCallback(() => {
    commitNodePositions();
    const currentNodes = useDiagramStore.getState().nodes;
    sendWs?.("commit_positions", {
      nodes: currentNodes.map((n) => ({ id: n.id, position: n.position })),
    });
  }, [commitNodePositions, sendWs]);

  const handleMouseMove = useCallback(
    (e) => {
      const now = Date.now();
      if (now - lastCursor.current < 50) return;
      lastCursor.current = now;
      const { x, y } = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      sendWs?.("cursor_move", { x, y });
    },
    [screenToFlowPosition, sendWs]
  );

  const selectedCount = nodes.filter((n) => n.selected).length;

  const onNodeClick = useCallback(
    (_, node) => setSelectedNode(node.id),
    [setSelectedNode]
  );

  const onEdgeClick = useCallback(
    (_, edge) => setSelectedEdge(edge.id),
    [setSelectedEdge]
  );

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setSelectedEdge(null);
  }, [setSelectedNode, setSelectedEdge]);

  return (
    <div className="fixed inset-0" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onNodeDragStop={handleDragStop}
        onSelectionDragStop={handleDragStop}
        onMoveEnd={(_, vp) => setViewport(vp)}
        onMouseMove={handleMouseMove}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
        deleteKeyCode="Delete"
        multiSelectionKeyCode="Shift"
        selectionOnDrag
        selectionMode="partial"
        connectionRadius={60}
        selectionBoxStyle={{ border: "none", background: "transparent" }}
        proOptions={{ hideAttribution: true }}
        className={isDark ? "bg-zinc-950" : "bg-slate-200"}
      >
        <Background gap={20} color={isDark ? "#27272a" : "#cbd5e1"} />
        <Panel position="bottom-right" style={{ marginBottom: "181px" }}>
          <AIChatFAB />
        </Panel>
        <MiniMap
          style={
            isDark
              ? {
                  backgroundColor: "#09090b",
                  borderColor: "#3f3f46",
                  boxShadow: "0 4px 6px -1px rgba(0,0,0,0.4)",
                }
              : undefined
          }
          nodeColor={(n) => COLOR_MAP[COMPONENT_TYPES[n.data?.type]?.color] || "#94a3b8"}
          maskColor={isDark ? "rgba(0,0,0,0.6)" : undefined}
        />
      </ReactFlow>
      <RemoteCursors />
      {selectedNodeId && selectedCount === 1 && <NodePropertiesPanel />}
      {selectedEdgeId && <EdgePropertiesPanel />}
    </div>
  );
}
