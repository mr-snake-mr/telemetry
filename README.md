# Telemetry - unified project analytics

<p align="center">
  <a href="https://telemetry-black.vercel.app/"><img src="https://img.shields.io/badge/LIVE_API-OPEN_THE_ENDPOINTS-00E676?style=for-the-badge&amp;labelColor=043C2A&amp;logo=googlechrome&amp;logoColor=white" alt="Open the live API" height="46"></a>
</p>

<h3 align="center"><a href="https://telemetry-black.vercel.app/">&#9654; Live API: telemetry-black.vercel.app</a></h3>

<p align="center"><sub>The root route returns a JSON service banner; the query routes are listed below.</sub></p>


One ingestion endpoint and one query surface for the projects on this account: the URL shortener, the freshness indicator and the RAG question-answering engine.

## API

FastAPI, deployed on Vercel as a single serverless function (`vercel.json` routes everything to `api/index.py`).

| Route | Purpose |
|---|---|
| `POST /log` | ingest one event (`EventPayload`) |
| `GET /` | dashboard page (HTML) |
| `GET /api` | service banner as JSON |
| `GET /health` | health check |
| `GET /projects` | projects that have reported |
| `GET /events` | all events |
| `GET /events/url_shortener` | shortener events, optional `status` filter |
| `GET /events/freshness_indicator` | freshness events, optional `status` filter |
| `GET /events/rag_qa` | RAG events |
| `GET /summary` | aggregate counts |

## Layout

| Path | Contents |
|---|---|
| `api/index.py` | FastAPI app, pydantic request models, route handlers |
| `data/events.py` | event storage and aggregation |
| `web/page.py` | generated: the dashboard HTML served at `/` |
| `app/` | frontend source: React Three Fiber, three.js shaders, GSAP, D3 |
| `scripts/build_page.py` | inlines `app/dist/index.html` into `web/page.py` |
| `dashboard.py` | Streamlit dashboard (pandas, plotly) that reads the deployed API |
| `vercel.json` | build and route configuration |

## Running locally

```
pip install -r requirements.txt
uvicorn api.index:app --reload
streamlit run dashboard.py
```

## Frontend

The root is a single page: a 3D field where every event is a bar placed by day (X), project lane (Z)
and latency (Y). Hover or click a bar to open its row; the lens in section 01 pins one project; the
brush in section 02 fences a latency range. Everything reads the JSON routes above.

Rebuild after editing `app/src`:

```
cd app && npm install && npm run build
cd .. && python scripts/build_page.py
```

`dashboard.py` is the older Streamlit view and still works locally against the deployed API.