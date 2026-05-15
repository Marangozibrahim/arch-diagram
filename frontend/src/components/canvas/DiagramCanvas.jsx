import { ReactFlow, Background, Controls, MiniMap, useReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useRef } from "react";
import { useDiagramStore } from "../../store/diagramStore";
import { useUIStore } from "../../store/uiStore";
import { COMPONENT_TYPES } from "../../utils/componentTypes";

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
  const setSelectedNode = useUIStore((s) => s.setSelectedNode);
  const setSelectedEdge = useUIStore((s) => s.setSelectedEdge);
  const selectedNodeId = useUIStore((s) => s.selectedNodeId);
  const selectedEdgeId = useUIStore((s) => s.selectedEdgeId);
  const theme = useUIStore((s) => s.theme);

  const isDark = resolvedDark(theme);

  const reactFlowWrapper = useRef(null);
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
      addNode({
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
      });
    },
    [screenToFlowPosition, addNode]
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
    <div className="relative flex-1 h-full" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onNodeDragStop={commitNodePositions}
        onSelectionDragStop={commitNodePositions}
        onMoveEnd={(_, vp) => setViewport(vp)}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
        deleteKeyCode="Delete"
        multiSelectionKeyCode="Shift"
        selectionOnDrag
        selectionMode="partial"
        connectionRadius={60}
        selectionBoxStyle={{ border: "none", background: "transparent" }}
        proOptions={{ hideAttribution: true }}
        className={isDark ? "bg-gray-950" : "bg-slate-200"}
      >
        <Background gap={20} color={isDark ? "#1e293b" : "#cbd5e1"} />
        <Controls />
        <MiniMap
          style={isDark ? { backgroundColor: "#0f172a" } : undefined}
          nodeColor={(n) => COLOR_MAP[COMPONENT_TYPES[n.data?.type]?.color] || "#94a3b8"}
        />
      </ReactFlow>
      {selectedNodeId && selectedCount === 1 && <NodePropertiesPanel />}
      {selectedEdgeId && <EdgePropertiesPanel />}
    </div>
  );
}
