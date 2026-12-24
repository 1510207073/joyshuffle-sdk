// JoyShuffle Web SDK v0.3.0 · MIT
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
  // The SDK is a standalone script. Run node sdk/sync.mjs after editing.
  // prettier-ignore
  const translations = {
    "en": {
      "open": "Give feedback",
      "start": "Where did you first feel unsure what to do next?",
      "controls": "Which control behaved differently than you expected?",
      "difficulty": "Where did the difficulty change for you?",
      "free": "What would you like the creator to know?",
      "privacy": "Only the creator can read this for 30 days. Omit personal details.",
      "cancel": "Cancel",
      "send": "Send",
      "pending": "Sending…",
      "success": "Thank you. Your feedback was sent.",
      "failure": "Delivery unconfirmed. Check your message before retrying.",
      "preview": "Message preview"
    },
    "zh": {
      "open": "给这局提建议",
      "start": "第一次不知道该做什么，是在哪一步？",
      "controls": "哪个操作和你的预期不一样？",
      "difficulty": "你觉得难度从哪里开始变化？",
      "free": "有什么想告诉作者？",
      "privacy": "仅作者可见，保留 30 天。请勿填写个人信息。",
      "cancel": "取消",
      "send": "发送",
      "pending": "发送中…",
      "success": "已发送，谢谢你的建议！",
      "failure": "未确认送达，请核对后再试。",
      "preview": "发送内容预览"
    },
    "it": {
      "open": "Lascia un commento",
      "start": "Quando hai avuto il primo dubbio su come proseguire?",
      "controls": "Quale comando ha funzionato diversamente dal previsto?",
      "difficulty": "Quando è cambiata la difficoltà per te?",
      "free": "Cosa vuoi dire a chi ha creato il gioco?",
      "privacy": "Visibile solo a chi ha creato il gioco per 30 giorni. Evita i dati personali.",
      "cancel": "Annulla",
      "send": "Invia",
      "pending": "Invio…",
      "success": "Grazie! Messaggio inviato.",
      "failure": "Invio non confermato. Verifica il messaggio prima di riprovare.",
      "preview": "Anteprima del messaggio"
    },
    "nl": {
      "open": "Geef feedback",
      "start": "Wanneer wist je voor het eerst niet hoe je verder moest?",
      "controls": "Welke bediening werkte anders dan verwacht?",
      "difficulty": "Wanneer veranderde de moeilijkheid voor jou?",
      "free": "Wat wil je de maker vertellen?",
      "privacy": "Alleen de maker kan dit 30 dagen lezen. Vermeld geen persoonsgegevens.",
      "cancel": "Annuleren",
      "send": "Versturen",
      "pending": "Bezig…",
      "success": "Bedankt! Je feedback is verstuurd.",
      "failure": "Bezorging niet bevestigd. Controleer je bericht voordat je het opnieuw probeert.",
      "preview": "Voorbeeld van je bericht"
    },
    "ja": {
      "open": "感想を送る",
      "start": "次に何をすべきか、最初に迷ったのはどこですか？",
      "controls": "思った通りに動かなかった操作は何ですか？",
      "difficulty": "難しさが変わったと感じたのはどこですか？",
      "free": "作者に伝えたいことはありますか？",
      "privacy": "作者だけが30日間閲覧できます。個人情報は入力しないでください。",
      "cancel": "キャンセル",
      "send": "送信",
      "pending": "送信中…",
      "success": "送信しました。ありがとうございます。",
      "failure": "送信を確認できませんでした。内容を確認してから再試行してください。",
      "preview": "送信内容の確認"
    },
    "hu": {
      "open": "Visszajelzés",
      "start": "Mikor bizonytalanodtál el először, hogy mi a következő lépés?",
      "controls": "Melyik vezérlő működött másképp, mint vártad?",
      "difficulty": "Hol érezted, hogy változott a nehézség?",
      "free": "Mit üzennél a készítőnek?",
      "privacy": "Csak a készítő láthatja 30 napig. Ne adj meg személyes adatokat.",
      "cancel": "Mégse",
      "send": "Küldés",
      "pending": "Küldés…",
      "success": "Köszönjük! Elküldtük a visszajelzést.",
      "failure": "A kézbesítés bizonytalan. Ellenőrizd az üzenetet, mielőtt újra próbálod.",
      "preview": "Üzenet előnézete"
    },
    "es": {
      "open": "Enviar comentarios",
      "start": "¿Cuándo dudaste por primera vez sobre qué hacer?",
      "controls": "¿Qué control no funcionó como esperabas?",
      "difficulty": "¿Dónde notaste un cambio de dificultad?",
      "free": "¿Qué quieres contarle al creador?",
      "privacy": "Solo el creador podrá leerlo durante 30 días. Evita los datos personales.",
      "cancel": "Cancelar",
      "send": "Enviar",
      "pending": "Enviando…",
      "success": "¡Gracias! Se envió tu comentario.",
      "failure": "No se pudo confirmar la entrega. Revisa el mensaje antes de volver a intentarlo.",
      "preview": "Vista previa del mensaje"
    },
    "fr": {
      "open": "Donner mon avis",
      "start": "Quand avez-vous hésité pour la première fois sur la suite ?",
      "controls": "Quelle commande a réagi autrement que prévu ?",
      "difficulty": "À quel moment la difficulté a-t-elle changé ?",
      "free": "Que souhaitez-vous dire au créateur ?",
      "privacy": "Seul le créateur peut lire ce message pendant 30 jours. Évitez les données personnelles.",
      "cancel": "Annuler",
      "send": "Envoyer",
      "pending": "Envoi…",
      "success": "Merci ! Votre avis a été envoyé.",
      "failure": "Envoi non confirmé. Vérifiez le message avant de réessayer.",
      "preview": "Aperçu du message"
    },
    "de": {
      "open": "Feedback geben",
      "start": "Wann wusstest du zum ersten Mal nicht weiter?",
      "controls": "Welche Steuerung funktionierte anders als erwartet?",
      "difficulty": "Wo hat sich die Schwierigkeit für dich geändert?",
      "free": "Was möchtest du dem Entwickler sagen?",
      "privacy": "Nur der Entwickler kann dies 30 Tage lang lesen. Keine persönlichen Daten angeben.",
      "cancel": "Abbrechen",
      "send": "Senden",
      "pending": "Wird gesendet…",
      "success": "Danke! Dein Feedback wurde gesendet.",
      "failure": "Zustellung unbestätigt. Prüfe die Nachricht vor dem erneuten Senden.",
      "preview": "Nachrichtenvorschau"
    },
    "ko": {
      "open": "의견 남기기",
      "start": "다음에 뭘 해야 할지 처음 막막했던 순간은 언제였나요?",
      "controls": "어떤 조작이 예상과 달랐나요?",
      "difficulty": "어디서 난이도가 달라졌다고 느꼈나요?",
      "free": "제작자에게 전하고 싶은 말이 있나요?",
      "privacy": "제작자만 30일간 볼 수 있습니다. 개인 정보는 적지 마세요.",
      "cancel": "취소",
      "send": "보내기",
      "pending": "보내는 중…",
      "success": "의견을 보냈습니다. 감사합니다!",
      "failure": "전송을 확인하지 못했습니다. 내용을 확인하고 다시 시도해 주세요.",
      "preview": "보낼 내용 미리보기"
    },
    "tr": {
      "open": "Geri bildirim ver",
      "start": "İlk kez nerede ne yapacağını bilemedin?",
      "controls": "Hangi kontrol beklediğinden farklı çalıştı?",
      "difficulty": "Sence zorluk nerede değişti?",
      "free": "Yapımcıya ne söylemek istersin?",
      "privacy": "Yalnızca yapımcı 30 gün boyunca görebilir. Kişisel bilgi paylaşma.",
      "cancel": "İptal",
      "send": "Gönder",
      "pending": "Gönderiliyor…",
      "success": "Teşekkürler! Geri bildirimin gönderildi.",
      "failure": "Teslim doğrulanamadı. Tekrar denemeden önce mesajı kontrol et.",
      "preview": "Mesaj önizlemesi"
    }
  };
  const mounted = new WeakMap();
  const widgetStyle = `
    :host{display:block;min-width:0;font:14px/1.5 system-ui,sans-serif;color:#f4f6ef;text-align:start}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    button,textarea{font:inherit;color:inherit;border:1px solid #424942;background:#242b28;border-radius:10px;padding:9px 14px}
    button{cursor:pointer;font-weight:600;min-height:42px}
    button:hover{border-color:#c6f68a}
    button:disabled{opacity:.5;cursor:default}
    :focus-visible{outline:2px solid #c6f68a;outline-offset:2px}
    .entry{color:var(--joy-accent,#cdf78d);border-color:#617451;background:#20291e}
    .panel{background:#171d1c;border:1px solid #40493e;padding:16px;border-radius:16px;display:grid;gap:12px;min-width:0;overflow-wrap:anywhere}
    label{font-size:16px;font-weight:600}
    textarea{display:block;width:100%;min-height:86px;resize:vertical;background:#0e1313;font-size:16px;padding:10px 12px}
    small,a,summary{color:#b6bfb7;font-size:13px}
    a{padding:6px 2px;text-underline-offset:3px}
    summary{cursor:pointer}
    .send{background:var(--joy-accent,#cdf78d);color:#15200d;border-color:transparent}
    .count{margin-inline-end:auto;font-size:12px;font-variant-numeric:tabular-nums}
    .error{color:#ffb2a6}
    .ok{color:var(--joy-accent,#cdf78d)}
    .preview{white-space:pre-wrap;margin:6px 0 0}
  `;

  function mountFeedback(container, options = {}) {
    const noop = () => {};
    if (!container?.appendChild || !options) return noop;
    mounted.get(container)?.();
    const host = document.createElement("div");
    if (!host.attachShadow) return noop;
    const root = host.attachShadow({ mode: "open" });
    const requested = String(
      options.locale ||
        document.documentElement.lang ||
        navigator.language ||
        "en",
    )
      .toLowerCase()
      .split(/[-_]/)[0];
    const lang = Object.hasOwn(translations, requested) ? requested : "en";
    const t = translations[lang];
    const preset = ["start", "controls", "difficulty"].includes(options.prompt)
      ? options.prompt
      : "free";
    const prefix = preset === "free" ? "" : t[preset] + "\n";
    const limit = 500;
    host.lang = lang;
    function add(parent, tag, text = "", cls = "") {
      const el = document.createElement(tag);
      if (tag === "button") el.type = "button";
      if (cls) el.className = cls;
      el.textContent = text;
      parent.appendChild(el);
      return el;
    }
    const style = add(root, "style", widgetStyle);
    if (script.nonce) style.nonce = script.nonce;
    const row = add(root, "div", "", "row");
    const entry = add(row, "button", t.open, "entry");
    entry.setAttribute("aria-expanded", "false");
    if (options.branding === true) {
      const brand = add(row, "a", "JoyShuffle ↗");
      const local = new URL(script.src, location.href);
      const base =
        ["127.0.0.1", "localhost"].includes(local.hostname) &&
        local.protocol === "http:"
          ? local.origin
          : "https://joyshuffle.com";
      brand.href = base + "/" + lang;
      brand.target = "_blank";
      brand.rel = "noopener noreferrer";
    }
    const panel = add(root, "div", "", "panel");
    panel.hidden = true;
    panel.id = "feedback";
    entry.setAttribute("aria-controls", panel.id);
    const label = add(panel, "label", t[preset]);
    const note = add(panel, "small", t.privacy);
    note.id = "notice";
    const answer = add(panel, "textarea");
    answer.rows = 3;
    answer.id = "answer";
    answer.dir = "auto";
    answer.setAttribute("aria-describedby", "notice count");
    label.htmlFor = answer.id;
    const details = add(panel, "details");
    add(details, "summary", t.preview);
    const preview = add(details, "p", "", "preview");
    preview.dir = "auto";
    const actions = add(panel, "div", "", "row");
    const count = add(actions, "small", "", "count");
    count.id = "count";
    const cancel = add(actions, "button", t.cancel);
    const submit = add(actions, "button", t.send, "send");
    const status = add(root, "div");
    status.setAttribute("role", "status");
    let disposed = false;
    let revision = 0;
    function sync() {
      const text = prefix + answer.value.trim();
      preview.textContent = text;
      count.textContent = text.length + " / " + limit;
      count.classList.toggle("error", text.length > limit);
      submit.disabled =
        answer.readOnly || !answer.value.trim() || text.length > limit;
      return text;
    }
    function reset() {
      revision++;
      answer.readOnly = false;
      answer.value = "";
      details.open = false;
      panel.hidden = true;
      row.hidden = false;
      submit.textContent = t.send;
      entry.setAttribute("aria-expanded", "false");
      status.textContent = "";
      sync();
    }
    function close() {
      reset();
      entry.focus();
    }
    entry.onclick = () => {
      status.textContent = "";
      row.hidden = true;
      panel.hidden = false;
      entry.setAttribute("aria-expanded", "true");
      sync();
      answer.focus();
    };
    cancel.onclick = close;
    panel.onkeydown = (e) => {
      if (e.key === "Escape" && !e.isComposing) {
        e.stopPropagation();
        close();
      }
    };
    answer.oninput = () => {
      status.textContent = "";
      sync();
    };
    submit.onclick = async () => {
      const message = sync();
      if (disposed || panel.hidden || submit.disabled) return;
      const attempt = ++revision;
      answer.readOnly = submit.disabled = true;
      submit.textContent = t.pending;
      status.textContent = "";
      const sent = await feedback(message).catch(() => false);
      if (disposed || attempt !== revision) return;
      if (sent) {
        reset();
        entry.hidden = true;
        status.className = "ok";
        status.textContent = t.success;
        status.tabIndex = -1;
        status.focus({ preventScroll: true });
      } else {
        answer.readOnly = false;
        submit.textContent = t.send;
        sync();
        status.className = "error";
        status.textContent = t.failure;
      }
    };
    function dispose() {
      if (disposed) return;
      disposed = true;
      reset();
      host.remove();
      mounted.delete(container);
    }
    container.appendChild(host);
    mounted.set(container, dispose);
    return dispose;
  }

  async function feedback(text) {
    if (typeof text !== "string" || !text.trim() || text.length > 500)
      return false;
    return send({ kind: "feedback", id: id(), message: text.trim() });
  }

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
    feedback,
    mountFeedback,
  });
  if (read(".consent") === "yes") consent(true);
  window.dispatchEvent(new Event("joyshuffle:ready"));
})();
