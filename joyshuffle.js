// JoyShuffle Web SDK v0.5.0 · MIT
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
  const service = (script.dataset.endpoint || new URL(script.src).origin).replace(/\/+$/, "");
  const endpoint = service + "/api/sdk/v1/" + key;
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

  // prettier-ignore
  const shareStrings = {
    "zh": {
      "computer": "人机对弈",
      "local": "双人对弈",
      "draw": "平局",
      "moves": "总手数",
      "result": "对局结果",
      "share": "分享战绩",
      "preview": "战绩预览",
      "copy": "复制文字",
      "copied": "已复制战绩和游戏链接",
      "manual": "请选择下方文字，手动复制。",
      "save": "保存图片",
      "fileError": "暂时无法生成图片，请复制文字。",
      "safe": "只分享战绩和游戏链接，棋谱和个人信息留在本机。",
      "cancel": "取消",
      "black": "黑棋获胜",
      "white": "白棋获胜",
      "win": "胜利",
      "loss": "惜败",
      "beatComputer": "战胜电脑",
      "computerWon": "电脑获胜",
      "solo": "单人",
      "multi": "多人",
      "score": "得分"
    },
    "en": {
      "computer": "vs Computer",
      "local": "Two players",
      "draw": "Draw",
      "moves": "Moves",
      "result": "Game result",
      "share": "Share result",
      "preview": "Result preview",
      "copy": "Copy text",
      "copied": "Result and link copied",
      "manual": "Select the text below to copy it manually.",
      "save": "Save image",
      "fileError": "Image unavailable. Copy the text instead.",
      "safe": "Only the result and game link are shared. Moves and personal details stay private.",
      "cancel": "Cancel",
      "black": "Black wins",
      "white": "White wins",
      "win": "Victory",
      "loss": "Defeat",
      "beatComputer": "Beat the computer",
      "computerWon": "Computer wins",
      "solo": "Solo",
      "multi": "Multiplayer",
      "score": "Score"
    },
    "it": {
      "computer": "Contro il PC",
      "local": "Due giocatori",
      "draw": "Pareggio",
      "moves": "Mosse",
      "result": "Risultato",
      "share": "Condividi risultato",
      "preview": "Anteprima risultato",
      "copy": "Copia testo",
      "copied": "Risultato e link copiati",
      "manual": "Seleziona il testo qui sotto e copialo a mano.",
      "save": "Salva immagine",
      "fileError": "Immagine non disponibile. Copia il testo.",
      "safe": "Condividi solo il risultato e il link al gioco. Mosse e dati personali restano privati.",
      "cancel": "Annulla",
      "black": "Vince il nero",
      "white": "Vince il bianco",
      "win": "Vittoria",
      "loss": "Sconfitta",
      "beatComputer": "Computer battuto",
      "computerWon": "Vince il computer",
      "solo": "Singolo",
      "multi": "Multigiocatore",
      "score": "Punti"
    },
    "nl": {
      "computer": "Tegen de pc",
      "local": "Twee spelers",
      "draw": "Gelijkspel",
      "moves": "Zetten",
      "result": "Uitslag",
      "share": "Uitslag delen",
      "preview": "Voorbeeld van uitslag",
      "copy": "Tekst kopiëren",
      "copied": "Uitslag en link gekopieerd",
      "manual": "Selecteer de tekst hieronder en kopieer deze zelf.",
      "save": "Afbeelding opslaan",
      "fileError": "Afbeelding niet beschikbaar. Kopieer de tekst.",
      "safe": "Je deelt alleen de uitslag en de spellink. Zetten en persoonsgegevens blijven privé.",
      "cancel": "Annuleren",
      "black": "Zwart wint",
      "white": "Wit wint",
      "win": "Gewonnen",
      "loss": "Verloren",
      "beatComputer": "Computer verslagen",
      "computerWon": "Computer wint",
      "solo": "Solo",
      "multi": "Multiplayer",
      "score": "Score"
    },
    "ja": {
      "computer": "コンピューター戦",
      "local": "ふたり対戦",
      "draw": "引き分け",
      "moves": "手数",
      "result": "対局結果",
      "share": "結果を共有",
      "preview": "共有プレビュー",
      "copy": "テキストをコピー",
      "copied": "結果とリンクをコピーしました",
      "manual": "下の文章を選択してコピーしてください。",
      "save": "画像を保存",
      "fileError": "画像を作成できません。テキストをコピーしてください。",
      "safe": "共有するのは結果とリンクだけです。棋譜や個人情報は含みません。",
      "cancel": "キャンセル",
      "black": "黒の勝ち",
      "white": "白の勝ち",
      "win": "勝利",
      "loss": "敗北",
      "beatComputer": "コンピューターに勝利",
      "computerWon": "コンピューターの勝ち",
      "solo": "ひとり",
      "multi": "マルチプレイ",
      "score": "スコア"
    },
    "hu": {
      "computer": "Gép ellen",
      "local": "Két játékos",
      "draw": "Döntetlen",
      "moves": "Lépések",
      "result": "Eredmény",
      "share": "Eredmény megosztása",
      "preview": "Előnézet",
      "copy": "Szöveg másolása",
      "copied": "Eredmény és link másolva",
      "manual": "Jelöld ki és másold ki az alábbi szöveget.",
      "save": "Kép mentése",
      "fileError": "A kép nem érhető el. Másold ki a szöveget.",
      "safe": "Csak az eredmény és a játék linkje kerül megosztásra. A lépések és a személyes adatok privátak maradnak.",
      "cancel": "Mégse",
      "black": "Fekete nyert",
      "white": "Fehér nyert",
      "win": "Győzelem",
      "loss": "Vereség",
      "beatComputer": "Győzelem a gép ellen",
      "computerWon": "A gép nyert",
      "solo": "Egyéni",
      "multi": "Többjátékos",
      "score": "Pontszám"
    },
    "es": {
      "computer": "Contra la PC",
      "local": "Dos jugadores",
      "draw": "Empate",
      "moves": "Jugadas",
      "result": "Resultado",
      "share": "Compartir resultado",
      "preview": "Vista previa",
      "copy": "Copiar texto",
      "copied": "Resultado y enlace copiados",
      "manual": "Selecciona el texto de abajo y cópialo.",
      "save": "Guardar imagen",
      "fileError": "No se pudo crear la imagen. Copia el texto.",
      "safe": "Solo se comparten el resultado y el enlace. Las jugadas y los datos personales son privados.",
      "cancel": "Cancelar",
      "black": "Ganan las negras",
      "white": "Ganan las blancas",
      "win": "Victoria",
      "loss": "Derrota",
      "beatComputer": "Victoria ante la PC",
      "computerWon": "Gana la máquina",
      "solo": "Individual",
      "multi": "Multijugador",
      "score": "Puntos"
    },
    "fr": {
      "computer": "Contre le PC",
      "local": "Deux joueurs",
      "draw": "Match nul",
      "moves": "Coups",
      "result": "Résultat",
      "share": "Partager le résultat",
      "preview": "Aperçu du résultat",
      "copy": "Copier le texte",
      "copied": "Résultat et lien copiés",
      "manual": "Sélectionnez et copiez le texte ci-dessous.",
      "save": "Enregistrer l’image",
      "fileError": "Image indisponible. Copiez le texte.",
      "safe": "Seuls le résultat et le lien sont partagés. Vos coups et données personnelles restent privés.",
      "cancel": "Annuler",
      "black": "Les noirs gagnent",
      "white": "Les blancs gagnent",
      "win": "Victoire",
      "loss": "Défaite",
      "beatComputer": "Victoire face au PC",
      "computerWon": "Le PC gagne",
      "solo": "Solo",
      "multi": "Multijoueur",
      "score": "Score"
    },
    "de": {
      "computer": "Gegen PC",
      "local": "Zu zweit",
      "draw": "Unentschieden",
      "moves": "Züge",
      "result": "Ergebnis",
      "share": "Ergebnis teilen",
      "preview": "Vorschau",
      "copy": "Text kopieren",
      "copied": "Ergebnis und Link kopiert",
      "manual": "Markiere und kopiere den Text unten.",
      "save": "Bild speichern",
      "fileError": "Bild nicht verfügbar. Kopiere den Text.",
      "safe": "Nur Ergebnis und Spiellink werden geteilt. Spielzüge und persönliche Daten bleiben privat.",
      "cancel": "Abbrechen",
      "black": "Schwarz gewinnt",
      "white": "Weiß gewinnt",
      "win": "Sieg",
      "loss": "Niederlage",
      "beatComputer": "PC besiegt",
      "computerWon": "PC gewinnt",
      "solo": "Einzelspieler",
      "multi": "Mehrspieler",
      "score": "Punkte"
    },
    "ko": {
      "computer": "컴퓨터 대전",
      "local": "2인 대전",
      "draw": "무승부",
      "moves": "총 수",
      "result": "대국 결과",
      "share": "결과 공유",
      "preview": "공유 미리보기",
      "copy": "텍스트 복사",
      "copied": "결과와 링크를 복사했습니다",
      "manual": "아래 글을 선택해 직접 복사하세요.",
      "save": "이미지 저장",
      "fileError": "이미지를 만들 수 없습니다. 텍스트를 복사하세요.",
      "safe": "결과와 게임 링크만 공유합니다. 기보와 개인 정보는 포함하지 않습니다.",
      "cancel": "취소",
      "black": "흑 승리",
      "white": "백 승리",
      "win": "승리",
      "loss": "패배",
      "beatComputer": "컴퓨터에 승리",
      "computerWon": "컴퓨터 승리",
      "solo": "싱글 플레이",
      "multi": "멀티플레이",
      "score": "점수"
    },
    "tr": {
      "computer": "Bilgisayara karşı",
      "local": "İki oyuncu",
      "draw": "Berabere",
      "moves": "Hamle",
      "result": "Oyun sonucu",
      "share": "Sonucu paylaş",
      "preview": "Sonuç önizlemesi",
      "copy": "Metni kopyala",
      "copied": "Sonuç ve bağlantı kopyalandı",
      "manual": "Aşağıdaki metni seçip kopyalayın.",
      "save": "Görseli kaydet",
      "fileError": "Görsel oluşturulamadı. Metni kopyalayın.",
      "safe": "Yalnızca sonuç ve oyun bağlantısı paylaşılır. Hamleler ve kişisel bilgiler gizli kalır.",
      "cancel": "İptal",
      "black": "Siyah kazandı",
      "white": "Beyaz kazandı",
      "win": "Zafer",
      "loss": "Yenilgi",
      "beatComputer": "Bilgisayarı yendin",
      "computerWon": "Bilgisayar kazandı",
      "solo": "Tek oyuncu",
      "multi": "Çok oyuncu",
      "score": "Puan"
    }
  };
  const shares = new WeakMap();
  function shareResult(input) {
    if (!input || typeof input !== "object") return;
    const {
      slug,
      title,
      result,
      moves,
      score,
      mode = "solo",
      theme = "arcade",
    } = input;
    if (
      typeof slug !== "string" ||
      !/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug) ||
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 160 ||
      /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]|:\/\//.test(title) ||
      slug.includes(key) ||
      title.includes(key) ||
      !["win", "loss", "draw", "black", "white"].includes(result) ||
      !["solo", "multi", "computer", "local"].includes(mode) ||
      !["arcade", "gomoku"].includes(theme)
    )
      return;
    if ((moves == null) === (score == null)) return;
    const value = moves ?? score;
    if (!Number.isSafeInteger(value) || value < 0) return;
    if (theme === "gomoku") {
      if (
        !["computer", "local"].includes(mode) ||
        moves == null ||
        moves < 9 ||
        moves > 225
      )
        return;
      const outcomes =
        mode === "computer" ? ["win", "loss"] : ["black", "white"];
      if (
        result === "draw"
          ? moves !== 225
          : outcomes[moves % 2 === 1 ? 0 : 1] !== result
      )
        return;
    }
    const requested = String(
      input.locale ||
        document.documentElement.lang ||
        navigator.language ||
        "en",
    )
      .toLowerCase()
      .split(/[-_]/)[0];
    const lang = Object.hasOwn(shareStrings, requested) ? requested : "en";
    const t = shareStrings[lang];
    const label =
      mode === "computer" && (result === "win" || result === "loss")
        ? t[result === "win" ? "beatComputer" : "computerWon"]
        : t[result];
    const count = (moves == null ? t.score : t.moves) + " " + value;
    return {
      lang,
      t,
      slug,
      theme,
      title: title.trim(),
      label,
      count,
      mode: t[mode],
      url: "https://joyshuffle.com/" + lang + "/games/" + slug,
      text: title.trim() + " · " + t[mode] + "\n" + label + " · " + count,
      light: result === "white" || result === "loss",
      draw: result === "draw",
    };
  }
  // The five stones are a fixed illustration, never a reconstruction of a move.
  function paint(canvas, score) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    const cream = "#f1f1e4",
      lime = "#d0ed9e";
    const wash = ctx.createLinearGradient(0, 0, 1200, 500);
    wash.addColorStop(0, "#151e18");
    wash.addColorStop(0.73, "#263b2b");
    wash.addColorStop(1, "#3c5435");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1200, 675);
    const line = (x1, y1, x2, y2, color, width) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    const disc = (x, y, r, fill) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const type = (value, x, y, weight, size, color, width) => {
      ctx.fillStyle = color;
      do {
        ctx.font = weight + " " + size + "px system-ui, sans-serif";
        size -= 2;
      } while (size > 20 && ctx.measureText(value).width > width);
      ctx.fillText(value, x, y, width);
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 1200, 540);
    ctx.clip();
    const grid = ctx.createLinearGradient(550, 0, 1200, 0);
    grid.addColorStop(0, "#daedab00");
    grid.addColorStop(1, "#daedab55");
    for (let i = -2; i < 6; i++) {
      const x = 716 + i * 94,
        y = 454 - i * 94;
      line(x, 0, x, 540, grid, 2);
      line(530, y, 1200, y, grid, 2);
    }
    if (score.theme === "gomoku") {
      line(640, 530, 1170, 0, lime, 4);
      for (let i = 0; i < 5; i++) {
        const x = 716 + i * 94,
          y = 454 - i * 94;
        const white = score.draw ? i % 2 : score.light;
        const stone = ctx.createRadialGradient(x - 15, y - 20, 3, x, y, 44);
        stone.addColorStop(0, white ? "#fffef2" : "#50554b");
        stone.addColorStop(0.48, white ? "#f3e9cf" : "#242822");
        stone.addColorStop(1, white ? "#b6a486" : "#070a07");
        ctx.save();
        ctx.shadowColor = "#090e09bb";
        ctx.shadowOffsetY = 9;
        ctx.shadowBlur = 14;
        disc(x, y, 41, stone);
        ctx.restore();
        if (i === 4) {
          ctx.beginPath();
          ctx.arc(x, y, 51, 0, Math.PI * 2);
          ctx.strokeStyle = lime;
          ctx.lineWidth = 3;
          ctx.stroke();
          disc(x, y, 8, white ? "#36462a" : lime);
        }
      }
    } else {
      // Stepped pixels form a trophy. No host assets or screenshots are read.
      const rows = [
        "001111100",
        "011111110",
        "110111011",
        "111111111",
        "111000111",
        "011111110",
        "001111100",
        "000111000",
        "001111100",
        "011111110",
      ];
      rows.forEach((row, y) =>
        [...row].forEach((pixel, x) => {
          if (pixel === "0") return;
          ctx.fillStyle = x + y < 6 ? cream : y < 7 ? lime : "#99c574";
          ctx.fillRect(736 + x * 40, 70 + y * 40, 36, 36);
        }),
      );
    }
    ctx.restore();
    line(68, 62, 116, 110, lime, 3);
    disc(76, 70, 10, lime);
    disc(108, 102, 10, lime);
    type(score.title, 142, 100, 700, 42, cream, 470);
    type(score.mode, 66, 234, 550, 36, lime, 545);
    type(score.label, 60, 361, 800, 100, cream, 557);
    type(score.count, 66, 458, 600, 48, "#d6decd", 555);
    line(64, 540, 1136, 540, "#b6cca263", 2);
    type("JoyShuffle", 65, 624, 800, 41, lime, 266);
    ctx.textAlign = "right";
    type(score.url.replace("https://", ""), 1136, 620, 500, 33, cream, 786);
    ctx.textAlign = "left";
    return true;
  }

  function mountShare(container, options) {
    const noop = () => {};
    if (!(container instanceof HTMLElement)) return noop;
    shares.get(container)?.();
    const score = shareResult(options);
    if (!score) return noop;
    const host = document.createElement("div");
    if (!host.attachShadow || !window.HTMLDialogElement) return noop;
    const root = host.attachShadow({ mode: "open" });
    host.lang = score.lang;
    // Static markup only. All other values go through textContent, value or canvas.
    try {
      root.innerHTML = `<button hidden type="button" id="share-open" aria-haspopup="dialog">
          <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M12 15V3m-4 4 4-4 4 4M5 11H3v10h18V11h-2"/></svg><span id="share-open-label"></span>
        </button>
        <dialog id="share-box" aria-labelledby="share-title" aria-describedby="share-safe">
      <div class="share-head">
        <h2 id="share-title"></h2>
        <button id="share-close" type="button" autofocus><svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
      </div>
      <canvas id="share-image" width="1200" height="675" aria-hidden="true"></canvas>
      <p id="share-note" role="status" aria-live="polite"></p>
      <textarea id="share-text" rows="3" readonly spellcheck="false"></textarea>
      <p id="share-safe"></p>
      <div class="share-actions">
        <button type="button" id="share-copy"><svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M14 5V3H3v11h2"/></svg><span id="share-copy-label"></span></button>
        <button type="button" id="share-save"><svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg><span id="share-save-label"></span></button>
        <button type="button" id="share-native" hidden><svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M12 15V3m-4 4 4-4 4 4M5 11H3v10h18V11h-2"/></svg><span id="share-native-label"></span></button>
      </div>
    </dialog>
    `;
    } catch {
      return noop;
    }
    const style = document.createElement("style");
    if (script.nonce) style.nonce = script.nonce;
    style.textContent = `:host{display:block;color-scheme:dark;color:#eeeee6;font:16px system-ui,sans-serif}*{box-sizing:border-box}button{font:inherit;cursor:pointer;color:inherit}button:focus-visible,textarea:focus-visible{outline:2px solid #c6df9d;outline-offset:2px}[hidden]{display:none!important}
#share-open:not([hidden]), .share-actions button:not([hidden]), #share-close {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border: 1px solid #4b574a; border-radius: 10px; background: #28332b;
  min-height: 45px; font-size: .92rem; font-weight: 600; padding: 10px 14px;
}
#share-open:not([hidden]), .share-actions #share-native:not([hidden]),
.share-actions:not(:has(#share-native:not([hidden]))) #share-copy {
  background: var(--joy-accent,#c6df9d); border-color: transparent; color: #172114;
}
#share-open:not([hidden]) { margin-top: 12px; width: 100%; grid-column: 1 / -1; }
#share-box button:enabled:hover, #share-open:hover { filter: brightness(1.12); }
#share-box button:disabled { opacity: .65; cursor: wait; }
#share-box button svg { flex-shrink: 0; }
#share-box {
  width: min(33rem, 94vw); max-height: 94dvh; padding: clamp(14px,4vw,22px);
  background: #1b221d; color: inherit; border-radius: 22px;
  box-shadow: 0 18px 72px #040906a6; border: 1px solid #465144;
  overscroll-behavior: contain;
}
#share-box::backdrop { background: #070c09cf; backdrop-filter: blur(5px); }
.share-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.share-head h2 { margin: 0; font-size: 1.24rem; letter-spacing: -.025em; }
#share-close { flex: 0 0 40px; min-height: 40px; padding: 0; border-radius: 50%; }
#share-image { width: 100%; height: auto; aspect-ratio: 16/9; border-radius: 12px; vertical-align: top; outline: 1px solid #d4f8bd24; }
#share-text {
  display: block; width: 100%; margin: 14px 0 0; min-height: 6.8rem;
  box-sizing: border-box; resize: vertical; padding: 11px 13px;
  font: inherit; font-size: .95rem; line-height: 1.55;
  background: #121913; color: #e9ebe4; border: 1px solid #394238; border-radius: 10px;
}
#share-safe, #share-note { font-size: .85rem; line-height: 1.6; margin: 10px 0 18px; color: #b2b9a9; }
#share-note { color: var(--joy-accent,#c6df9d); margin: 12px 0 0; text-align: center; }
#share-note:empty { display: none; }
.share-actions { display: flex; flex-wrap: wrap; gap: 9px; }
.share-actions button { flex: 1 1 auto; overflow-wrap: anywhere; }
#share-native:not([hidden]) { flex-basis: 100%; }
@media (max-width: 520px) {
  #share-text { font-size: 1rem; min-height: 9.5rem; }

}
@media (prefers-reduced-motion: no-preference) {
  #share-box[open] { animation: reveal-result .19s ease-out; }
  @keyframes reveal-result { from { opacity: 0; transform: translateY(8px); } }
}
`;
    root.prepend(style);
    const el = (id) => root.getElementById("share-" + id);
    const box = el("box"),
      open = el("open"),
      canvas = el("image");
    const copy = el("copy"),
      save = el("save"),
      native = el("native");
    const note = el("note"),
      output = el("text");
    const t = score.t;
    let session;
    function clear() {
      session = undefined;
      output.value = "";
      note.textContent = "";
      canvas.width = 1200;
    }
    function manual() {
      output.focus();
      output.select();
      note.textContent = t.manual;
    }
    el("close").onclick = () => box.close();
    box.addEventListener("close", () => {
      if (!box.open) clear();
    });
    open.onclick = () => {
      if (box.open || !host.isConnected) return;

      clear();
      session = {};
      el("title").textContent = t.preview;
      el("safe").textContent = t.safe;
      el("close").setAttribute("aria-label", t.cancel);
      el("copy-label").textContent = t.copy;
      el("save-label").textContent = t.save;
      el("native-label").textContent = t.share;
      output.setAttribute("aria-label", t.result);
      output.value = score.text + "\n" + score.url;
      native.hidden = typeof navigator.share !== "function";
      copy.disabled = native.disabled = save.disabled = false;
      let painted = false;
      try {
        painted = paint(canvas, score);
      } catch {
        /* Text works without a canvas. */
      }
      save.hidden = canvas.hidden = !painted;
      box.showModal();
    };
    copy.onclick = async () => {
      const active = session;
      if (!active) return;
      copy.disabled = true;
      try {
        await navigator.clipboard.writeText(score.text + "\n" + score.url);
        if (session === active) note.textContent = t.copied;
      } catch {
        if (session === active) manual();
      } finally {
        if (session === active) copy.disabled = false;
      }
    };
    native.onclick = async () => {
      const active = session;
      if (!active) return;
      const { title, text, url } = score;
      native.disabled = true;
      note.textContent = "";
      try {
        await navigator.share({ title, text, url });
      } catch (error) {
        if (session === active && error?.name !== "AbortError") manual();
      } finally {
        if (session === active) native.disabled = false;
      }
    };
    save.onclick = () => {
      if (!session) return;
      note.textContent = "";
      try {
        const a = document.createElement("a");
        a.download = score.slug + ".png";
        a.href = canvas.toDataURL("image/png");
        if (!a.href.startsWith("data:image/png")) throw Error();
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch {
        note.textContent = t.fileError;
      }
    };

    open.hidden = false;
    el("open-label").textContent = t.share;
    container.appendChild(host);
    const dispose = () => {
      if (shares.get(container) !== dispose) return;
      shares.delete(container);
      if (box.open) box.close();
      clear();
      host.remove();
    };
    shares.set(container, dispose);
    return dispose;
  }

  async function feedback(text) {
    if (typeof text !== "string" || !text.trim() || text.length > 500)
      return false;
    return send({ kind: "feedback", id: id(), message: text.trim() });
  }

  // BEGIN synced post-round renderer
  const partnerCards = ((base) => {
    const active = new WeakMap();
    return {
      mount(element, key, language) {
        if (!(element instanceof HTMLElement)) return () => {};
        active.get(element)?.();
        if (!/^[a-f0-9-]{36}$/.test(key)) return () => {};
        const code = (
          language ||
          document.documentElement.lang ||
          navigator.language ||
          "en"
        )
          .split(/[-_]/)[0]
          .toLowerCase();
        const locale = [
          "zh",
          "en",
          "it",
          "nl",
          "ja",
          "hu",
          "es",
          "fr",
          "de",
          "ko",
          "tr",
        ].includes(code)
          ? code
          : "en";
        const endpoint = base + "/api/sdk/partners/" + key;
        const host = document.createElement("div");
        const root = host.attachShadow({ mode: "open" });
        host.lang = locale;
        const abort = new AbortController();
        let timer,
          ticket,
          busy = false;
        function clear() {
          if (active.get(element) !== clear) return;
          active.delete(element);
          clearTimeout(timer);
          document.removeEventListener("visibilitychange", refresh);
          abort.abort();
          host.remove();
        }
        active.set(element, clear);
        async function call(op, reason = "") {
          const res = await fetch(endpoint, {
            method: "POST",
            credentials: "omit",
            referrerPolicy: "origin",
            cache: "no-store",
            signal: AbortSignal.any([abort.signal, AbortSignal.timeout(6500)]),
            body: new URLSearchParams({
              op,
              locale,
              reason,
              ticket: ticket?.value || "",
            }),
          });
          if (!res.ok) throw Error();
          return res.json();
        }
        function render(data) {
          const t = data.labels;
          root.innerHTML = `<style>
            :host{display:block;margin-block:14px;color-scheme:dark;font:14px/1.45 system-ui,sans-serif;color:#f4f6fa}
            *{box-sizing:border-box}[hidden]{display:none!important}
            article{border:1px solid #363b43;border-radius:18px;background:linear-gradient(120deg,#1a2024,#14171d);padding:15px;container-type:inline-size}
            header,footer,section,form,aside{display:flex;align-items:center;gap:12px}
            header,footer{justify-content:space-between}header{color:#c3fa68;font-weight:650;font-size:12px}
            header span{display:flex;align-items:center;gap:8px}
            header span:before{content:"";display:block;width:8px;height:8px;border:2px solid currentColor;transform:rotate(45deg)}
            button{border:0;border-radius:10px;background:none;color:#c3cad5;font:inherit;cursor:pointer;padding:6px 2px}
            button:focus-visible{outline:2px solid #c3fa68;outline-offset:2px}button:hover{color:white}
            #close{font:22px/1 system-ui;padding:4px 8px}section{margin:8px 0 14px;overflow-wrap:anywhere}
            .tile{width:32%;max-width:150px;flex-shrink:0;aspect-ratio:1.35;display:grid;place-items:center;background:radial-gradient(ellipse at 15% 10%,#495c37,transparent 90%),#16292d;border-radius:12px;overflow:hidden}
            .tile svg,.tile img{grid-area:1/1}.tile img{width:100%;height:100%;object-fit:cover}.tile svg{width:65%}
            strong{display:block;font-size:18px;line-height:1.2;letter-spacing:-.02em}small{font-size:12px;color:#a2acb9}
            p{color:#c5ccd6;margin:6px 0 0;font-size:13px}footer{border-top:1px solid #ffffff16;padding-top:12px}
            form button{background:#c3fa68;color:#101609!important;padding:9px 18px;font-weight:700;border-radius:22px}
            form button:hover{background:#ddffa4}aside{flex-wrap:wrap;gap:6px;margin-top:10px}aside button{background:#262b34;padding:7px 10px}
            @container(max-width:290px){section{display:block}.tile{display:none}form button{padding:9px 12px}}
          </style><article>
          <header><span></span><button id="close" type="button">×</button></header>
          <section><div class="tile"><svg viewBox="0 0 100 80" fill="none" aria-hidden="true"><rect x="10" y="20" width="80" height="44" rx="16" stroke="#c3fa68" stroke-width="5"/><path d="M24 42h20m-10-10v20" stroke="#dfefdd" stroke-width="6"/><circle cx="64" cy="47" r="5" fill="#b9eb76"/><circle cx="76" cy="36" r="5" fill="#fff"/></svg></div><div><strong></strong><small></small><p></p></div></section>
          <footer><button id="report" type="button" aria-expanded="false"></button>
          <form method="post" target="_blank" rel="noopener"><input type="hidden" name="ticket"><input type="hidden" name="op" value="play"><input type="hidden" name="locale"><button type="submit"></button></form></footer>
          <aside hidden></aside><div role="status"></div></article>`;
          const q = (sel) => root.querySelector(sel);
          q("header span").textContent = t.next;
          q("#close").setAttribute("aria-label", t.close);
          q("#close").onclick = clear;
          q("strong").textContent = data.title;
          q("small").textContent = [data.author, data.host]
            .filter(Boolean)
            .join(" · ");
          q("p").textContent = data.summary;
          if (data.image) {
            const image = new Image();
            image.alt = "";
            image.referrerPolicy = "no-referrer";
            image.onload = () => q(".tile").replaceChildren(image);
            image.src = data.image;
          }
          ticket = q("[name=ticket]");
          ticket.value = data.ticket;
          q("[name=locale]").value = locale;
          q("form").action = endpoint;
          q("form button").textContent = t.play + " ↗";
          q("form").onsubmit = () => {
            if (busy) return false;
            busy = true;
            clearTimeout(timer);
            timer = setTimeout(clear, 500);
          };
          const report = q("#report"),
            menu = q("aside");
          report.textContent = t.report;
          report.onclick = () => {
            menu.hidden = !menu.hidden;
            report.setAttribute("aria-expanded", String(!menu.hidden));
          };
          for (const reason of ["broken", "content", "other"]) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = t[reason];
            b.onclick = async () => {
              if (busy) return;
              busy = true;
              clearTimeout(timer);
              menu.hidden = true;
              q("footer").hidden = true;
              const ok = await call("report", reason).catch(() => null);
              q("[role=status]").textContent = ok ? t.done : t.error;
              timer = setTimeout(clear, 3500);
            };
            menu.append(b);
          }
          element.appendChild(host);
        }
        let waiting = false,
          identity;
        async function refresh() {
          if (waiting || busy || abort.signal.aborted || document.hidden) return;
          waiting = true;
          clearTimeout(timer);
          try {
            const data = await call("offer");
            if (busy || abort.signal.aborted) return;
            const id = JSON.stringify([
              data.title,
              data.author,
              data.host,
              data.summary,
              data.image,
            ]);
            if (!ticket) {
              identity = id;
              render(data);
            } else if (id !== identity) return clear();
            else ticket.value = data.ticket;
            timer = setTimeout(refresh, 15000);
          } catch {
            if (!busy) clear();
          } finally {
            waiting = false;
          }
        }
        document.addEventListener("visibilitychange", refresh);
        refresh();
        return clear;
      },
    };
  })(service);
  // END synced post-round renderer

  // Only called by a game after completion. No score or player data is used.
  function mountRecommendation(container, options) {
    if (!(container instanceof HTMLElement)) return () => {};
    const locale = typeof options?.locale === "string" ? options.locale : "";
    try {
      return partnerCards.mount(container, key, locale);
    } catch {
      // Unsupported DOM features must not prevent replay.
      return () => {};
    }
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
    mountShare,
    mountRecommendation,
  });
  if (read(".consent") === "yes") consent(true);
  window.dispatchEvent(new Event("joyshuffle:ready"));
})();
