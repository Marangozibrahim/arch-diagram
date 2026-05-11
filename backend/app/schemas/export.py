import uuid
from typing import Literal

from pydantic import BaseModel


class ExportRequest(BaseModel):
    diagram_id: uuid.UUID
    format: Literal["png", "svg", "json"] = "png"
    viewport: dict | None = None
