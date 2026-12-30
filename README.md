# 轻盈 · 安卓个人智能体

[**下载 v0.1.0**](https://github.com/WOO-woo-Waf/mobile-personal-agent/releases/tag/v0.1.0)　·　[产品与技术方案](docs/PLAN.md)　·　[从源码构建](docs/BUILD.md)　·　[代码与食物数据来源](THIRD_PARTY_NOTICES.md)

打开手机，告诉助手「中午吃了 180 克蒸米饭」，核对热量后记入账本。再问「晚餐如果吃 500 千卡，今天的缺口是多少？」助手读取同一本账，试算后保留原记录。

轻盈是运行在 Android 上的个人智能体项目，首个模块是减脂助手。它给 [Operit](https://github.com/AAswordman/Operit/releases/tag/v1.12.2) 增加 12 个工具和侧栏面板，也可以单独打开轻盈查食物、拍营养表、看明细。账本与计算留在手机，对话和识图按需调用自己的云模型。日常使用无需电脑、Root 或本地模型。

<p align="center">
  <img src="docs/images/chat.png" alt="轻盈对话和当天预算" width="24%">
  <img src="docs/images/food.png" alt="按食物名和克重查询中式食物库" width="24%">
  <img src="docs/images/today.png" alt="今日明细和撤销" width="24%">
  <img src="docs/images/week.png" alt="七日摄入趋势" width="24%">
</p>

上图使用虚构数据渲染应用页面。新安装的账本为空。

## 在手机上开始

1. 安装 [health-bridge.apk](https://github.com/WOO-woo-Waf/mobile-personal-agent/releases/download/v0.1.0/health-bridge.apk)，需要 Android 10 或更高版本。打开「轻盈 · 减脂助手」，可先在右上角设置里切换到演示账本。
2. 在「对话」点「查食物」，输入「蒸米饭」和 180 克。应得到约 209 千卡。核对后点「确认记入」，到「今日明细」修改或撤销。这个流程可离线使用。
3. 要用对话或照片，在轻盈设置中填写兼容 OpenAI Chat Completions 的完整 HTTPS 地址、模型 ID 和自己的 API Key。地址以 `/chat/completions` 结尾。模型需要支持工具调用，识图还需要图像输入。不要把密钥发到对话或 GitHub。
4. 要让通用助手也能操作这本账，另装 [Operit 官方 v1.12.2](https://github.com/AAswordman/Operit/releases/tag/v1.12.2)。将 [meal-preview.toolpkg](https://github.com/WOO-woo-Waf/mobile-personal-agent/releases/download/v0.1.0/meal-preview.toolpkg) 下载到手机，在 Operit 的工具包管理中导入并启用「减脂助手」。Operit 需单独配置模型，按提示授权 `use_package` 和需要的 `meal_preview` 工具。保留其他工具的询问设置。
5. 从 Operit 侧栏打开「减脂助手」，或说「请调用 meal_preview 查询今天的账本」。确认读到同一本账。若界面未刷新，重开会话再查一次。写入、修改、撤销都会改变当前账本。

## 每日怎么用

| 想做的事 | 操作与结果 |
|---|---|
| 记包装食物 | 先输入实际吃了多少，再点拍照或相册。每 100 克 630 千焦的卤蛋吃 100 克，约 151 千卡。先看草稿，按实物标签修正后确认 |
| 估算家常菜 | 查「青椒肉丝 160 克」或「西红柿炒蛋」。中式配方会显示估算来源，可按实际用油、份量和门店说明修改 |
| 改一笔 | 「刚才那份改成 90 克」，或点今日明细修改。最近记录可复用，账本保留最近 30 次变更供撤销 |
| 算剩余预算 | 自定目标缺口上下限，填写预计全天总消耗。假设已吃 1500、全天消耗 2400、目标 300–500 千卡，可再安排 400–600 千卡。试算再吃 500，预计缺口 400，试算本身不写账 |
| 看一周 | 可手报体重、体脂、步数与活动消耗。步数和活动消耗不会重复加到全天总量。七日趋势不把空白日当作零摄入 |

### 中式食物库

内置 [2,255 条食物与配方记录](modules/bridge/light/assets/chinese_foods.tsv)，支持 5,742 个查询词，包含 2,160 条中文营养样品、[91 道中式配方](modules/bridge/light/data/chinese_recipes.tsv)、米饭与馒头两项主食参考和两项鸡胸肉参考。支持米饭、卤蛋、花卷、无糖豆浆、蛋炒饭、麻婆豆腐等日常叫法。包装食品优先用实物营养表。同名菜的油量、固形物和含水量会改变结果。通用食物库无法代表具体品牌或门店，未匹配时可拍标签或手工补录。

### 实现范围

- [Android 组件](modules/bridge)复用轻食记的图像识别提示和公开食物数据，适配 Fud AI 的累计能量逻辑。本项目维护一份手机账本，不读写两个原版应用的私有数据库。
- [Operit 插件](modules/fatloss)提供 `today`、`week`、`lookup`、`log`、`update`、`undo`、`body`、`activity`、`goal`、`preview_budget`、`preview_label`、`open`。健康接口按宿主包名和发布签名验证调用方。非官方签名的宿主可能被拒绝。
- v0.1.0 需要自行提供全天消耗。荣耀健康自动同步、跨日品牌规格库、自动提醒及电脑协同仍在[规划中](docs/PLAN.md)。正式记账使用克重，只有毫升时可能还需提供密度或实重。语音依赖系统识别服务或输入法。
- 荣耀 70 真机测试来自先前开发版。公开版更换了模型配置和食物数据，已做构建、签名和程序检查，尚未在该机重新安装验证。详细步骤见[验收记录](docs/PLAN.md#device-check)。

## 数据和隐私

健康日记、聊天与草稿存放在应用私有目录，个人与演示账本分开。设置里的 API Key 由 Android Keystore 保护。模型连接和语音服务可能产生网络费用。使用轻盈对话时，所选服务会收到本次输入、今日摘要、待确认草稿及最近至多六条历史消息。识图会上传所选图片的缩放副本和附加说明。请先裁掉无关的个人信息。Operit 有自己的模型、历史和权限设置，启用的插件共用宿主身份，只安装可信插件。卸载或清除应用数据可能丢失账本。

所有热量和体重折算仅供记录与估算。目标由用户设置，能量当量无法预测次日体重。请勿把示例数字当作个人处方。

## 开源

项目代码按 [AGPL-3.0-only](LICENSE) 发布。第三方代码、数据和工具沿用各自条款，见[第三方说明](THIRD_PARTY_NOTICES.md)。发布页提供签名 APK 和 ToolPkg，源码和构建脚本随同名标签提供。
