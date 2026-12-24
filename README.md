# JoyShuffle Web SDK

Add optional analytics, private feedback, result sharing and post-round game recommendations to a browser game. The SDK is dependency-free and runs without a player login. [中文指南](README.zh.md) · [Example](example.html) · [Inkline Five](https://inkline-five.shaper25.chatgpt.site/)

## Claim a game

Sign in to [JoyShuffle](https://joyshuffle.com/en), open the game listing and select **Claim this game**. Pick **one** method. Copy the generated tag into the original HTML `<head>` at the exact listed URL. The examples below use a placeholder in place of your claim code.

**SDK (recommended)** if you plan to add analytics or private feedback later.

```html
<script async src="https://joyshuffle.com/sdk/joyshuffle-0.2.0.js" data-claim="YOUR_CLAIM_CODE"></script>
```

**Meta tag** for verification without a script.

```html
<meta name="joyshuffle-creator-verification" content="YOUR_CLAIM_CODE">
```

Publish, then return to the request within seven days, select the same method and click **Verify website**. You can resume in [My games](https://joyshuffle.com/en/library?tab=works). JoyShuffle fetches the listed page without running JavaScript. If verification fails, check that the HTTPS page is public without redirects. Use View Source and keep exactly one current proof near the start of the head. For expired requests, apply again and replace the old tag.

Use the official script URL for SDK verification. Claim mode does not collect analytics or access browser storage. The optional `joyshuffle:claim-ready` event only signals local script loading. Check approval on JoyShuffle. You may remove the tag after verification.

## Optional analytics and private feedback

1. After verification, open [My games](https://joyshuffle.com/en/library?tab=works), choose **SDK · Game analytics** and enable it. Replace your claim tag with the installation snippet. Never combine `data-claim` and `data-install` on one tag.
2. Copy the HTML snippet for your game. The public installation ID only accepts writes from the configured site origin. Keep account credentials out of client code. Each installation belongs to a single game.
3. Put the snippet on the game page. Replace the placeholder below with your own installation ID. Use the ready event for asynchronously loaded code. No analytics are collected by default.

```html
<script async src="https://joyshuffle.com/sdk/joyshuffle-0.5.0.js"
        data-install="YOUR_INSTALL_ID"></script>
```

For a self-hosted copy, set the script attribute `data-endpoint="https://joyshuffle.com"`. Allow that origin in your site's connect-src policy. To avoid contacting JoyShuffle before consent, host the script yourself or load it after consent.

## Round events

```js
// In response to an explicit choice by the player
window.JoyShuffle?.consent(true)

// Call these from actual game transitions
window.JoyShuffle?.gameStart({mode: "computer"})
window.JoyShuffle?.gamePause()
window.JoyShuffle?.gameResume()
window.JoyShuffle?.gameEnd({result: "win"})

// On explicit private feedback submission, separately from analytics
const sent = await window.JoyShuffle?.feedback("The tutorial helped.")

// Let players withdraw at any time
window.JoyShuffle?.consent(false)
```

See [types](joyshuffle.d.ts) for supported modes and results. Wait for `window.JoyShuffle` or listen for `joyshuffle:ready` before offering controls. Calls before load are not queued. Keep playing if the SDK is unavailable. Feedback is limited to 500 characters and resolves to a boolean. Never include personal details, secrets or game state.

## Counting and privacy

- Count one start on the first real action, not on a menu. Report an unfinished round as `abort`. A hidden page pauses timing. Timing is estimated from heartbeats and stops after 90 seconds of inactivity. The counter resets at midnight in Hong Kong. A round spanning midnight may be incomplete.
- With permission, the client stores a consent flag and a daily random browser ID scoped to the installation. Page views, active seconds, mode and result go to JoyShuffle. A browser blocking storage may contribute views without a daily unique count. A shared screen counts as one browser.
- Your dashboard shows seven days of metrics and up to 30 recent private messages. Records expire after 30 days on the cleanup schedule. Counts are best effort. Never use these client events as proof of ownership, payment or rewards.
- Explain the data collection to players, offer withdrawal, and request feedback separately. The SDK does not capture moves, keystrokes or page URLs in event bodies. No third-party cookies are sent with the event request.
- Disable the installation in My games to stop writes and hide its reports. Re-enabling creates a new ID. Remove the snippet and hooks to uninstall. Keep a copy of your prior release to roll back.

## Release 0.5.0

Adds optional partner recommendations alongside result sharing and end-of-round feedback. Existing 0.1.0 through 0.4.0 installations remain supported. Keep the 0.2.0 verification tag shown above for claims. No build or npm package required. Download the tagged files or use the versioned script. The MIT license covers this client library. The hosted analytics service and games are separate. [Contact](mailto:contact@joyshuffle.com)

## Optional end-of-round feedback · 0.5.0

Load the 0.5.0 installation script above once. For self-hosting, use the bundled joyshuffle.js and the example below instead. Add the empty container to your results screen in either case.

```html
<div id="feedback"></div>
<script async src="./joyshuffle.js" data-install="YOUR_INSTALL_ID"
        data-endpoint="https://joyshuffle.com"></script>
```

```js
let dispose;
function onFinished() {
  dispose = window.JoyShuffle?.mountFeedback?.(
    document.getElementById("feedback"),
    { prompt: "difficulty", branding: false }
  );
}
function onRestartOrExit() {
  dispose?.();
}
```

Call onFinished after normal completion only, independently of gameEnd or analytics consent. If loading asynchronously, also check whether the result is still visible on joyshuffle:ready, as in [the example](example.html). Dispose before undo, replay or navigation. Remounting in the same container replaces its previous entry. Keep restart available even if the SDK fails to load.

- Choose start, controls, difficulty or free (default). Pass locale to override the document language. Supported languages are en, zh, it, nl, ja, hu, es, fr, de, ko and tr. Unsupported locales fall back to English.
- Branding is off by default. Set branding to true for an optional JoyShuffle link. No automatic navigation. For a custom accent, set --joy-accent on the container. If your CSP requires a nonce for styles, include a permitted nonce on the script.
- Only a deliberate submission sends private feedback. A preset question and newline count toward the 500 UTF-16 unit limit. Free text sends just the answer. The preview shows the exact message. Do not call feedback() again for the same message.
- Delivery is confirmed only on HTTP 204. A failed request may have arrived. The draft stays until closed or removed and is never retried automatically. To remove the entry, call the disposer and remove the mount calls.

## Share a result

Enable the SDK for your verified game. Use the **Share result** switch in My games to generate the integration or use the following code after the script is ready. Call onFinish with the actual result and score only when a round finishes. Replace the placeholders with your public listing slug and game title. Keep the private feedback form in a separate container.
```html
<div id="joy-result"></div>
```

```js
let clearShare;
function onFinish(result, score) {
  clearShare?.();
  clearShare = window.JoyShuffle?.mountShare?.(
    document.getElementById("joy-result"),
    { slug: "your-game", title: "Your Game", result, mode: "solo", score }
  );
}
function onUndoRestartOrExit() {
  clearShare?.();
  clearShare = undefined;
}
```

- Use exactly one nonnegative safe integer, either score or moves. Results are win, loss, draw, black or white. Use solo (default), multi, local or computer for mode. Omit aborted games.
- Set locale to en, zh, it, nl, ja, hu, es, fr, de, ko or tr. The default is the document language with an English fallback.
- The default theme is arcade. The gomoku theme uses total moves on a 15×15 board, starting with black. For local play use black, white or draw. Against the computer use win, loss or draw. A draw requires 225 moves.
- Remounting replaces the previous entry. Invalid data produces no entry. Call the returned cleanup function before undo, restart or exit. For async loading, use the joyshuffle:ready event and clear stale listeners, as in the generated snippet.
- The player previews the result and a localized JoyShuffle listing URL, then chooses to copy, invoke supported system sharing or download a PNG. The widget does not require analytics consent and sends no results to a server. Use the public game title only. Never pass player names, identifiers, moves of the game, or private answers. The game supplies the result. JoyShuffle does not verify the score or confirm delivery.

## Optional game exchange

Both creators must opt in under [My games](https://joyshuffle.com/en/library?tab=works) → SDK → Game exchange. Invite one eligible game and wait for its creator to accept. Adding code does not enroll a game. Either side may leave.

Load the 0.5.0 installation script once. If migrating from the separate round-picks.js snippet, replace its script and hooks. Keep the slot away from replay controls. Call `showPick()` only after a completed round, even when analytics are off. Call `clearPick()` before replay, undo, mode changes, abort or unmount.

```html
<div id="joy-pick"></div>
<script>
let stopPick;
function clearPick() {
  window.removeEventListener("joyshuffle:ready", showPick);
  stopPick?.();
  stopPick = undefined;
}
function showPick() {
  clearPick();
  if (!window.JoyShuffle) {
    window.addEventListener("joyshuffle:ready", showPick, { once: true });
    return;
  }
  stopPick = window.JoyShuffle.mountRecommendation?.(
    document.getElementById("joy-pick"),
    { locale: document.documentElement.lang }
  );
}
window.addEventListener("pagehide", clearPick);
</script>
```

The optional locale defaults to the document or browser language, with English fallback. The 11 supported languages match JoyShuffle. The widget requests an offer with the installation ID and locale, without scores, moves, feedback or player identifiers. It checks availability every 15 seconds while visible. Missing partners and failed requests leave the slot empty. Players may dismiss, report or open the game. The service checks eligibility again before redirecting. Confirmed Play clicks are counted separately from starts.

Self-hosted scripts need `data-endpoint="https://joyshuffle.com"`. Allow connections and form submissions to JoyShuffle in your site's content security policy. Keep the verified game origin unchanged.
