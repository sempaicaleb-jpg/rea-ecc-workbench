"""Demo endpoints for the hosted preview of the REA-ECC Workbench.

The real Workbench orchestrates the REA and ECC toolchains installed in a
development sandbox (Ghidra, Kuna, jadx, WABT, mitmproxy, Claude Code). This
deployment has no such toolchain, so every response here replays a real
recorded run and every payload is flagged ``demo: true``.
"""

import itertools
import time
from typing import Any, Literal

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class Provider(BaseModel):
    id: str
    available: bool
    version: str | None = None


class ReaStatus(BaseModel):
    demo: bool = True
    cliVersion: str
    skill: str
    providers: list[Provider]


class ToolOutput(BaseModel):
    demo: bool = True
    output: str


class DemoStatus(BaseModel):
    demo: bool = True
    rea: ReaStatus
    ecc: ToolOutput
    mcp: ToolOutput


class DemoJobBundle(BaseModel):
    sizeKb: int
    records: int
    signals: dict[str, int]


class DemoJobSummary(BaseModel):
    view: dict[str, Any]


class DemoJob(BaseModel):
    id: str
    kind: str
    target: str
    status: Literal["done"]
    bundle: DemoJobBundle
    summary: DemoJobSummary


class DemoJobsList(BaseModel):
    demo: bool = True
    jobs: list[DemoJob]


class DemoJobRequest(BaseModel):
    kind: str = "rea-js"
    target: str = "demo-js"


class DemoJobCreated(BaseModel):
    demo: bool = True
    id: str
    kind: str
    target: str
    status: Literal["running"]


_DEMO_REA = ReaStatus(
    cliVersion="7.1.0",
    skill="aligned",
    providers=[
        Provider(id="ghidra", available=True, version="12.2"),
        Provider(id="kuna", available=True, version="1.1000"),
        Provider(id="jadx", available=True, version="1.5.7"),
        Provider(id="wabt", available=True, version="1.0.42"),
        Provider(id="ida", available=False),
        Provider(id="hopper", available=False),
    ],
)

_DEMO_ECC = ToolOutput(
    output="Readiness: ok\nplugin ecc@ecc v2.2.3 (72 agents, 328 skills, 99 commands)\n"
    "rules: common, typescript\nstore: sqlite (state.db)\n"
)

_DEMO_MCP = ToolOutput(output="rea: connected\ncontext7: connected\nplaywright: connected\nchrome-devtools: connected\n")

_DEMO_SUMMARY_VIEW: dict[str, Any] = {
    "predicate": "rea.analysis-view",
    "view": "summary",
    "parent": "ev_2cadc098",
    "target": "demo-js/src/app.js",
    "records": 1,
    "signals": {"secret": 10, "token": 21, "createHmac": 11, "endpoints": 8},
    "endpoints": ["GET /api/secret"],
    "notes": "Vue résumé officielle REA projetée depuis l'Evidence rea.javascript-application-analysis.",
}

_DEMO_JOB = DemoJob(
    id="demo-22fba97c",
    kind="rea-js",
    target="demo-js",
    status="done",
    bundle=DemoJobBundle(sizeKb=246, records=1, signals={"secret": 10, "token": 21, "createHmac": 11, "endpoints": 8}),
    summary=DemoJobSummary(view=_DEMO_SUMMARY_VIEW),
)

_counter = itertools.count(1)


@router.get("", operation_id="demo_status", summary="Console cards, replaying the sandbox's real state")
async def demo_status() -> DemoStatus:
    return DemoStatus(rea=_DEMO_REA, ecc=_DEMO_ECC, mcp=_DEMO_MCP)


@router.get("/jobs", operation_id="demo_list_jobs", summary="Recorded demo jobs")
async def demo_jobs() -> DemoJobsList:
    return DemoJobsList(jobs=[_DEMO_JOB])


@router.post("/jobs", operation_id="demo_create_job", summary="Accept a launch request, replay the recorded run")
async def demo_create_job(job: DemoJobRequest) -> DemoJobCreated:
    return DemoJobCreated(
        id=f"demo-{next(_counter):04d}-{int(time.time()) % 100000}",
        kind=job.kind,
        target=job.target,
        status="running",
    )


@router.get("/jobs/{job_id}", operation_id="demo_get_job", summary="One demo job, always the recorded finished run")
async def demo_job(job_id: str) -> DemoJob:
    return _DEMO_JOB.model_copy(update={"id": job_id})
