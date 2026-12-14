# Telemetry - unified project analytics

One ingestion endpoint and one query surface for the projects on this account: the URL shortener, the freshness indicator and the RAG question-answering engine.

## API

FastAPI, deployed on Vercel as a single serverless function (`vercel.json` routes everything to `api/index.py`).

| Route | Purpose |
|---|---|
| `POST /log` | ingest one event (`EventPayload`) |
| `GET /` | service banner |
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
| `dashboard.py` | Streamlit dashboard (pandas, plotly) that reads the deployed API |
| `vercel.json` | build and route configuration |

## Running locally

```
pip install -r requirements.txt
uvicorn api.index:app --reload
streamlit run dashboard.py
```

## Note

The deployed root returns the service banner as JSON, not a dashboard. Run `dashboard.py` for the charts.