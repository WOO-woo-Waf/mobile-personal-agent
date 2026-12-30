# 轻盈的产品方案、技术选型和验收路径

**阅读范围**　[首页](../README.md)列出 v0.1.0 的可用功能。本文保留完整产品设想、开源调研和备选路线。第 1–3 节是长期体验目标，第 4–5 节比较上游版本，第 6–8 节描述运行方式及待接入的数据源，第 9–12 节区分已交付、待实现与实验结果。

## 1　希望怎样完成一天的记录

已确认的偏好包括手机执行工具、手机保存账本、需要时调用云模型。用户自己设定每日缺口范围，助手随活动更新还可以吃多少。已确认的常吃食物直接记并允许撤销。遇到新包装、份量不清、同名多规格或估计误差大时再追问。日常不必进入荣耀运动健康浏览广告、找数据或重复记账。

下表是拟做的交互，所有数值均为演示，无个人目标设定含义。

| 你说或发的内容 | 助手应该做什么 | 你看到的结果 |
|---|---|---|
| 早上「今天 160 斤，体脂 23%」 | 写入本次测量，区分测量时间和提交时间。档案已有身高就重算 BMI | 「已记 80.0 kg，体脂 23%。」卡片可改时间和撤销。体脂沿用设备或本人数据 |
| 第一次拍卤蛋包装，说「每颗可食部分 50 克」 | 读品牌、规格、能量单位、每 100 克或每份、净含量和份数。看不清就只问缺的字段 | 假设标签为 630 kJ/100 g，折合每颗约 75 千卡。先确认食物卡，单纯建档不算吃过 |
| 隔天「早餐还是两个卤蛋」 | 从本人确认过的常吃库取同一规格，按未取整的单份值计算并写入 | 「两颗共 100 克，约 151 千卡，已记早餐。」可点撤销。无需再拍照 |
| 「刚才只吃了一个」 | 找到刚才那笔，把数量 2 改成 1。多条候选时再让你选 | 早餐改为约 75 千卡，账本、聊天卡片和今日预算同步更新 |
| 牛奶照片加「一盒 250 毫升，喝了半盒」 | 按每 100 毫升的标示计算 125 毫升。若标示为每 100 克且只有体积，就补问克重或密度 | 保存该品牌和规格，下次能理解「半盒」「一盒」。不把一整盒当成一份摄入 |
| 「中午大米先生，熟米饭 180 克，青椒肉丝 160 克」 | 分开找米饭和菜的参考值。熟重匹配熟食，油量和肉菜比例不确定时给区间 | 列出各项克重、每 100 克热量、来源和估算范围。确认后可存成个人常点组合 |
| 「整盒去皮后 460 克，还剩 80 克」 | 算出实际吃了 380 克。只有整餐重量时，优先询问米饭占比或是否沿用同款组合 | 总重能确认，配比仍可能有误。可选择估算后入账，保留低置信标记 |
| 下午「今天已经走了 8200 步，运动消耗 320 千卡」 | 更新当日累计值。判断这 320 是活动量、单次锻炼还是含静息的总量 | 面板列出采用的数据和未叠加的参考项。晚些报 10000 步只更新到 10000 |
| 晚饭前「再吃一份常点套餐会怎样」 | 先模拟，提供原份量、少一点米饭或换一项的差异 | 只预览预计缺口和剩余额度。说「就按第二个记」才落账 |
| 晚上「结一下今天，最近一周怎么样」 | 复核漏餐、重复记录、消耗覆盖时间和待确认项，回看最近 7 天完整记录 | 展示估算缺口、是否落在目标内、体重趋势和一条次日调整建议。资料缺失的日子单列 |

<a id="panels"></a>
## 2　对话为主，面板可操作

| 入口 | 内容与操作 |
|---|---|
| 首页对话 | 顶部常驻一张今日卡，下方是对话。文字、按住说话、相机、相册、系统分享进入同一条记录流程。支持补记昨天、连续纠正、撤销和试算。工具返回成功后才显示「已记」 |
| 今日 | 已摄入、已发生消耗、预计全天总消耗、目标缺口上下限、剩余摄入范围、数据截至时间。展开可看静息、活动、步数、运动和去重原因。点餐次直接改量 |
| 个人食物库 | 品牌、门店、菜品、别名、条码、每份净重、营养表照片、每克或每毫升能量、常用组合、最近确认时间。支持复制新规格、重新拍表、合并别名和停用旧规格 |
| 身体与活动 | 身高、体重、体脂、BMI、目标体重、静息消耗参考、步数与运动记录。显示测量来源和时间。允许手动选主来源、更正当天异常值 |
| 计划与提醒 | 用户设置缺口范围、餐次习惯、称重时间、睡眠免打扰。早上给预算，餐后缺记录再提醒，晚饭前可试算，晚间提示补漏。已完成的提醒自动跳过。助手可提议调目标，需本人确认 |
| 趋势与复盘 | 日、近 7 天、近 30 天和任意区间。看完整记录天数、日均摄入与消耗、累计净缺口、达标天数、体重 7 日均线、体脂趋势。对照上周同类数据，区分估计误差和实际观察 |
| 工具与隐私 | 查看每个工具可读写的范围、来源、最后同步和失败原因。可暂停联网、切换模型、撤销电脑配对、导出或删除本地数据。默认无广告，不做社区和活动推送 |

