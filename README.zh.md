# JoyShuffle 网页游戏 SDK

[English](README.md) · [最小示例](example.html) · [墨线五子棋](https://inkline-five.shaper25.chatgpt.site/)

## 认领作品

登录 [JoyShuffle](https://joyshuffle.com/zh)，打开游戏详情，选择「认领游戏」。在下面两种方式中任选一种。**直接复制页面生成的完整标签**，将它放进收录网址返回的原始 HTML 的 `<head>` 内。下方的 `YOUR_CLAIM_CODE` 只是示例。

**SDK 验证（推荐）** 适合之后准备接入游戏统计或私密反馈的作者。

```html
<script async src="https://joyshuffle.com/sdk/joyshuffle-0.2.0.js" data-claim="YOUR_CLAIM_CODE"></script>
```

**Meta 标签验证** 只需一行 HTML，无需脚本。

```html
<meta name="joyshuffle-creator-verification" content="YOUR_CLAIM_CODE">
```

发布后，在申请发起的七天内回到原申请，选中相同方式并点击「验证官网」。可从[我的游戏](https://joyshuffle.com/zh/library?tab=works)继续。服务端读取收录页面，不执行 JavaScript。验证失败时，请检查该 HTTPS 页面能否直接公开访问且不重定向，查看网页源代码，确保 head 开头附近只保留一个当前验证标签。过期后重新申请，移除旧标签。

认领脚本使用官方版本，不能改成自托管路径。它不启动统计，也不读取或写入本地存储。`joyshuffle:claim-ready` 仅表示脚本已加载，认领结果以站内显示为准。验证成功后可移除标签。

## 可选的统计与私密反馈

1. 认领成功后，打开[我的游戏](https://joyshuffle.com/zh/library?tab=works)，选择「SDK · 游戏统计」并启用。将验证标签替换为该作品的安装代码。不要在同一个标签上同时放置 `data-claim` 和 `data-install`。

```html
<script async src="https://joyshuffle.com/sdk/joyshuffle-0.5.0.js" data-install="YOUR_INSTALL_ID"></script>
```

2. 将该作品的 HTML 代码复制到游戏页面。每个安装 ID 只用于写入。请勿把登录凭据放到前端。
3. 脚本异步加载，接入时监听 `joyshuffle:ready` 并检查 `window.JoyShuffle` 是否可用。加载前的调用不会排队。游戏本身无需等待 SDK。自托管脚本需加 `data-endpoint="https://joyshuffle.com"`，允许浏览器连接该地址。

## 对局和反馈

- 玩家明确同意后调用 `JoyShuffle.consent(true)`。撤回调用 `JoyShuffle.consent(false)`，清除本机分析标识。若要在同意前完全避免请求 JoyShuffle，请自托管脚本或延迟加载。
- 首次有效操作时调用 `gameStart({mode:"computer"})`，暂停和恢复时调用 `gamePause()`、`gameResume()`。正常结束调用 `gameEnd({result:"win"})`，中途重开用 `abort`。支持的参数见[类型定义](joyshuffle.d.ts)。
- 玩家主动提交时单独调用 `await JoyShuffle.feedback(text)`，返回是否成功。最多 500 字符，仅作私有留言。请勿包含个人信息。
- 时间由心跳估算，隐藏和闲置超过 90 秒时暂停。香港午夜重置，跨日对局可能未完成。用户同意后，浏览器保存授权选择和安装独立的每日随机标识。存储不可用时日 UV 可能偏低。事件只用于统计，不能用于支付、发奖或判断归属。
- 看板展示近七天指标及最近 30 条私有留言。记录满 30 天后按计划清理。停用安装后旧代码失效，历史报告隐藏，重新启用将分配新 ID。移除代码和调用即可卸载。

0.5.0 新增可选的游戏互荐，保留战绩分享和局后反馈。已接入的 0.1.0 至 0.4.0 仍受支持。认领作品时请继续使用上面的 0.2.0 验证标签，无需 npm 或构建步骤。MIT 许可仅适用于本客户端库。联系 [JoyShuffle](mailto:contact@joyshuffle.com)。

## 可选的局后反馈 · 0.5.0

在结算区添加下面的空容器。已加载上面的 0.5.0 托管脚本时无需重复引入。自行托管时，使用本包的 joyshuffle.js 和下面的脚本，填入已授权的安装 ID。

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

只在正常结算时调用 onFinished，不依赖 gameEnd 或统计授权。若脚本还未加载，在 joyshuffle:ready 时先检查结算画面是否仍在，参见[最小示例](example.html)。悔棋、重开或离开时调用 onRestartOrExit。同一容器重复挂载会替换旧入口。脚本不可用时保留重开和原有操作。

- 问题可选上手 start、操作 controls、难度 difficulty、自由留言 free（默认）。locale 默认取页面语言，支持 en、zh、it、nl、ja、hu、es、fr、de、ko、tr，未知语言回退英语。
- branding 默认关闭。设为 true 时显示可选的 JoyShuffle 链接，不自动跳转。容器可通过 --joy-accent 调整强调色。如站点限制内联样式，给脚本提供同时允许样式的 nonce。
- 玩家主动发送才提交私密留言。回答与预设问题、换行合计最多 500 个 UTF-16 代码单元，自由留言仅发送回答。可在提交前预览完整内容，无须重复调用 feedback()。
- 仅 HTTP 204 确认成功。请求失败时不确定是否送达，草稿保留至关闭或卸载，不自动重试。移除组件时调用清理函数并删除挂载调用。

## 战绩分享

在已验证作品的「我的游戏」中启用 SDK，打开「分享战绩」生成接入代码，或在脚本就绪后使用下面的示例。将作品路径标识和标题替换为公开目录中的信息。正常结算时调用 onFinish，传入真实结果和分数。战绩和私密反馈使用独立容器。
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

- score（分数）和 moves（总步数）二选一，必须为非负安全整数。result 支持 win、loss、draw、black、white。mode 可选 solo（默认）、multi、local、computer。中途退出时无需挂载。
- locale 支持 en、zh、it、nl、ja、hu、es、fr、de、ko、tr。默认读取网页语言，未支持的语言回退到英语。
- 默认主题 arcade。五子棋使用 theme 为 gomoku，按 15×15 棋盘、黑先和总手数计算。双人 local 使用 black、white 或 draw，人机 computer 使用 win、loss 或 draw，平局须为 225 手。
- 再次挂载会替换旧入口，参数无效不显示。重开、悔棋或退出前调用返回的清理函数。异步加载可参考作者面板生成的代码，监听 joyshuffle:ready 并在重开时取消等待。
- 玩家预览战绩和对应语言的 JoyShuffle 详情链接，主动选择复制、系统分享或下载 PNG。组件不依赖统计授权，不向服务器上传战绩。只传公开游戏名，不传玩家昵称、标识、棋谱、答案或私密留言。分数由游戏提供，平台不验证成绩或确认送达。

## 可选的游戏互荐

两位作者分别在[我的游戏](https://joyshuffle.com/zh/library?tab=works) → SDK → 游戏互荐中加入。一方邀请，另一方同意后才会生效。添加代码不会自动报名，双方随时可退出。

只加载一次 0.5.0 安装脚本。原来使用独立 round-picks.js 的作品需替换旧脚本和挂载代码。将容器放在「再来一局」按钮之外，正常结算后调用 `showPick()`。重开、悔棋、切换模式、中断或卸载前调用 `clearPick()`。互荐与统计同意互相独立。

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

可选语言跟随页面或浏览器，支持与站点一致的 11 种语言，未知语言回退至英语。互荐请求使用安装标识和语言，不携带分数、棋谱、私密反馈或玩家标识。卡片可见时每 15 秒复核一次。没有合适的作品或请求失败时，容器保持为空。玩家可以关闭、举报或点击「去玩」。跳转前服务端再次检查资格，去玩点击和实际开局分开统计。

自行托管时需要设置 `data-endpoint="https://joyshuffle.com"`。若网站配置了内容安全策略，请允许连接 JoyShuffle 和向该域提交表单。保持已验证的游戏来源不变。
