import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


NodeType = Literal[
    "service", "database", "cache", "queue", "gateway",
    "load_balancer", "cdn", "client", "storage", "function",
    "external", "auth", "monitoring",
]

EdgeType = Literal["sync", "async", "data_flow", "dependency"]


class NodePosition(BaseModel):
    x: float = 0
    y: float = 0


class NodeStyle(BaseModel):
    color_scheme: str = "blue"


class DiagramNode(BaseModel):
    id: str
    type: NodeType
    label: str
    description: str = ""
    icon_type: str = "server"
    position: NodePosition = Field(default_factory=NodePosition)
    properties: dict[str, Any] = Field(default_factory=dict)
    style: NodeStyle = Field(default_factory=NodeStyle)


class DiagramEdge(BaseModel):
    id: str
    source: str
    target: str
    edge_type: EdgeType = "sync"
    label: str = ""
    description: str = ""
    properties: dict[str, Any] = Field(default_factory=dict)
    animated: bool = False


class DiagramViewport(BaseModel):
    x: float = 0
    y: float = 0
    zoom: float = 1.0


class DiagramMeta(BaseModel):
    generated_by: str = ""
    prompt: str = ""
    layout: str = "dagre-lr"
    generated_at: str = ""


class DiagramData(BaseModel):
    nodes: list[DiagramNode] = Field(default_factory=list)
    edges: list[DiagramEdge] = Field(default_factory=list)
    viewport: DiagramViewport = Field(default_factory=DiagramViewport)
    meta: DiagramMeta = Field(default_factory=DiagramMeta)


class DiagramCreate(BaseModel):
    title: str = Field(..., max_length=255)
    description: str | None = None
    data: DiagramData = Field(default_factory=DiagramData)


class DiagramUpdate(BaseModel):
    title: str | None = Field(None, max_length=255)
    description: str | None = None
    data: DiagramData | None = None
    thumbnail: str | None = None


class DiagramOut(BaseModel):
    id: uuid.UUID
    title: str
    description: str | None
    data: DiagramData
    thumbnail: str | None
    version: int
    created_at: datetime
    updated_at: datetime
    user_id: uuid.UUID | None = None

    model_config = {"from_attributes": True}


class ShareTokenOut(BaseModel):
    token: str | None
    has_token: bool


class DiagramVersionOut(BaseModel):
    id: uuid.UUID
    diagram_id: uuid.UUID
    version_num: int
    data: DiagramData
    snapshot_at: datetime

    model_config = {"from_attributes": True}