<a id="math"></a>
## 3　账怎么算，为什么可信

### 先把今天还能吃多少算对

**晚饭前示例**　用户自己设定缺口 300–500 千卡，预计全天消耗 2400 千卡，已经吃了 1500 千卡。目标总摄入为 1900–2100 千卡，晚饭及加餐合计还可安排 **400–600 千卡**。如果晚饭吃 500 千卡，日终总消耗仍为 2400，最后缺口为 400 千卡。若新增活动让全天预测上调 100 千卡，剩余区间同步上移 100。

- 日终缺口 = 当日总消耗 − 当日总摄入。正数为缺口，负数为盈余。统计时盈余会抵消缺口。
- 当天剩余摄入区间 = ［预计全天消耗 − 缺口上限 − 已摄入，预计全天消耗 − 缺口下限 − 已摄入］。区间已经跨过零时，告诉用户当前处于什么位置。上限也小于零时显示超过目标多少，不给负数餐量、跳餐或惩罚性运动指令。
- 分开显示「截至现在」和「预计全天」。例如 18 时已消耗 1800、已吃 1500，当下差值 300。全天消耗预测 2400 时，晚餐还没记，不能把 900 当成已达成的日终缺口。
- 按误差给判断。若总消耗约 2300–2500，摄入约 1900–2100，缺口可能为 200–600。与目标部分重叠时写「可能达标」，优先提示哪一项最值得补充。不把估算上下界当成统计置信区间。

### 消耗只认一套来源

1. 有可靠的全天总消耗时直接使用。它若已包含静息和活动，步数、跑步和运动卡片只做解释。当天未结束时，只预测尚未覆盖的时段。
2. 只有活动消耗时，核对是否涵盖日常步行与训练，再结合静息估计和未覆盖活动估算全天消耗。只有单次运动数据时需另估日常活动。摄入后的食物热效应等因素会使简化估算有误差。
3. 只有身体档案和步数时，可沿用现有应用的维持热量估算。若估算中已用了活动系数，不再把全天步行热量全部加一遍。资料不够就暂用用户给出的日总消耗，并标明来源。
4. 手机、手表、健康平台和手报可能覆盖同一时间段。按来源、时间段和设备去重。同源同日累计读数按覆盖截止时间选取，迟到的早期快照不能覆盖新值。同一时段允许按更新版本纠错，不能只取最大值。单次事件按唯一标识更新。
5. 只有用户已确认饮食完整、没有待核项且消耗覆盖全天的日期才结算，全天估值仍标明来源。缺口范围全部落在目标内算达标，部分重叠单列「可能达标」，缺失日不补零。达标率分母取完整日数，完整日为零时显示「暂无可结算日期」。实际体重曲线独立按有测量的日期显示。

### 食物和体重

