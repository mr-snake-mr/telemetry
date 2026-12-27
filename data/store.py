"""Runtime store for events posted to POST /log.

Seed events live in data/events.py and never change. Anything your projects post
lands here, in one of three backends, picked at call time:

1. Upstash Redis, when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set.
   Durable, ordered, no expiry.
2. A public ntfy.sh topic, when no Redis is configured. No signup needed, but ntfy
   only keeps messages for about twelve hours, so this is a rolling window.
3. Process memory, when neither of the above answers. Lost on a cold start.

The dashboard reads seed rows plus whatever this store returns, so a freshly
posted event shows up on the next page load.
"""

import json
import os
import urllib.parse
import urllib.request

KEY = "telemetry:events"
NTFY = "https://ntfy.sh/"
TOPIC = os.environ.get("TELEMETRY_TOPIC", "telemetry-black-mrsm-ledger-7q2")

_MEMORY = []
_LOADED = False


def _upstash():
    return bool(os.environ.get("UPSTASH_REDIS_REST_URL") and os.environ.get("UPSTASH_REDIS_REST_TOKEN"))


def persistent():
    return _upstash()


def _redis(*parts):
    url = os.environ.get("UPSTASH_REDIS_REST_URL")
    token = os.environ.get("UPSTASH_REDIS_REST_TOKEN")
    if not url or not token:
        return None
    path = "/".join(urllib.parse.quote(str(p), safe="") for p in parts)
    req = urllib.request.Request(url.rstrip("/") + "/" + path, headers={"Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req, timeout=4) as res:
            return json.loads(res.read().decode("utf-8")).get("result")
    except Exception:
        return None


def _ntfy_publish(record):
    try:
        req = urllib.request.Request(
            NTFY + TOPIC,
            data=json.dumps(record).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=4) as res:
            res.read()
        return True
    except Exception:
        return False


def _ntfy_read():
    try:
        with urllib.request.urlopen(NTFY + TOPIC + "/json?poll=1&since=12h", timeout=5) as res:
            body = res.read().decode("utf-8", "ignore")
    except Exception:
        return []

    found = []
    for line in body.splitlines():
        try:
            wrapper = json.loads(line)
            msg = json.loads(wrapper.get("message", "null"))
        except Exception:
            continue
        if isinstance(msg, dict) and "id" in msg and "project_name" in msg:
            found.append(msg)

    found.sort(key=lambda m: int(m.get("id", 0)))
    seen, unique = set(), []
    for m in found:
        if m["id"] in seen:
            continue
        seen.add(m["id"])
        unique.append(m)
    return unique


def _load():
    global _LOADED
    if _LOADED:
        return
    _LOADED = True

    if _upstash():
        items = _redis("LRANGE", KEY, "0", "-1")
        if isinstance(items, list):
            for raw in items:
                try:
                    _MEMORY.append(json.loads(raw))
                except Exception:
                    continue
        return

    for record in _ntfy_read():
        _MEMORY.append(record)


def all_events(seed):
    """Seed rows first, then posted events, oldest first."""
    _load()
    return list(seed) + [dict(e) for e in _MEMORY]


def next_id(seed):
    _load()
    ids = [int(e.get("id", 0)) for e in list(seed) + _MEMORY]
    return (max(ids) if ids else 0) + 1


def append_event(record):
    """Store the record. Returns (stored, persisted, backend)."""
    _load()
    _MEMORY.append(record)

    if _upstash():
        ok = _redis("RPUSH", KEY, json.dumps(record)) is not None
        return True, ok, "upstash"

    ok = _ntfy_publish(record)
    return True, ok, "ntfy" if ok else "memory"
