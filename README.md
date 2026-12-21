# JoyShuffle Web SDK

Add opt-in game analytics and a private feedback channel to your own browser game. The SDK is dependency-free and runs without a player login. [中文指南](README.zh.md) · [Example](example.html) · [Inkline Five](https://inkline-five.shaper25.chatgpt.site/)

## Install

1. Sign in at [JoyShuffle](https://joyshuffle.com/en). Claim your game from its listing. After approval open [My games](https://joyshuffle.com/en/library?tab=works), choose **SDK · Game analytics** and enable it.
2. Copy the HTML snippet for your game. The public installation ID only accepts writes from the configured site origin. Keep account credentials out of client code. Each installation belongs to a single game.
3. Put the snippet on the game page. Replace the placeholder below with your own installation ID. Use the ready event for asynchronously loaded code. No analytics are collected by default.

```html
<script async src="https://joyshuffle.com/sdk/joyshuffle-0.1.0.js"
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

## Release 0.1.0

Initial browser release. No build or npm package required. Download the tagged files or use the versioned script. The MIT license covers this client library. The hosted analytics service and games are separate. [Contact](mailto:contact@joyshuffle.com)