- 换算用本机代码。每 100 克的千焦数 ÷ 4.184 × 实吃克数 ÷ 100，结果为千卡。每份、每包、每 100 毫升独立处理。保留原始单位和未取整值，到展示时再取整。[能量单位换算](https://www.zhangye.gov.cn/wjw/ztzl/jkxj/202308/t20230811_1092724.html)
- 优先采用同规格实物标签与本人核过的数据，其次看商家公开营养数据、明确生熟和做法的成分库，最后才用模型估算。暂未查到足以覆盖「大米先生」各门店各菜品的统一官方每克值。相同品牌的白饭、盖饭和油炒菜分开建档。同一组合有多次可信样本时，按总能量除以总可食克重更新个人参考值，保留样本数和范围。模型猜测不自动升级为已验证数值。
- BMI 按体重公斤数除以身高米数的平方。日常显示斤与公斤，体脂保留原始测量值。档案与每次测量分开保存，更新体重或包装时不重写过去的账。
- 「大概相当于多少斤」作为辅助感知。按常用静态近似 7700 千卡/公斤折算，400 千卡约合 **0.10 斤能量当量**，连续 7 天累计 2800 千卡约合 **0.73 斤**。实际体重受水分、体成分和能量消耗变化影响。主面板并排展示能量当量与实际晨重均线，不承诺第二天会轻多少。长期目标按实测趋势复盘，不按固定系数承诺达标日期。[能量与减重研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC3810417/) · [美国国立卫生研究院体重规划说明](https://www.niddk.nih.gov/health-information/professionals/diabetes-discoveries-practice/nih-body-weight-planner)

目标为本人设定的区间，过大和过小都提示。摄入明显不足、目标不合适或长期趋势异常时暂停进一步压低摄入的建议。没有完整个人评估时不自动开出减重处方。[国家卫生健康委《体重管理指导原则（2024 年版）》](https://www.nhc.gov.cn/wjw/ylyjs/202412/b3d40e0141834897808ce6c9dce76a60/files/1736390749000_59785.pdf)

<a id="reuse"></a>
## 4　开源项目与取舍

### 三个主要项目

| 项目与可用版本 | 已经有的能力 | 直接使用还缺什么 |
|---|---|---|
| [Operit 安卓 v1.12.2，下载页](https://github.com/AAswordman/Operit/releases/tag/v1.12.2) · [版本说明](https://github.com/AAswordman/Operit/blob/v1.12.2/README.zh-CN.md) | 中文通用智能体。多模型、语音、视觉、角色记忆、工具授权、定时工作流、ToolPkg 自定义工具与界面、本机及远程 MCP、终端、SSH、界面操作。可用云模型或 MNN、llama.cpp 本地推理 | 未核实到满足本需求的现成健康工具包。需提供健康账本和首页卡片，隐藏与日常使用无关的开发工具。桌面组件、插件权限和后台表现需实测 |
| [Fud AI 安卓 9.6.0，下载页](https://github.com/apoorvdarshan/fud-ai/releases/tag/android-v9.6.0) · [项目说明](https://github.com/apoorvdarshan/fud-ai) | 自带简体中文。文字、语音、餐食照片、营养表、条码、收藏复用、体重体脂、活动与缺口、趋势、Health Connect、部分蓝牙秤和电脑连接。支持自备模型密钥，基础记账无需账号 | 文字教练和实时语音工具权限不同。需统一入口、增加缺口上下限、中文份量和个人食物版本，接入荣耀。原版自适应目标可能自动调节热量，定制版要改为建议后确认 |
| [轻食记 LightMemo v2.0.1，下载页](https://github.com/Cclicking/lightmemo/releases/tag/v2.0.1) · [项目说明](https://github.com/Cclicking/lightmemo) | 原生中文，拍表、菜品分解、克重区间、个人食物记忆、确认卡片、对话改餐撤销、周报、进阶计划、三餐提醒、离线中英文营养库。内置手机本地 MCP 服务 | 对外工具文档仅列「查今天营养」与「按文字发起识别」。识别完成后仍需核对保存，未见对外完整体重、体脂、运动和改账工具。已有热量差依赖 Health Connect 的总消耗 |

三者均核对了上游发布页的 APK 附件。对应标签的安卓工程最低 API 分别为 26、26、31，即 Android 8、8、12。最低系统要求只能说明安装门槛，不保证厂商系统上模型、麦克风、健康权限和后台服务均可用。[Operit 构建配置](https://github.com/AAswordman/Operit/blob/v1.12.2/app/build.gradle.kts) · [Fud AI 构建配置](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/build.gradle.kts) · [轻食记构建配置](https://github.com/Cclicking/lightmemo/blob/v2.0.1/app/build.gradle.kts)

### 其他候选与适用边界

| 候选 | 适合复用的部分 | 本次取舍 |
|---|---|---|
| [RikkaHub](https://github.com/rikkahub/rikkahub/blob/master/README_ZH_CN.md) · [工具调用流程](https://github.com/rikkahub/rikkahub/blob/master/docs/references/chat-generation-pipeline.md) | 原生 Kotlin 中文对话、多模型、本地工具、MCP、Skills 和工具审批 | 想把入口做得更轻时的候选。健康工具和面板仍要接，需自行维护改版。当前上游为 AGPL-3.0 |
| [Pi 官方安卓用法](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/termux.md) · [Pi Agent Core](https://github.com/earendil-works/pi/tree/main/packages/agent) | Termux 中可在手机上跑 Pi，核心库有工具执行和事件流 | 能验证手机独立运行和自定义工具。终端版还缺相机、原生卡片、健康权限和后台提醒，直接做主界面成本较大 |
| [Google ADK Kotlin](https://github.com/google/adk-kotlin) · [Pi 的第三方 Kotlin 移植](https://github.com/DivyanshGolyan/pi-agent-kotlin) | 如需独立原生 APK，可把本机函数注册成工具，按需复用智能体运行逻辑 | 属于开发组件。前者有安卓示例，后者只覆盖 Pi 的部分能力。已有应用改造不通时再考虑 |
| [Operit 2](https://github.com/AAswordman/Operit2/blob/main/README-zh.md) | 手机、桌面、云端节点间的任务接续和插件设计 | 上游注明预览阶段，数据与插件接口仍可能变化。保留为跨端方向，不先绑定其内部格式 |
| [OpenClaw 官方安卓端](https://github.com/openclaw/openclaw/blob/main/docs/platforms/android.md) | 由电脑或服务器上的 Gateway 调度，手机提供设备能力和交互 | 适合电脑主导。官方安卓端属于配套节点，外部 Gateway 下线会影响工作 |
| [OpenNutriTracker](https://github.com/simonoppowa/OpenNutriTracker/releases) · [Food You](https://github.com/maksimowiczm/FoodYou) · [FitBook](https://github.com/brandonp2412/FitBook) | 查食物、配方、手动份量、离线记录和营养图表。OpenNutriTracker 另有 AI 辅助录入 | 可参考饮食录入体验。本轮没有找到比 Fud AI 更完整的手机语音写账、身体记录和电脑工具组合 |
| [Chompass](https://github.com/fitguyfitguy/Chompass) · [Neutrino](https://github.com/Ytosko/Neutrino) | Chompass 有饮食、身体趋势、本地识别与云端教练。Neutrino 可复用拍照核对后写入 Health Connect 的流程 | 适合专项参考。现有证据不足以确认两者能提供目标中的通用手机助手与完整工具写入 |
| [CookHero](https://github.com/Decade-qiu/CookHero) | 中文饮食计划、营养分析、菜谱、工具调用和 MCP | 适合服务端扩展，个人手机独立记账无需先部署整套后端 |
| [荣耀运动健康 AI 减脂计划](https://www.honor.com/cn/support/content/zh-cn15869583/) | 官方安卓 17.12.1 起有计划、饮食运动记录、缺口和调整建议，可作数值对照 | 现有封闭应用，用作数据来源候选。日常操作全部留在自己的助手 |

采用版本、数据授权和改动清单见[第三方说明](../THIRD_PARTY_NOTICES.md)。兼容范围以固定版本为准。

<a id="existing"></a>
## 5　代码里已经有的工具

这里列出选型时核对的上游实现与设计目标。实际接口见第 9 节。

| 代码入口 | 可以确认什么 | 对产品的影响 |
|---|---|---|
| Operit [桌面组件实例](https://github.com/AAswordman/Operit/blob/v1.12.2/examples/desktop_widget_demo/src/main.ts) · [插件接口](https://github.com/AAswordman/Operit/blob/v1.12.2/examples/types/toolpkg.d.ts) | 已有注册界面、导航、工具箱和桌面组件的接口。插件能承载工具和界面 | 用一个减脂工具包注册「今天」「常吃」「趋势」，桌面点一下进对应页面 |
| Operit [侧边栏记账本](https://github.com/AAswordman/Operit/blob/v1.12.2/examples/sidebar_account_book/manifest.json) · [界面工具调用声明](https://github.com/AAswordman/Operit/blob/v1.12.2/examples/types/compose-dsl.d.ts) | 记账本示例是财务记账，用 WebView、本地终端服务和 React 页面。另有 Compose DSL 工具调用声明 | 可借鉴侧边栏入口。优先试原生卡片读取账本，避免为展示数字常驻网页服务 |
| Fud AI [语音工具执行器](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/services/voice/VoiceToolExecutor.kt#L103-L136) | 已有 `search_foods`、`log_food`、`update_food_entry`、`delete_food_entry`、`log_weight`、`log_body_fat`、`log_workout`，以及确认、写入与撤销处理 | 复用操作和校验。给已确认的常吃规格增加按条件直记策略，不能靠全局关闭确认实现 |
| Fud AI [文字对话](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/services/ai/ChatService.kt#L275-L376) · [教练工具](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/services/ai/CoachTools.kt#L122-L140) | 已有模型多轮调用工具、返回结果和继续回答的流程。此处饮食与体重主要是历史查询，另有运动提案 | 让打字、语音转写和照片后的追问共享记账能力。实时语音可后加，减少对指定实时模型的依赖 |
| Fud AI [条码标签记忆](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/models/BarcodeLabelMemory.kt) · [累计能量](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/services/CumulativeEnergyBalance.kt) | 原版可在条码库缺失时回查已有标签记录，删除关联记录可能失去记忆。累计能量已有逐日相减和公斤折算 | 个人已确认的规格单独保存，优先于通用库。增加按斤展示和完整性判定 |
| Fud AI [电脑操作分发](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/services/computerlink/ComputerLinkActions.kt#L100-L156) · [连接生命周期](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/services/computerlink/ComputerLink.kt#L115-L140) | 电脑侧已有部分操作复用语音执行器，程序退到后台会停止监听 | 有跨入口复用的先例。要让手机助手切换页面后还能记账，需另建按需唤起的本机通道 |
| 轻食记 [标签识别](https://github.com/Cclicking/lightmemo/blob/v2.0.1/app/src/main/java/com/click/lightmemo/network/RecognitionPrompt.kt#L23-L27) · [营养数据库](https://github.com/Cclicking/lightmemo/blob/main/docs/nutrition-databases.md) · [MCP 文档](https://github.com/Cclicking/lightmemo/blob/v2.0.1/docs/mcp-service.md) | 区分每份、每 100 克和每 100 毫升。手机本地 Streamable HTTP 提供 `get_today_nutrition` 与 `record_food_from_text` | 不改源码即可优先尝试用 Operit 接它，验证手机上发现工具、查今日和发起录入。返回 `ready_for_review` 只代表待核对，不能说已入账 |

<a id="modes"></a>
## 6　手机自己跑，还是让电脑参与


**手机主运行**　手机执行对话工具、检查权限、保管账本和计算。模型通过用户指定的 HTTPS 接口推理。首版不部署本地模型或电脑转发服务。


| 方式 | 运行位置与边界 | 阶段 |
|---|---|---|
| 手机主运行 | Operit 和两个健康服务均在手机。断网后能看本机已存记录和未提交状态，不启用本地推理，不静默切供应商 | **首版** |
| 手机主导、电脑协助 | 手机仍掌握对话和授权，经用户自己的私网调用电脑端指定工具。电脑关机时只影响这些工具 | 保留 |
| 电脑主导、手机连接 | 在选定的常在线电脑运行智能体，手机负责输入、确认及设备操作。对手机保存的健康数据按需授权 | 保留 |

### 模型选择

对话和工具调用可先用同一模型。识图需要额外确认服务支持图片输入。候选包括提供兼容接口的通义千问、智谱 GLM、豆包、DeepSeek 等部署，能力以实际模型 ID 和网关为准。换服务后分别用中文查账、图片标签、工具参数、拒绝写入、超时五类样本验收。密钥在两个应用里单独配置。Android 组件使用系统密钥库保护凭据，不对外提供读取密钥的工具。

## 7　Root 前后应该怎么用

| 能力层 | 适用任务 | 边界 |
|---|---|---|
| 普通 Android 应用 | 聊天、相机、系统分享、通知、授权计步、数据库、蓝牙、健康平台、Wi-Fi 联机、桌面卡片 | 减脂日常流程优先在这一层完成。授权按功能申请，不需要给它整机控制权 |
| 无障碍或用户主动分享 | 缺正式接口时，用户打开指定页面，助手辅助读取可见字段或接收截图，给出待确认卡 | 页面变化、登录状态、弹窗、锁屏会导致失败。仅作为可关闭的补充，不能拿页面自动化保证后台同步 |
| Shizuku | 由已授权的安卓工具执行一部分系统操作，可先试无需 Root 的范围 | 官方说明 Android 11 以上可借无线调试在手机上启动，重启后通常需再启动。旧系统无 Root 的启动路径可能需要电脑。[Shizuku 使用指南](https://shizuku.rikka.app/guide/setup/) |
| 已 Root 的手机 | 单独的系统工具模块，按需要提供设备诊断、已批准的系统动作和自动化。Operit 已有 Root 通道，独立开发可参考 [libsu](https://github.com/topjohnwu/libsu) | Root 无法代替荣耀企业授权、用户同意、云端已有数据、手表协议或模型能力。安卓的 SELinux 仍会约束高权限进程。部分应用可能因设备完整性判断受到影响。[Android SELinux](https://source.android.com/docs/security/features/selinux) · [设备完整性判定](https://developer.android.com/google/play/integrity/verdicts) |

**拟采用的权限规则**　健康助手只看到健康操作。设备管理另设角色和工具列表，默认禁用高权限。模型只能提出已定义的操作，手机检查参数和对象，敏感动作展示影响范围后再执行。普通食物照片、网页、第三方工具返回的文字不能直接触发设备操作。保留脱敏日志、停用开关和授权撤回。v0.1.0 不需要 Root。

**提醒与后台**　定时计算、漏记检查和同步交给系统调度。只有明确需要时才运行前台服务。不靠常驻大模型、全天录音或屏幕轮询维持助手。Android 会限制后台拉起服务与摄像头、麦克风使用，周期工作最低间隔 15 分钟且会受系统调度影响。准点要求高时单独评估闹钟权限及厂商省电策略。[后台服务限制](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start) · [周期任务](https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started/define-work) · [定时提醒](https://developer.android.com/develop/background-work/services/alarms)

<a id="honor"></a>
## 8　荣耀数据怎么进来

先分清两个目标。**日常不打开荣耀**可以把它留在后台负责配对和同步。**完全卸载荣耀**则要分别解决手机计步、手表数据、秤数据和历史导入。两条路都保留。以下均指荣耀 HONOR，不能用华为 Health Kit 的能力替代核实。

### 8.1　具备企业资质、应用审核通过、数据权限和用户授权时

| 官方路径 | 能获取什么 | 条件齐备后依然要核查的事 |
|---|---|---|
| [安卓客户端 Health Kit](https://developer.honor.com/cn/docs/11005/guides/introduction) · [设备条件](https://developer.honor.com/cn/docs/11005/guides/support-devices) | 手机就地调用 SDK，查询历史和统计，部分数据支持订阅。[步数统计](https://developer.honor.com/cn/docs/11005/guides/data-type/android/daily-statistics-data/sample-steps-statistic) 明确有查询和订阅能力 | 官方要求安装匹配版本的荣耀运动健康。先完成账号登录和授权。需验证后台同步、重启、授权过期、手环离线再连，以及不进入荣耀前台时数据是否持续更新 |
| [Web 授权](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-permission) · [每日统计](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-statisticdata) | 服务端按用户授权读取日总步数、距离、卡路里、中高强度时长等。官方统计窗口为 7 天，含当天 | 需维护接入服务和凭据。若由常在线服务承载，个人电脑可以关机。云端必须已有数据，接口本身无法代替手表配对或采集 |
| [采样查询](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-sampleData) · [体重](https://developer.honor.com/cn/docs/11005/guides/data-type/web/sample-data/sample-weight) · [身高](https://developer.honor.com/cn/docs/11005/guides/data-type/web/sample-data/sample-height) | Web 采样注明历史 180 天，每次最多取 7 天。体重详情可有 `weightKilo`、`bodyFatRate`、`bmiAverage`，另有身高 | 体重详情字段可选。无体脂返回时保留缺失，不作零值。BMI 可以由自己的同期身高和体重计算 |
| [运动记录](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-sports-record) · [运动订阅](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/order-sport-record) | 训练类型、起止时间、距离、步数和消耗等随授权与记录变化。Web 运动历史 90 天，每次最多取 7 天，可用记录通知触发拉取 | 推送不是每一步的实时流。通知延迟或重复时按记录标识更新。未申请的心率、轨迹等不纳入第一版 |

**消耗字段是第一个数据风险。** 荣耀把[分钟卡路里](https://developer.honor.com/cn/docs/11005/guides/data-type/android/daily-activity-data/sample-calories)描述为包含基础代谢，部分穿戴设备界面却展示[活动消耗](https://www.honor.com/cn/support/content/zh-cn15838132/)。日统计的总量、分钟序列和表盘活动环不得默认是同一个值。拿一个安静时段和一次明确运动作对照，查单位、覆盖时间、日累计和静息分量。没弄清前显示原始值，停止自动叠加。

**接入优先级**　语音和文字报数先做通。能取得正规授权时优先增加安卓 SDK，后续跨端需要再启用 Web。接入受限时保留手报，日常使用不依赖它。[申请条件](https://developer.honor.com/cn/docs/11005/guides/permission-apply) · [权限表](https://developer.honor.com/cn/docs/11005/guides/scope) · [同步设置](https://www.honor.com/cn/support/content/zh-cn15835428/)

### 8.2　个人自用或希望完全卸载荣耀时

| 路径 | 可以替代什么 | 主要阻碍与实际处理 |
|---|---|---|
| 手机内置计步传感器 | 直接在助手里显示手机步数，无需企业资格和 Root | [Android 计步传感器](https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion) 返回重启以来激活期间的累计值。处理授权、传感器缺失、跨日、重启和漏带手机。它不能补回手表单独记录的时段 |
| Health Connect | 设备可用且有授权数据时，读取步数、活动或总消耗、训练、体重体脂等。Fud AI [已有读取实现](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/services/health/HealthConnectManager.kt) | [平台要求](https://developer.android.com/health-and-fitness/health-connect/availability) 包括 Google Play 服务。部分系统可[原生计步](https://developer.android.com/health-and-fitness/health-connect/features/native-tracking)。先实测当前手机是否可用，再按数据类型检查荣耀是否真的写入。能授权不代表有记录 |
| [Gadgetbridge](https://github.com/Freeyourgadget/Gadgetbridge/blob/master/CHANGELOG.md) 直连可穿戴设备 | 对已适配型号，有机会取代厂商配套应用 | 项目历史记录有部分荣耀手环，Honor Band 7 曾标为实验支持。须按准确型号、区域、固件和每项指标核对，不能向新款外推。还要验证导出或向助手传递数据的路径 |
| [openScale 支持表](https://github.com/oliexdev/openScale/wiki/Supported-scales-in-openScale) 或 Fud AI 蓝牙秤 | 适配成功的体脂秤可直接取得部分测量值 | openScale 列有 HONOR Scale 2 和 CH100S，前者有额外通信配置条件。能连接、能收到体重、能收到可比的体脂是三项不同验证。使用前需核对设备具体型号 |
| 口述、系统分享或截图 | 手动报体重体脂、运动和全天消耗，或选图识别，一次确认多项数值 | 口述不依赖荣耀。截取荣耀页面仍要偶尔进入它，适合临时补录。截图要分辨日期、累计值和活动或总消耗。同一张图二次分享不重复记账 |

个人开发者直接申请荣耀 Health Kit 受[企业资格要求](https://developer.honor.com/cn/docs/11005/guides/permission-apply)限制。本轮未确认所有荣耀机型都能把相关数据写入 Health Connect，也未确认存在覆盖上述字段的通用个人导出文件。只有在真实设备数据连续、历史已保留、必要功能可替代后才评估卸载。验证阶段不解绑、不清数据。


## 9　已经落地的接口和下一步设计

**主入口加健康组件。** Operit 负责聊天与工具调用，轻盈负责本机食物分析、日记、明细和图表。共享的是手机账本，两个界面各自保存聊天记录。

- **文字和工具**　Operit → [减脂插件](../modules/fatloss/src/tools.ts) → [Android ContentProvider](../modules/bridge/src/com/personal/bridge/HealthProvider.java) → [HealthCore](../modules/bridge/src/com/personal/bridge/HealthCore.java) → [FudLedger](../modules/bridge/src/com/personal/bridge/FudLedger.java)。插件负责传参和回执，手机账本负责保存、更新与撤销。
- **拍照和食物查询**　手机选取照片 → 用户的多模态服务 → [LightFood](../modules/bridge/src/com/personal/bridge/LightFood.java) 解析标签或按成分换算 → 展示草稿 → 核对 → 写一次日记。手动查食物直接进入[中式食物库](../modules/bridge/light/assets/chinese_foods.tsv)，可离线使用。中式配方估算按每 100 克成品中各食材的参考克数加权，见[原始配比](../modules/bridge/light/data/chinese_recipes.tsv)。包装标签、实吃量优先，近似食材与烹调用油均有误差。
- **演示和个人账本**　两本账分别保存日记、历史对话和草稿。应用使用同一份用户模型配置，Operit 读取当前选中的账本。两个入口之间切换时请先确认账本和日期。

### 手机端接口选择

- **已选安卓 ContentProvider。** 手机端只开放定义过的操作，核对调用者包名和 Operit 发布签名。插件与其他同宿主扩展共享身份，应只启用可信扩展。没有运行电脑转发服务或开放对外 HTTP 端口。
- **备选为本机 MCP。** 手机健康端只监听本机地址，按需启动，启用认证和停用开关。可用现成轻食记验证传输兼容性。这条路径便于接其他客户端，但要接受前台服务通知、进程回收、重启恢复和工具写入均需另验。若仍需用户频繁切换应用，就改在 Fud AI 内部直接调用，避免为跨应用连接长期保活。

### 后续模块契约

下表描述未来扩展和错误处理目标。当前接口以[插件注册表](../modules/fatloss/manifest.json)和[工具实现](../modules/fatloss/src/tools.ts)为准。

| 操作 | 输入与成功结果 | 发生问题时 |
|---|---|---|
| 查食物、建食物卡 | 品牌、别名、条码、照片和规格 → 候选、单位、营养来源、版本 | 两个同名规格先选一次。照片无法确认数字时允许补一个数，不重新填全部信息 |
| 预估一餐、确认入账 | 日期、餐次、食物版本、份量 → 分项估算或已写入的记录号和当天合计 | 「如果」「准备吃」只试算。优先判断是否实际吃过，再检查是否需本人确认。未知份量不能静默记成一份 |
| 修改、撤销 | 记录号及旧版本、改动项 → 更新后的账单和差额 | 多台设备同时改同一笔时显示冲突。上次请求超时先按请求编号回查，不能再追加一笔 |
| 记录身体、同步活动 | 时间、来源、数值、单位、覆盖时段 → 新测量或替换累计快照 | 同一天可多次测量。晨重趋势按固定规则选样。数据未到或已过期时给最后时间 |
| 查今日、试算晚餐、看趋势 | 指定日期与候选餐食 → 已摄入、消耗来源、估计区间、目标状态、可用天数 | 缺全天消耗或餐次不全时列出所缺信息，不强算「达标」 |
| 设置目标与提醒 | 用户选择的上下限、生效日期、提醒时段 → 变更预览和确认结果 | 模型无权悄悄改目标。跨天补记只回算对应日期，历史仍按当时的目标版本 |

**一条请求的完成条件**　「还是两颗卤蛋」匹配唯一且已确认的 630 kJ/100 g、每颗 50 克的包装规格，本机算出约 151 千卡，写入一次，返回记录号及最新合计，聊天和卡片刷新。网络重试带相同请求编号时返回同一笔。用户另说「又吃了两颗」是新事实，应新记一笔。若说「刚才其实是一颗」，更正关联记录并保留可撤销差异。统计页重新打开后仍须一致。

**给下一个个人模块留的能力**　例如以后加日程，只需要注册「查日程、预览提醒、确认设置」和自己的面板。它复用语音、模型和通知，每个模块自己保管数据、定义权限和确认规则。第一版不先做新的插件市场、通用数据库或多套智能体运行框架。

<a id="risks"></a>
## 10　阻碍登记与解决条件

「已知」有上游依据。「待验」需要样机、账号或实现验证。「待开发」属于本项目新增工作。优先级按是否影响每日使用排列。

| 项目 | 现状和影响 | 怎么处理，何时算解决 |
|---|---|---|
| 01　原版应用不能直接互调 | **核心路径已通**　使用适配过的轻食记与 Fud AI 代码，独立健康组件提供接口 | 已验证后台回读、冷启动、改量和撤销。尚未与两款原版应用的私人数据库直接同步 |
| 02　荣耀现有设备 | **部分核实**　已验证一台荣耀 70 的手动录入，手表和秤需按型号适配 | 按设备核对同步和断连补回，始终保留口述入口。日常流程不等待厂商接入 |
| 03　企业接入 | **已知**　具备企业条件后仍涉及应用审批、权限、用户授权、SDK 和云端同步。历史接口时间窗口各异 | 安卓 SDK 先只读步数、热量和测量。用标准授权流程，验证续期和撤权。需要服务器时再接 Web，按窗口补历史并去重 |
| 04　个人接入 | **已知 / 待验**　个人账号受限，Google 服务与荣耀数据写入情况未知。完全卸载可能丢失手表和秤的采集路径 | 分别验证手机计步、Health Connect 数据源、指定蓝牙设备。不具备条件时仍能口述和分享记录。能连接不等于各字段可用 |
| 05　消耗重复 | **待验**　活动环、含基础代谢的采样、训练记录和手机步数可能重叠 | 选同一日同一时间对照静息和运动阶段。总量与分项不重复加，应用要能解释选用哪条记录 |
| 06　称重和识图 | **待开发**　营养标签可能有两列，液体、净重、固形物和实吃量容易混用。外卖菜品的油量与配比未知 | 准备本人常吃的同规格样本，核对单位、食用量与来源。高误差先问一句，区间可修改。估算准确度与软件能否记账分别验收 |
| 07　不同模型能力 | **已知 / 待验**　支持文字的模型未必看图或会调工具。Fud AI 实时语音的供应商范围比文字入口小，[原版通义实时配置指向国际区域](https://github.com/apoorvdarshan/fud-ai/blob/android-v9.6.0/android/app/src/main/java/com/apoorvdarshan/calorietracker/services/voice/VoiceProviders.kt) | 用实际可用模型分别测中文、照片、结构化工具调用和超时。实时语音不可达时走按键转写。断网仅显示已保存记录和待提交状态 |
| 08　跨端与重试 | **已知 / 待开发**　原版电脑连接依赖手机前台。模型重试、网络超时和多端编辑可能产生重复账 | 手机成功回执决定状态，重试按同一请求编号返回。重连先拉最新版本。测试锁屏、切后台、电脑关机和同时改量 |
| 09　后台和续航 | **待验**　厂商省电、前台服务限制、模型推理负载影响提醒、同步和耗电 | 在实际手机测试熄屏、过夜、重启和低电量。记录实际触发时间、漏提醒与耗电。晚到时合并通知，已完成的提醒不再发 |
| 10　隐私和 Root | **待开发**　截图可能含其他隐私，模型供应商可能接收图片或摘要，电脑可能保留副本。高权限插件可能扩大可见范围 | 默认仅发送完成本次识别所需字段和裁剪后的照片。提供暂停联网和数据去向说明。停用高权限、断开电脑、撤销健康授权后仍可查本地账 |
| 11　升级与迁移 | **已知 / 待验**　不同版本许可、数据模型、签名、工具接口可能变化。第三方数据库与应用代码许可不同 | 固定采用的版本。只维护小范围接入代码。升级前验证个人库、测量、目标历史、记录编号和撤销链都能保留。导出默认排除密钥 |
| 12　目标与体重感知 | **待开发**　日缺口是估算，几天内秤重可能与静态折算方向不同。未记餐会严重高估缺口 | 展示覆盖率、估计范围和实际趋势。目标变更由本人确认。趋势长期偏离时先复核漏记和消耗口径，避免自动加大缺口 |


## 11　产品验收路线

下表是验收目标，当前实验覆盖范围见下一节。

| 顺序 | 要验证的动作 | 通过条件与后续选择 |
|---|---|---|
| 1　先看现成产品 | 电脑关机，Fud AI 依次试文字、语音、营养表、常吃复用、改量、体重和目标显示。另用 Operit 尝试发现轻食记的两个本机 MCP 工具 | 确定哪些能力原版够用，记录哪些动作会跳出对话。轻食记试验只证明工具联通，不用它代替完整写入验收 |
| 2　决定手机底座 | 用一个减脂工具包和一张今日卡，调用账本查常吃卤蛋、记两颗、改一颗、撤销。在账本前台、后台、系统回收进程后三种状态下重复 | 重开仍一致、不会多记、无需来回切应用才继续。若接口要求持续前台或权限过宽，回到 Fud AI 内部做同样操作，再选择通用助手的独立接口 |
| 3　核实真实设备 | 企业路线测 SDK 与已同步云端数据。个人路线测手机传感器、Health Connect、手表或秤直连。分别记录正常、断连、跨日和撤权表现 | 每个字段均注明来源、单位、截止时间、误差和缺失原因。收到 10000 步后重放早前 8200 步总量不得回退，来源正式下调为 9900 步则应生效 |
| 4　核实计算与估算 | 用标签样例核对千焦、千卡、每份、每 100 毫升、半盒和剩余量。称重餐用有可比参考值的样本。无参考值的菜仅测拆分与追问 | 630 kJ/100 g、两颗共 100 克显示约 151 千卡。2400、1500、300–500 的示例返回 400–600。漏餐不结算，估计范围跨目标只提示可能达标 |
| 5　核实协同与权限 | 可选连接电脑，读同一周、改一笔、断网重试、撤销配对。分别试禁用 Root、锁屏、手机断网 | 电脑下线不阻塞手机。未获授权的内容不交给电脑，超时不重复写，无网草稿与正式记录可分辨。允许的系统动作与健康账本互不越权 |
| 6　日常试用 | 连续 7 天观察实际记账耗时、每餐追问次数、重复笔数、数据新鲜度、提醒命中、耗电及两种体重趋势 | 由本人判断能否只用对话完成大多数日常操作，能否在晚餐前看懂余额和依据。识别效果、体重变化与软件可靠性分别评价 |


<a id="device-check"></a>

## 12　荣耀 70 开发版验收与公开版边界

开发版曾在荣耀 70、MagicOS 8、Android 14 上使用普通应用权限，搭配官方 Operit v1.12.2 和兼容的云模型。测试数据为虚构记录。

| 步骤 | 开发版实测 |
|---|---|
| 调相机和识图 | 相机成功打开后取消。另从相册选择测试包装，读到 630 kJ/100 g，实吃 100 g，草稿约 151 千卡，确认后可跨应用回读。未拍现场食品 |
| 改量和撤销 | 午餐 620 克、830 千卡改半份，得到 310 克、415 千卡。另把一笔早餐由 519 改成 400 再撤销，日摄入从 1230 恢复到 1349 |
| 两个面板 | 早餐 519、午餐 830、卤蛋 151，合计 1500。全天预计消耗 2400，目标缺口 300–500，剩余 400–600。七日统计的空白日没有补零 |
| 手机主运行 | 关闭电脑侧控制会话后触发手机上的延时操作。手机使用 Wi-Fi，未使用 ADB 端口转发。晚餐试算 500，预计缺口 400，账本不变。USB 线仍连接，尚未验证物理拔线场景 |
| 重启和恢复 | 同签名升级、重新启动宿主后可再次读取已记三笔。通用语音识别服务的可用性取决于设备，可用输入法听写 |

**v0.1.0 公开版的变化**　模型地址、模型 ID、密钥改为由使用者填写。中式食物索引换用可公开的样品、主食参考值与自建配方，并增加本机查询入口。以上真机记录来自改动前的开发版。公开版的构建、签名、计算与查询测试不覆盖新 APK 在每部手机上的调用结果。建议在演示账本重复上表，另测网络关闭、拒绝授权、切换账本、换模型和物理拔线。
