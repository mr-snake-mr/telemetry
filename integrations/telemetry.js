/* Telemetry tracker for browser pages.

   Add this before </body> and set data-project to the project name used by the API:

     <script src="https://telemetry-black.vercel.app/t.js" data-project="naga-adarsh-portfolio" defer></script>

   Posts one event per page view, one per outbound link click, and one for each
   uncaught error. Call window.telemetry.log(type, status, latency, metadata) yourself
   for anything else.

   The payload is small on purpose: no cookies, no user ids, nothing that identifies a person.
*/
(function () {
  var ENDPOINT = "https://telemetry-black.vercel.app/log";
  var script = document.currentScript;
  var project = (script && script.getAttribute("data-project")) || location.hostname;

  function session() {
    try {
      var k = "tel_sid";
      var v = sessionStorage.getItem(k);
      if (!v) {
        v = Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem(k, v);
      }
      return v;
    } catch (e) {
      return "anon";
    }
  }

  function send(type, status, latency, metadata) {
    var body = JSON.stringify({
      project_name: project,
      event_type: type,
      user_id: session(),
      latency_ms: Math.round((latency || 0) * 10) / 10,
      status: status,
      metadata: metadata || {}
    });

    if (navigator.sendBeacon && type !== "error") {
      try {
        if (navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }))) return;
      } catch (e) {}
    }

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body,
      keepalive: true,
      mode: "cors"
    }).catch(function () {});
  }

  window.telemetry = { log: send, project: project };

  // page view, with how long the page took to become usable
  function view() {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    var ms = nav ? nav.duration : 0;
    send("view", "success", ms, {
      path: location.pathname,
      referrer: document.referrer ? document.referrer.split("/")[2] : "direct",
      viewport: window.innerWidth + "x" + window.innerHeight,
      slow: ms > 2500
    });
  }

  if (document.readyState === "complete") view();
  else window.addEventListener("load", view);

  // outbound clicks: which links people actually leave on
  document.addEventListener(
    "click",
    function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a") : null;
      if (!a) return;
      var href = a.getAttribute("href") || "";
      if (!/^https?:\/\//i.test(href) || href.indexOf(location.hostname) !== -1) return;
      send("click", "success", 0, { to: href.slice(0, 120), from: location.pathname });
    },
    true
  );

  // uncaught errors count as failures, so the error rate means something
  window.addEventListener("error", function (e) {
    send("error", "failure", 0, {
      path: location.pathname,
      message: String(e.message || "error").slice(0, 140)
    });
  });
})();
