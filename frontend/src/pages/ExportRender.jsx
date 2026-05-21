import { useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { ReactFlow, Background } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { getDiagram } from "../api/diagrams";
import { useDiagramStore } from "../store/diagramStore";

import ServiceNode from "../components/canvas/nodes/ServiceNode";
import DatabaseNode from "../components/canvas/nodes/DatabaseNode";
import CacheNode from "../components/canvas/nodes/CacheNode";
import QueueNode from "../components/canvas/nodes/QueueNode";
import GatewayNode from "../components/canvas/nodes/GatewayNode";
import LoadBalancerNode from "../components/canvas/nodes/LoadBalancerNode";
import CDNNode from "../components/canvas/nodes/CDNNode";
import ClientNode from "../components/canvas/nodes/ClientNode";
import StorageNode from "../components/canvas/nodes/StorageNode";
import FunctionNode from "../components/canvas/nodes/FunctionNode";
import ExternalNode from "../components/canvas/nodes/ExternalNode";
import AuthNode from "../components/canvas/nodes/AuthNode";
import MonitoringNode from "../components/canvas/nodes/MonitoringNode";
import SyncEdge from "../components/canvas/edges/SyncEdge";
import AsyncEdge from "../components/canvas/edges/AsyncEdge";

const NODE_TYPES = {
  serviceNode: ServiceNode, databaseNode: DatabaseNode, cacheNode: CacheNode,
  queueNode: QueueNode, gatewayNode: GatewayNode, load_balancerNode: LoadBalancerNode,
  cdnNode: CDNNode, clientNode: ClientNode, storageNode: StorageNode,
  functionNode: FunctionNode, externalNode: ExternalNode, authNode: AuthNode,
  monitoringNode: MonitoringNode,
};
const EDGE_TYPES = { syncEdge: SyncEdge, asyncEdge: AsyncEdge };

export default function ExportRender() {
  const { diagramId } = useParams();
  const [searchParams] = useSearchParams();
  const loadDiagram = useDiagramStore((s) => s.loadDiagram);
  const nodes = useDiagramStore((s) => s.nodes);
  const edges = useDiagramStore((s) => s.edges);

  useEffect(() => {
    const exportToken = searchParams.get("token");
    getDiagram(diagramId, null, exportToken).then(loadDiagram).catch(console.error);
  }, [diagramId]);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={20} color="#e2e8f0" />
      </ReactFlow>
    </div>
  );
}
