"""Runtime store for events posted to POST /log.

The seed set in data/events.py is read-only fixture data. Anything your projects
post lands here. If UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set,
records go to a Redis list called telemetry:events and survive a cold start.
Without them the records live in this process only and disappear when the
serverless function is recycled, which is fine for a smoke test but not a tracker.
"""

import json
import os
import urllib.parse
import urllib.request

KEY = "telemetry:events"
_MEMORY = []
_LOADED = False


def persistent():
    return bool(os.environ.get("UPSTASH_REDIS_REST_URL") and os.environ.get("UPSTASH_REDIS_REST_TOKEN"))


def _redis(*parts):
    url = os.environ.get("UPSTASH_REDIS_REST_URL")
    token = os.environ.get("UPSTASH_REDIS_REST_TOKEN")
    if not url or not token:
        return None
    path = "/".join(urllib.parse.quote(str(p), safe="") for p in parts)
    req = urllib.request.Request(
        url.rstrip("/") + "/" + path,
        headers={"Authorization": "Bearer " + token},
    )
    try:
        with urllib.request.urlopen(req, timeout=4) as res:
            return json.loads(res.read().decode("utf-8")).get("result")
    except Exception:
        return None


def _load():
    global _LOADED
    if _LOADED:
        return
    _LOADED = True
    items = _redis("LRANGE", KEY, "0", "-1")
    if isinstance(items, list):
        for raw in items:
            try:
                _MEMORY.append(json.loads(raw))
            except Exception:
                continue


def all_events(seed):
    """Seed rows first, then whatever has been posted, oldest first."""
    _load()
    return list(seed) + [dict(e) for e in _MEMORY]


def next_id(seed):
    _load()
    ids = [int(e.get("id", 0)) for e in list(seed) + _MEMORY]
    return (max(ids) if ids else 0) + 1


def append_event(record):
    """Keep the record in memory and, when configured, in Redis.

    Returns (stored, persisted).
    """
    _load()
    _MEMORY.append(record)
    if not persistent():
        return True, False
    stored = _redis("RPUSH", KEY, json.dumps(record))
    return True, stored is not None
