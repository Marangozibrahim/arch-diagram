from typing import Any

from pydantic import BaseModel, Field

from app.schemas.diagram import DiagramData, DiagramEdge, DiagramNode


class LayoutHintGroup(BaseModel):
    label: str
    node_ids: list[str]


class LayoutHints(BaseModel):
    direction: str = "LR"
    groups: list[LayoutHintGroup] = Field(default_factory=list)


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=2000)
    existing_diagram: DiagramData | None = None
    style_hints: dict[str, Any] = Field(default_factory=dict)


class GenerateResponse(BaseModel):
    nodes: list[DiagramNode]
    edges: list[DiagramEdge]
    layout_hints: LayoutHints = Field(default_factory=LayoutHints)
    architecture_summary: str = ""
    cached: bool = False
