// JoyShuffle Web SDK v0.2.0 · MIT
(() => {
  "use strict";
  const script = document.currentScript;
  // A claim tag is static evidence for the server. Never start analytics here.
  if (script?.hasAttribute("data-claim")) {
    if (!script.hasAttribute("data-install") && script.dataset.claim)
      window.dispatchEvent(new Event("joyshuffle:claim-ready"));
    return;
  }
  const key = script?.dataset.install;
  if (!key || window.JoyShuffle || !globalThis.crypto?.randomUUID) return;
  const endpoint =
    (script.dataset.endpoint || new URL(script.src).origin) +
    "/api/sdk/v1/" +
    key;
  const storage = "joy.sdk.1." + key;
  const id = () => crypto.randomUUID();
  const day = () => new Date(Date.now() + 28800000).toISOString().slice(0, 10);
  let page,
    round,
    timer,
    last,
    active,
    enabled = false,
    paused = false,
    hidden = document.hidden;
  const pending = new Set();
  const read = (k) => {
    try {
      return localStorage.getItem(storage + k);
    } catch {
      return null;
    }
  };
  function write(k, v) {
    try {
      if (v === null) localStorage.removeItem(storage + k);
      else localStorage.setItem(storage + k, v);
      return true;
    } catch {
      return false;
    }
  }
  async function send(payload) {
    const stats = payload.kind !== "feedback";
    if (stats && !enabled) return false;
    const ctrl = new AbortController();
    if (stats) pending.add(ctrl);
    const timeout = setTimeout(() => ctrl.abort(), 6000);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
        signal: ctrl.signal,
      });
      return response.status === 204;
    } catch {
      return false;
    } finally {
      clearTimeout(timeout);
      pending.delete(ctrl);
    }
  }
  function sample(item, result) {
    if (!item) return;
    const payload = {
      kind: item.kind,
      id: item.id,
      day: item.day,
      seconds: Math.floor(item.ms / 1000),
      consent: true,
    };
    if (item.kind === "round")
      Object.assign(payload, { mode: item.mode, result: result || "" });
    else payload.visitor = item.visitor;
    void send(payload);
  }
  function openPage() {
    const today = day(),
      saved = read(".visitor")?.split("/");
    let visitor = saved?.[0] === today ? saved[1] : id();
    if (!write(".visitor", today + "/" + visitor)) visitor = null;
    page = { kind: "page", id: id(), day: today, visitor, ms: 0 };
    sample(page);
    last = active = performance.now();
  }
  function tick(flush = false) {
    if (!enabled) return;
    if (page.day !== day()) {
      round = null;
      openPage();
      return;
    }
    const now = performance.now();
    const delta = hidden
      ? 0
      : Math.max(0, Math.min(30000, now - last, active + 90000 - last));
    last = now;
    page.ms += delta;
    if (round && !paused) round.ms += delta;
    if (flush) {
      sample(page);
      sample(round);
    }
  }
  function activity() {
    if (enabled) {
      tick();
      active = performance.now();
    }
  }
  function visibility() {
    tick(true);
    hidden = document.hidden;
    if (!hidden) activity();
  }
  function consent(yes) {
    if (yes === true) {
      if (enabled) return;
      enabled = true;
      write(".consent", "yes");
      openPage();
      timer = setInterval(() => {
        if (!hidden) tick(true);
      }, 15000);
    } else {
      enabled = false;
      clearInterval(timer);
      page = round = null;
      for (const c of pending) c.abort();
      write(".visitor", null);
      write(".consent", null);
    }
  }
  for (const name of ["pointerdown", "keydown", "touchstart"])
    document.addEventListener(name, activity, { passive: true });
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", () => tick(true));
  window.addEventListener("storage", (e) => {
    if (
      (e.key === null || e.key === storage + ".consent") &&
      e.newValue !== "yes" &&
      enabled
    )
      consent(false);
  });
  window.JoyShuffle = Object.freeze({
    consent,
    get enabled() {
      return enabled;
    },
    gameStart({ mode = "other" } = {}) {
      if (!enabled || round) return;
      activity();
      paused = false;
      round = { kind: "round", id: id(), day: page.day, mode, ms: 0 };
      sample(round);
    },
    gamePause() {
      tick(true);
      paused = true;
    },
    gameResume() {
      activity();
      paused = false;
    },
    gameEnd({ result = "abort" } = {}) {
      if (!round) return;
      tick();
      sample(round, result);
      round = null;
    },
    async feedback(text) {
      if (typeof text !== "string" || !text.trim() || text.length > 500)
        return false;
      return send({ kind: "feedback", id: id(), message: text.trim() });
    },
  });
  if (read(".consent") === "yes") consent(true);
  window.dispatchEvent(new Event("joyshuffle:ready"));
})();
