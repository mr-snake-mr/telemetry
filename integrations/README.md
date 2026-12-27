# Connecting your projects

Every site posts one event per action to `POST https://telemetry-black.vercel.app/log`.

## Browser pages

Add one line before `</body>`:

```html
<script src="https://telemetry-black.vercel.app/t.js" data-project="naga-adarsh-portfolio" defer></script>
```

The tracker sends a `view` event (with load time), a `click` event for outbound links,
and an `error` event for uncaught exceptions. Any extra action:

```js
window.telemetry.log("signup", "success", 120, { plan: "free" });
```

`data-project` is the name that shows up on the dashboard: `naga-adarsh-portfolio`,
`url_shortener`, `freshness_indicator`, `rag_qa`, `cleardeal`.

## Python services (FastAPI, Flask, Streamlit, HF Spaces)

Copy `logger_hook.py` next to your app and call it:

```python
from logger_hook import log_event

log_event("rag_qa", "query", "success", latency_ms=412.5, metadata={"chunks": 6})
```

It never raises: a telemetry failure must not break the page.

## Persistence

Records posted to `/log` are kept in the running serverless instance only, unless these
two environment variables are set on the Vercel project:

```
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
```

With them set, `POST /log` appends to the Redis list `telemetry:events` and the dashboard
reads seed rows plus that list. Without them the endpoint still answers with
`"persisted": false` and the event disappears on the next cold start.
