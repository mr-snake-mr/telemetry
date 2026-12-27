"""Drop-in logger for Python services.

    from logger_hook import log_event
    log_event("rag_qa", "query", "success", latency_ms=412.5, metadata={"chunks": 6})

It posts to the telemetry API and swallows every error, so a dead collector can
never take the calling request down with it.
"""

import json
import time
import urllib.request

ENDPOINT = "https://telemetry-black.vercel.app/log"


def log_event(project_name, event_type, status="success", latency_ms=0.0, metadata=None, user_id="service"):
    payload = {
        "project_name": project_name,
        "event_type": event_type,
        "status": status,
        "latency_ms": float(latency_ms or 0.0),
        "user_id": user_id,
        "metadata": metadata or {},
    }
    try:
        req = urllib.request.Request(
            ENDPOINT,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=3) as res:
            return json.loads(res.read().decode("utf-8"))
    except Exception as exc:  # never raise from telemetry
        return {"ok": False, "error": str(exc)}


class timed:
    """with timed() as t: ... ; log_event(..., latency_ms=t.ms)"""

    def __enter__(self):
        self.start = time.perf_counter()
        return self

    def __exit__(self, *exc):
        self.ms = (time.perf_counter() - self.start) * 1000
        return False
