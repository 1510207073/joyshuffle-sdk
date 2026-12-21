# JoyShuffle Web SDK

Add opt-in game analytics and a private feedback channel to your own browser game. The SDK is dependency-free and runs without a player login. [中文指南](README.zh.md) · [Example](example.html) · [Inkline Five](https://inkline-five.shaper25.chatgpt.site/)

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
<script async src="https://joyshuffle.com/sdk/joyshuffle-0.2.0.js"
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

## Release 0.2.0

Adds optional site verification. Existing 0.1.0 installations remain supported. No build or npm package required. Download the tagged files or use the versioned script. The MIT license covers this client library. The hosted analytics service and games are separate. [Contact](mailto:contact@joyshuffle.com)
