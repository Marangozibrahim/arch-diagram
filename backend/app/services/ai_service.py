import json
import re
import uuid
from datetime import datetime, timezone

import redis.asyncio as aioredis
import anthropic

from app.config import settings
from app.schemas.ai import GenerateResponse, LayoutHints
from app.schemas.diagram import DiagramData, DiagramEdge, DiagramNode
from app.services.redis_service import get_cached_generation, set_cached_generation

_client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)

_SYSTEM_PROMPT = """\
You are a system architecture diagram generator. Convert plain English descriptions of software \
systems into structured JSON diagrams.

RULES:
1. Return ONLY valid JSON — no markdown fences, no explanation, no extra text.
2. Every node MUST have a meaningful "description" field (1-2 sentences about its specific role).
3. Use type-specific "properties" for each node:
   - service: technology, language, port, replicas
   - database: engine (PostgreSQL/MySQL/MongoDB/etc), version, storage_type
   - cache: engine (Redis/Memcached), eviction_policy
   - queue: engine (Kafka/RabbitMQ/SQS/etc), ordering_guarantee
   - gateway: technology (Kong/Nginx/AWS API GW/etc), auth_method
   - load_balancer: algorithm (round-robin/least-conn/ip-hash), health_check_interval_s
   - cdn: provider (CloudFront/Cloudflare/etc), cache_ttl_s
   - storage: provider (S3/GCS/Azure Blob/etc), access_pattern
   - function: runtime (Python/Node/etc), trigger_type
   - auth: provider (Auth0/Keycloak/JWT/etc), protocol
   - monitoring: tool (Prometheus/Datadog/Grafana/etc), alert_channels
4. Edge labels must describe the actual protocol and operation (e.g. "REST GET /users", "Publishes OrderCreated").
5. layout_hints.direction: "LR" for pipelines/request flows, "TB" for layered/tiered architectures.
6. Node count: minimum 3, maximum 30. If description is vague, add realistic infrastructure \
(monitoring, load balancer, CDN) to make it production-grade.
7. icon_type must be one of: server, database, zap, git-merge, shield, git-branch, globe, monitor, \
hard-drive, code, link, lock, activity
8. style.color_scheme by type: service=blue, database=green, cache=yellow, queue=orange, \
gateway=purple, load_balancer=indigo, cdn=sky, client=slate, storage=stone, function=teal, \
external=gray, auth=rose, monitoring=amber

VALID NODE TYPES: service, database, cache, queue, gateway, load_balancer, cdn, client, storage, \
function, external, auth, monitoring

OUTPUT SCHEMA (strict):
{
  "nodes": [
    {
      "id": "string",
      "type": "one of the valid types above",
      "label": "short name",
      "description": "1-2 sentences about role",
      "icon_type": "lucide icon name from the list above",
      "position": {"x": 0, "y": 0},
      "properties": {},
      "style": {"color_scheme": "color name"}
    }
  ],
  "edges": [
    {
      "id": "string",
      "source": "node id",
      "target": "node id",
      "edge_type": "sync|async|data_flow|dependency",
      "label": "protocol + operation",
      "description": "what this connection does",
      "properties": {"protocol": "...", "auth": "..."},
      "animated": false
    }
  ],
  "layout_hints": {
    "direction": "LR",
    "groups": [{"label": "group name", "node_ids": ["id1", "id2"]}]
  },
  "architecture_summary": "2-3 sentences describing what was generated"
}\
"""


def _build_user_message(prompt: str, existing: DiagramData | None) -> str:
    if existing and existing.nodes:
        node_summary = ", ".join(f"{n.type}:{n.label}" for n in existing.nodes[:20])
        return (
            f"Extend or modify this existing architecture diagram.\n"
            f"Existing components: {node_summary}\n\n"
            f"User request: {prompt}\n\n"
            f"Keep unchanged components. Add, modify, or remove only what the request asks for."
        )
    return f"Generate a system architecture diagram for: {prompt}"


def _extract_json(text: str) -> dict:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        return json.loads(match.group())
    raise ValueError("No valid JSON found in response")


def _stable_ids(raw: dict) -> dict:
    id_map: dict[str, str] = {}
    for node in raw.get("nodes", []):
        old = node["id"]
        new = str(uuid.uuid4())
        id_map[old] = new
        node["id"] = new
    for edge in raw.get("edges", []):
        edge["id"] = str(uuid.uuid4())
        edge["source"] = id_map.get(edge["source"], edge["source"])
        edge["target"] = id_map.get(edge["target"], edge["target"])
    return raw


def _cap_nodes(raw: dict, limit: int) -> dict:
    if len(raw.get("nodes", [])) > limit:
        allowed_ids = {n["id"] for n in raw["nodes"][:limit]}
        raw["nodes"] = raw["nodes"][:limit]
        raw["edges"] = [
            e for e in raw.get("edges", [])
            if e["source"] in allowed_ids and e["target"] in allowed_ids
        ]
    return raw


async def generate_diagram(
    prompt: str,
    existing: DiagramData | None,
    redis: aioredis.Redis,
) -> GenerateResponse:
    cache_key_prompt = prompt if not existing else f"{prompt}|existing"
    cached = await get_cached_generation(redis, cache_key_prompt)
    if cached:
        data = json.loads(cached)
        resp = GenerateResponse(**data)
        resp.cached = True
        return resp

    user_message = _build_user_message(prompt, existing)

    message = _client.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=4096,
        system=[
            {
                "type": "text",
                "text": _SYSTEM_PROMPT,
                "cache_control": {"type": "ephemeral"},
            }
        ],
        messages=[{"role": "user", "content": user_message}],
        extra_headers={"anthropic-beta": "prompt-caching-2024-07-31"},
    )

    raw_text = message.content[0].text
    raw = _extract_json(raw_text)
    raw = _stable_ids(raw)
    raw = _cap_nodes(raw, settings.MAX_DIAGRAM_NODES)

    now_iso = datetime.now(timezone.utc).isoformat()
    for node in raw.get("nodes", []):
        node.setdefault("position", {"x": 0, "y": 0})
        node.setdefault("properties", {})
        node.setdefault("style", {"color_scheme": "blue"})
        node.setdefault("description", "")
        node.setdefault("icon_type", "server")

    for edge in raw.get("edges", []):
        edge.setdefault("edge_type", "sync")
        edge.setdefault("label", "")
        edge.setdefault("description", "")
        edge.setdefault("properties", {})
        edge.setdefault("animated", False)

    nodes = [DiagramNode(**n) for n in raw.get("nodes", [])]
    edges = [DiagramEdge(**e) for e in raw.get("edges", [])]
    layout_hints = LayoutHints(**raw.get("layout_hints", {}))
    summary = raw.get("architecture_summary", "")

    response = GenerateResponse(
        nodes=nodes,
        edges=edges,
        layout_hints=layout_hints,
        architecture_summary=summary,
        cached=False,
    )

    await set_cached_generation(redis, cache_key_prompt, response.model_dump_json())
    return response
