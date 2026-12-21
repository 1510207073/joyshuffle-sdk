# JoyShuffle 网页游戏 SDK

[English](README.md) · [最小示例](example.html) · [墨线五子棋](https://inkline-five.shaper25.chatgpt.site/)

## 安装

1. 在 [JoyShuffle](https://joyshuffle.com/zh) 登录并认领作品。审核后打开[我的游戏](https://joyshuffle.com/zh/library?tab=works)，选择「SDK · 游戏统计」，点击「启用 SDK」。
2. 将该作品的 HTML 代码复制到游戏页面。每个安装 ID 只用于写入。请勿把登录凭据放到前端。
3. 脚本异步加载，接入时监听 `joyshuffle:ready` 并检查 `window.JoyShuffle` 是否可用。加载前的调用不会排队。游戏本身无需等待 SDK。自托管脚本需加 `data-endpoint="https://joyshuffle.com"`，允许浏览器连接该地址。

## 对局和反馈

- 玩家明确同意后调用 `JoyShuffle.consent(true)`。撤回调用 `JoyShuffle.consent(false)`，清除本机分析标识。若要在同意前完全避免请求 JoyShuffle，请自托管脚本或延迟加载。
- 首次有效操作时调用 `gameStart({mode:"computer"})`，暂停和恢复时调用 `gamePause()`、`gameResume()`。正常结束调用 `gameEnd({result:"win"})`，中途重开用 `abort`。支持的参数见[类型定义](joyshuffle.d.ts)。
- 玩家主动提交时单独调用 `await JoyShuffle.feedback(text)`，返回是否成功。最多 500 字符，仅作私有留言。请勿包含个人信息。
- 时间由心跳估算，隐藏和闲置超过 90 秒时暂停。香港午夜重置，跨日对局可能未完成。用户同意后，浏览器保存授权选择和安装独立的每日随机标识。存储不可用时日 UV 可能偏低。事件只用于统计，不能用于支付、发奖或判断归属。
- 看板展示近七天指标及最近 30 条私有留言。记录满 30 天后按计划清理。停用安装后旧代码失效，历史报告隐藏，重新启用将分配新 ID。移除代码和调用即可卸载。

0.1.0 为浏览器首版，无需 npm 或构建步骤。MIT 许可仅适用于本客户端库。联系 [JoyShuffle](mailto:contact@joyshuffle.com)。
