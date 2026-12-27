(function () {
  "use strict";

  const NAMES = {
    url_shortener: "URL shortener",
    freshness_indicator: "Freshness indicator",
    rag_qa: "RAG QA"
  };
  const BASE_COLORS = {
    url_shortener: "#2563EB",
    freshness_indicator: "#D97706",
    rag_qa: "#0D9488"
  };
  const EXTRA_COLORS = ["#7C3AED", "#0891B2", "#65A30D", "#DB2777"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const state = {
    events: [],
    summary: [],
    projects: [],
    health: null,
    overview: null,
    filter: "all",
    status: "all",
    q: "",
    sortKey: "total_events",
    sortDir: "desc",
    open: null
  };

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  const int = (n) => Number(n || 0).toLocaleString("en-US");
  const ms = (n) => {
    n = Number(n || 0);
    return (n >= 1000 ? Math.round(n).toLocaleString("en-US") : n.toFixed(1)) + " ms";
  };
  const pct = (n) => (Math.round(Number(n || 0) * 10) / 10) + "%";

  const colorMap = Object.assign({}, BASE_COLORS);
  const colorOf = (p) => {
    if (!colorMap[p]) colorMap[p] = EXTRA_COLORS[Object.keys(colorMap).length % EXTRA_COLORS.length];
    return colorMap[p];
  };
  const nameOf = (p) => NAMES[p] || String(p).replace(/_/g, " ");

  function when(ts) {
    const s = String(ts || "");
    const parts = s.slice(0, 10).split("-");
    if (parts.length !== 3) return s;
    return parts[2] + " " + MONTHS[Number(parts[1]) - 1] + " " + parts[0] + " " + s.slice(11, 16);
  }
  function shortDate(ts) {
    const s = String(ts || "");
    const parts = s.slice(0, 10).split("-");
    if (parts.length !== 3) return s;
    return parts[2] + " " + MONTHS[Number(parts[1]) - 1] + " " + parts[0];
  }
  const hourOf = (ts) => {
    const h = parseInt(String(ts || "").slice(11, 13), 10);
    return isNaN(h) ? 0 : h;
  };

  function detailOf(e) {
    const m = e.metadata || {};
    const bits = [];
    if (m.error) bits.push("error: " + m.error);
    if (m.short_code) bits.push(m.short_code + " → " + String(m.original_url || "").replace(/^https?:\/\//, ""));
    if (m.predicted_label != null) {
      bits.push(String(m.predicted_label) + (m.confidence_score != null ? " · conf " + Number(m.confidence_score).toFixed(2) : ""));
    }
    if (m.question) {
      const q = String(m.question);
      bits.push("\u201c" + q.slice(0, 72) + (q.length > 72 ? "\u2026" : "") + "\u201d");
    }
    if (m.num_chunks_retrieved != null) bits.push(m.num_chunks_retrieved + " chunks");
    if (m.tokens_used != null) bits.push(m.tokens_used + " tokens");
    if (m.embedding_model) bits.push(m.embedding_model);
    if (m.filename) bits.push(m.filename);
    if (m.country || m.browser || m.device) {
      bits.push([m.country, m.browser, m.device].filter(Boolean).join(" · "));
    }
    if (m.model_version) bits.push(m.model_version);
    else if (m.model) bits.push(m.model);
    if (m.images_count != null) bits.push(m.images_count + (m.images_count === 1 ? " image" : " images"));
    if (m.num_pages != null) bits.push(m.num_pages + " pages");
    if (m.file_size_mb != null) bits.push(m.file_size_mb + " MB");

    if (!bits.length) {
      const keys = Object.keys(m).slice(0, 3);
      return keys.map((k) => k + ": " + String(m[k]).slice(0, 40)).join(" · ");
    }
    return bits.join(" · ");
  }

  async function getJSON(path) {
    const res = await fetch(path, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(path + " returned " + res.status);
    return res.json();
  }

  async function load() {
    const alertBox = $("alert");
    const grab = (path) => getJSON(path).catch(() => null);
    const fetched = await Promise.all([
      grab("/api"),
      grab("/health"),
      grab("/projects"),
      grab("/summary"),
      grab("/events?limit=1000")
    ]);
    const [overview, health, projects, summary, events] = fetched;
    const names = ["/api", "/health", "/projects", "/summary", "/events"];
    const missing = fetched.map((v, i) => (v ? null : names[i])).filter(Boolean);

    if (!events || !Array.isArray(events.events)) {
      alertBox.hidden = false;
      alertBox.replaceChildren(
        el("span", null, "Could not read the API" + (missing.length ? " (" + missing.join(", ") + ")" : "") + ". Check the service, then try again."),
        Object.assign(el("button", "btn", "Retry"), { type: "button", onclick: load })
      );
      return;
    }

    alertBox.hidden = missing.length === 0;
    if (missing.length) {
      alertBox.replaceChildren(
        el("span", null, "Partial response: " + missing.join(", ") + " did not answer. Showing what came back."),
        Object.assign(el("button", "btn", "Retry"), { type: "button", onclick: load })
      );
    }

    state.overview = overview;
    state.health = health;
    state.projects = projects ? projects.connected_projects || [] : [];
    state.summary = summary ? summary.projects || [] : [];
    state.events = events.events.slice();
    state.open = null;

    renderMeta();
    renderMetrics();
    renderProjects();
    renderLegend();
    renderHours();
    renderLatency();
    renderFootnote();
    renderChips();
    renderEvents();
    renderEndpoints();
  }

  function renderMeta() {
    const h = state.health || {};
    const o = state.overview || {};
    const status = String(h.status || "unknown").split(" ")[0];
    const healthy = /health/i.test(status);

    $("m-status").textContent = status;
    $("top-pill").classList.toggle("bad", !healthy);
    $("top-version").textContent = "v" + (h.api_version || o.version || "—");

    const clock = new Date().toLocaleTimeString("en-GB");
    $("read-at").textContent = (h.uptime ? "uptime " + h.uptime + " · " : "") + "read " + clock;
  }

  function renderMetrics() {
    const ev = state.events;
    const total = ev.length;
    const ok = ev.filter((e) => e.status === "success").length;
    const fail = total - ok;
    const lats = ev.map((e) => Number(e.latency_ms) || 0).sort((a, b) => a - b);
    const mean = total ? lats.reduce((a, b) => a + b, 0) / total : 0;
    const p95 = total ? lats[Math.min(total - 1, Math.max(0, Math.ceil(total * 0.95) - 1))] : 0;

    $("k-total").textContent = int(total);
    $("k-ok").textContent = int(ok);
    $("k-fail").textContent = int(fail);
    $("k-err").textContent = total ? pct((fail / total) * 100) : "—";
    $("k-mean").textContent = total ? ms(mean) : "—";
    $("k-p95").textContent = total ? ms(p95) : "—";
    $("projects-count").textContent = state.summary.length + " projects";
  }

  function renderProjects() {
    const rows = state.summary.slice();
    const key = state.sortKey;
    const dir = state.sortDir === "asc" ? 1 : -1;

    rows.sort((a, b) => {
      let av = a[key];
      let bv = b[key];
      if (key === "error_rate") {
        av = a["error_rate_%"];
        bv = b["error_rate_%"];
      }
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });

    const totalAll = Math.max(1, state.summary.reduce((sum, r) => sum + r.total_events, 0));
    const body = $("projects-body");
    body.replaceChildren();

    rows.forEach((r) => {
      const tr = el("tr", "row");
      tr.tabIndex = 0;
      tr.dataset.project = r.project_name;

      const nameCell = el("td");
      const swatch = el("span", "swatch");
      swatch.style.background = colorOf(r.project_name);
      nameCell.append(swatch, el("span", "p-name", nameOf(r.project_name)));

      const known = state.projects.find((p) => p.name === r.project_name);
      if (known) {
        nameCell.append(el("span", "p-sub", known.status + " · last seen " + shortDate(known.last_seen)));
      }

      const err = r["error_rate_%"] != null ? r["error_rate_%"] : 0;
      const share = el("td");
      const bar = el("span", "bar");
      const fill = el("i");
      fill.style.width = Math.min(100, (r.total_events / totalAll) * 100).toFixed(1) + "%";
      fill.style.background = colorOf(r.project_name);
      bar.append(fill);
      share.append(bar, el("span", "muted", " " + pct((r.total_events / totalAll) * 100)));

      tr.append(
        nameCell,
        el("td", "num", int(r.total_events)),
        el("td", "num", int(r.successes)),
        el("td", "num" + (r.failures ? " err" : ""), int(r.failures)),
        el("td", "num", pct(err)),
        el("td", "num", Number(r.avg_latency_ms || 0).toFixed(1)),
        share
      );

      tr.addEventListener("click", () => setProjectFilter(r.project_name));
      tr.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          setProjectFilter(r.project_name);
        }
      });
      body.append(tr);
    });
    markActiveRow();
  }

  function setProjectFilter(p) {
    state.filter = state.filter === p ? "all" : p;
    renderChips();
    renderEvents();
    markActiveRow();
  }

  function markActiveRow() {
    document.querySelectorAll("#projects-body tr").forEach((tr) => {
      tr.classList.toggle("is-on", tr.dataset.project === state.filter);
    });
  }

  function renderLegend() {
    const legend = $("legend");
    legend.replaceChildren();
    const names = [...new Set(state.events.map((e) => e.project_name))];
    names.forEach((n) => {
      const span = el("span");
      const dot = el("i");
      dot.style.background = colorOf(n);
      span.append(dot, el("span", null, nameOf(n)));
      legend.append(span);
    });
  }

  function renderHours() {
    const W = 520;
    const H = 168;
    const L = 26;
    const R = 4;
    const T = 10;
    const B = 22;
    const plotW = W - L - R;
    const plotH = H - T - B;
    const projects = [...new Set(state.events.map((e) => e.project_name))];

    const hours = Array.from({ length: 24 }, () => ({}));
    state.events.forEach((e) => {
      const h = hourOf(e.timestamp);
      hours[h][e.project_name] = (hours[h][e.project_name] || 0) + 1;
    });
    const totals = hours.map((stack) => Object.values(stack).reduce((a, b) => a + b, 0));
    const max = Math.max(1, ...totals);
    const slot = plotW / 24;
    const barW = Math.max(3, slot - 4);

    let svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Events per hour of day, stacked by project">';
    [0, 0.5, 1].forEach((f) => {
      const y = T + plotH * (1 - f);
      svg += '<line x1="' + L + '" y1="' + y + '" x2="' + (W - R) + '" y2="' + y + '" stroke="#EFEFEC"/>';
      svg += '<text x="' + (L - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + Math.round(max * f) + "</text>";
    });

    hours.forEach((stack, h) => {
      let y = T + plotH;
      projects.forEach((p) => {
        const n = stack[p] || 0;
        if (!n) return;
        const hh = (n / max) * plotH;
        y -= hh;
        const x = L + h * slot + (slot - barW) / 2;
        svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) +
          '" height="' + Math.max(1, hh - 1).toFixed(1) + '" rx="1" fill="' + colorOf(p) + '"/>';
      });
    });

    [0, 6, 12, 18, 23].forEach((h) => {
      const x = L + h * slot + slot / 2;
      svg += '<text x="' + x.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + String(h).padStart(2, "0") + "</text>";
    });
    svg += "</svg>";
    $("chart-hours").innerHTML = svg;
  }

  function renderLatency() {
    const W = 520;
    const H = 148;
    const L = 92;
    const R = 8;
    const T = 14;
    const B = 22;
    const plotW = W - L - R;
    const plotH = H - T - B;

    const projects = [...new Set(state.events.map((e) => e.project_name))];
    const values = state.events.map((e) => Math.max(5, Number(e.latency_ms) || 0));
    const max = Math.max(200, ...values) * 1.08;
    const min = 5;
    const xOf = (v) => L + (Math.log(v / min) / Math.log(max / min)) * plotW;

    let svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Latency per event on a log scale">';
    for (let t = 10; t < max; t *= 10) {
      const x = xOf(t);
      svg += '<line x1="' + x.toFixed(1) + '" y1="' + T + '" x2="' + x.toFixed(1) + '" y2="' + (T + plotH) + '" stroke="#EFEFEC"/>';
      svg += '<text x="' + x.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + t + "</text>";
    }

    const rowH = plotH / Math.max(1, projects.length);
    projects.forEach((p, i) => {
      const cy = T + i * rowH + rowH / 2;
      svg += '<text x="' + (L - 8) + '" y="' + (cy + 3).toFixed(1) + '" text-anchor="end">' + nameOf(p) + "</text>";

      let n = 0;
      state.events.forEach((e) => {
        if (e.project_name !== p) return;
        const v = Math.max(5, Number(e.latency_ms) || 0);
        const jitter = ((n * 37) % 7 - 3) * 1.1;
        n += 1;
        const x = xOf(v).toFixed(1);
        const y = (cy + jitter).toFixed(1);
        if (e.status === "failure") {
          svg += '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#FFFFFF" stroke="#DC2626" stroke-width="1.4"/>';
        } else {
          svg += '<circle cx="' + x + '" cy="' + y + '" r="3" fill="' + colorOf(p) + '" fill-opacity=".82"/>';
        }
      });
    });
    svg += '<text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">ms</text>';
    svg += "</svg>";
    $("chart-latency").innerHTML = svg;
  }

  function renderFootnote() {
    const ev = state.events;
    if (!ev.length) {
      $("foot-note").textContent = "";
      return;
    }
    const lats = ev.map((e) => Number(e.latency_ms) || 0).sort((a, b) => a - b);
    const mean = lats.reduce((a, b) => a + b, 0) / lats.length;
    const median = lats[Math.floor(lats.length / 2)];
    const stamps = ev.map((e) => String(e.timestamp)).sort();
    $("foot-note").textContent =
      "Mean " + ms(mean) + ", median " + ms(median) + " over " + ev.length + " events. " +
      "Recorded timestamps run from " + when(stamps[0]) + " to " + when(stamps[stamps.length - 1]) +
      "; hours are taken from the timestamp string as stored.";
  }

  function renderChips() {
    const wrap = $("proj-filter");
    const counts = {};
    state.events.forEach((e) => {
      counts[e.project_name] = (counts[e.project_name] || 0) + 1;
    });
    wrap.replaceChildren();

    const chip = (val, label) => {
      const b = el("button", null, label);
      b.type = "button";
      b.setAttribute("aria-pressed", String(state.filter === val));
      b.addEventListener("click", () => {
        state.filter = val;
        renderChips();
        renderEvents();
        markActiveRow();
      });
      return b;
    };

    wrap.append(chip("all", "All " + state.events.length));
    Object.keys(counts).forEach((n) => wrap.append(chip(n, nameOf(n) + " " + counts[n])));
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return state.events.filter((e) => {
      if (state.filter !== "all" && e.project_name !== state.filter) return false;
      if (state.status !== "all" && e.status !== state.status) return false;
      if (q && JSON.stringify(e).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function projectCell(p) {
    const td = el("td");
    const swatch = el("span", "swatch");
    swatch.style.background = colorOf(p);
    td.append(swatch, el("span", "p-name", nameOf(p)));
    return td;
  }

  function outcomeCell(status) {
    const td = el("td");
    const span = el("span", "out" + (status === "failure" ? " fail" : ""));
    span.append(el("i"), el("span", null, status));
    td.append(span);
    return td;
  }

  function detailRow(e) {
    const tr = el("tr", "detail");
    const td = el("td");
    td.colSpan = 7;
    const inner = el("div", "detail-inner");

    const left = el("div");
    left.append(el("h4", null, "Metadata"));
    const dl = el("dl", "kv");
    Object.keys(e.metadata || {}).forEach((k) => {
      dl.append(el("dt", null, k), el("dd", null, String(e.metadata[k])));
    });
    left.append(dl);

    const right = el("div");
    right.append(el("h4", null, "Record"));
    const pre = el("pre", null, JSON.stringify(e, null, 2));
    const copy = el("button", "btn copy", "Copy JSON");
    copy.type = "button";
    copy.addEventListener("click", () => {
      writeClipboard(JSON.stringify(e)).then((ok) => {
        copy.textContent = ok ? "Copied" : "Copy failed";
        setTimeout(() => (copy.textContent = "Copy JSON"), 1400);
      });
    });
    right.append(pre, copy);

    inner.append(left, right);
    td.append(inner);
    tr.append(td);
    return tr;
  }

  function renderEvents() {
    const rows = filtered();
    const body = $("events-body");
    body.replaceChildren();
    $("count").textContent = rows.length + " of " + state.events.length + " events";

    if (!rows.length) {
      const tr = el("tr");
      const td = el("td", "muted", "No events match these filters.");
      td.colSpan = 7;
      td.style.padding = "18px 14px";
      tr.append(td);
      body.append(tr);
      return;
    }

    rows.forEach((e) => {
      const open = state.open === e.id;
      const tr = el("tr", "row" + (open ? " is-on" : ""));
      tr.tabIndex = 0;
      tr.dataset.id = e.id;
      tr.setAttribute("aria-expanded", String(open));

      const detailCell = el("td", "detail-cell", detailOf(e));
      detailCell.title = detailOf(e);

      tr.append(
        el("td", "faint", String(e.id)),
        el("td", null, when(e.timestamp)),
        projectCell(e.project_name),
        el("td", "sans", String(e.event_type)),
        outcomeCell(e.status),
        el("td", "num", ms(e.latency_ms)),
        detailCell
      );

      const toggle = () => {
        state.open = state.open === e.id ? null : e.id;
        renderEvents();
        const again = document.querySelector('#events-body tr[data-id="' + e.id + '"]');
        if (again) again.focus();
      };
      tr.addEventListener("click", toggle);
      tr.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          toggle();
        }
      });

      body.append(tr);
      if (open) body.append(detailRow(e));
    });
  }

  function renderEndpoints() {
    const body = $("endpoints-body");
    body.replaceChildren();
    const eps = (state.overview && state.overview.endpoints) || {};

    Object.keys(eps).forEach((key) => {
      const bits = key.trim().split(/\s+/);
      const method = (bits.shift() || "").toUpperCase();
      const path = bits.join(" ");
      const tr = el("tr");
      const td = el("td");
      const badge = el("span", "method" + (method === "POST" ? " post" : ""), method);
      td.append(badge);
      tr.append(td, el("td", "path", path), el("td", "desc", eps[key]));
      body.append(tr);
    });
  }

  function writeClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    ta.remove();
    return Promise.resolve(ok);
  }

  function exportCSV() {
    const rows = filtered();
    const head = ["id", "timestamp", "project_name", "event_type", "status", "latency_ms", "detail", "metadata"];
    const esc = (v) => {
      const s = v == null ? "" : String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [head.join(",")];
    rows.forEach((e) => {
      lines.push(
        [e.id, e.timestamp, e.project_name, e.event_type, e.status, e.latency_ms, detailOf(e), JSON.stringify(e.metadata || {})]
          .map(esc)
          .join(",")
      );
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "telemetry-events.csv";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  document.querySelectorAll("#projects-table th[data-sort]").forEach((th) => {
    th.tabIndex = 0;
    const activate = () => {
      const key = th.dataset.sort;
      if (state.sortKey === key) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
      else {
        state.sortKey = key;
        state.sortDir = "desc";
      }
      document.querySelectorAll("#projects-table th").forEach((o) => o.removeAttribute("aria-sort"));
      th.setAttribute("aria-sort", state.sortDir === "asc" ? "ascending" : "descending");
      renderProjects();
    };
    th.addEventListener("click", activate);
    th.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        activate();
      }
    });
  });

  $("refresh").addEventListener("click", load);
  $("status-filter").addEventListener("change", (ev) => {
    state.status = ev.target.value;
    renderEvents();
  });
  $("q").addEventListener("input", (ev) => {
    state.q = ev.target.value;
    renderEvents();
  });
  $("csv").addEventListener("click", exportCSV);
  $("copy-curl").addEventListener("click", () => {
    const btn = $("copy-curl");
    writeClipboard($("curl").textContent).then((ok) => {
      btn.textContent = ok ? "Copied" : "Copy failed";
      setTimeout(() => (btn.textContent = "Copy"), 1400);
    });
  });

  load();
})();
