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
<script async src="https://joyshuffle.com/sdk/joyshuffle-0.2.0.js" data-install="YOUR_INSTALL_ID"></script>
```

2. 将该作品的 HTML 代码复制到游戏页面。每个安装 ID 只用于写入。请勿把登录凭据放到前端。
3. 脚本异步加载，接入时监听 `joyshuffle:ready` 并检查 `window.JoyShuffle` 是否可用。加载前的调用不会排队。游戏本身无需等待 SDK。自托管脚本需加 `data-endpoint="https://joyshuffle.com"`，允许浏览器连接该地址。

## 对局和反馈

- 玩家明确同意后调用 `JoyShuffle.consent(true)`。撤回调用 `JoyShuffle.consent(false)`，清除本机分析标识。若要在同意前完全避免请求 JoyShuffle，请自托管脚本或延迟加载。
- 首次有效操作时调用 `gameStart({mode:"computer"})`，暂停和恢复时调用 `gamePause()`、`gameResume()`。正常结束调用 `gameEnd({result:"win"})`，中途重开用 `abort`。支持的参数见[类型定义](joyshuffle.d.ts)。
- 玩家主动提交时单独调用 `await JoyShuffle.feedback(text)`，返回是否成功。最多 500 字符，仅作私有留言。请勿包含个人信息。
- 时间由心跳估算，隐藏和闲置超过 90 秒时暂停。香港午夜重置，跨日对局可能未完成。用户同意后，浏览器保存授权选择和安装独立的每日随机标识。存储不可用时日 UV 可能偏低。事件只用于统计，不能用于支付、发奖或判断归属。
- 看板展示近七天指标及最近 30 条私有留言。记录满 30 天后按计划清理。停用安装后旧代码失效，历史报告隐藏，重新启用将分配新 ID。移除代码和调用即可卸载。

0.2.0 增加作品认领，已接入的 0.1.0 仍然可用，无需 npm 或构建步骤。MIT 许可仅适用于本客户端库。联系 [JoyShuffle](mailto:contact@joyshuffle.com)。
