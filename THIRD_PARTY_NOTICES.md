# 第三方代码、食物数据和构建工具

[项目源码与构建脚本](https://github.com/WOO-woo-Waf/mobile-personal-agent/tree/v0.1.0)按 [GNU AGPL v3](LICENSE) 提供。对外部依赖和开放数据保留以下来源与声明。

| 上游 | 本版使用的内容 | 许可及来源 |
|---|---|---|
| [轻食记 LightMemo v2.0.1](https://github.com/Cclicking/lightmemo/tree/0af7fa51bb30ffeb02dbd9fa2c9221e96327b7df) | 修改识图提示，移植部分解析和计量逻辑，使用两个公开数据子表生成中文索引 | Copyright © 2026 Clicking and contributors，[AGPL-3.0-only](modules/bridge/light/assets/AGPL-3.0.txt)，[改动及数据声明](modules/bridge/light/assets/LIGHTMEMO-NOTICE.txt) |
| [Fud AI Android v9.6.0](https://github.com/apoorvdarshan/fud-ai/tree/d47278a0f9cf2d291df88b8e3a11dc0b0d1f7986) | 调整累计能量计算及宿主类型，适配部分日记字段 | Copyright © 2026 Apoorv Darshan，[MIT 全文](modules/bridge/assets/licenses/Fud-AI-MIT.txt)，[适配范围](modules/bridge/fud/FUD_AI_NOTICE.txt) |
| [Operit v1.12.2](https://github.com/AAswordman/Operit/tree/dbf71916fae9750cfdc9f9a774f5a0fee56633fb) | 参考侧栏记账本及桌面组件示例的注册方式，插件使用其类型声明和打包工具。宿主另行安装 | [该版本 LGPL v3](modules/fatloss/LICENSE.operit)，[示例与类型定义](https://github.com/AAswordman/Operit/tree/v1.12.2/examples) |
| [Kotlin 2.2.20](https://github.com/JetBrains/kotlin/tree/v2.2.20) | APK 包含 Kotlin 运行库 | [Apache 2.0](modules/bridge/assets/licenses/Apache-2.0.txt) 和 [NOTICE](modules/bridge/assets/licenses/Kotlin-NOTICE.txt) |

## 中式食物索引

衛生福利部食品藥物管理署 2026 [食品營養成分資料集](https://data.gov.tw/dataset/8543)（2026-10-05 快照）

此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。

[政府資料開放授權條款第 1 版](https://data.gov.tw/license)

原始数据由轻食记按整合编号合并，选取每 100 克热量、蛋白质、碳水和脂肪齐全的样品。本项目用 OpenCC 转换简体名称，补充常用叫法，剔除歧义别名。原始机构不为本项目的估算背书。可从[官方 CSV 入口](https://data.fda.gov.tw/data/opendata/export/20/csv)取得现行数据，版本可能更新。

- `tfda:` 为上述食品样品。`gz:` 为[广州市健康科普信息平台](https://kepu.wjw.gz.gov.cn/home/jktt/content/mpost_4568.html)列出的熟米饭及馒头能量参考，其他营养字段留空。
- `recipe:` 是本项目拟定的中式配方。`ingredient:` 是单项食材参考。使用 [USDA FoodData Central SR Legacy 2018-04](https://fdc.nal.usda.gov/download-datasets/) 的每百克值，源数据按 [CC0 公开](https://fdc.nal.usda.gov/api-guide/)。[配方](modules/bridge/light/data/chinese_recipes.tsv)每个成分写作 `FDC编号:克数`，按成品 100 克加权。配料替代、吸水与用油使估算有误差。没有实测具体餐馆或品牌。
- [上游数据声明](https://github.com/Cclicking/lightmemo/blob/v2.0.1/docs/THIRD-PARTY-NOTICES.md)中另有只供个人学习研究的中国成分数据。该表及混合来源的名称变体均未随仓库或 APK 分发。
- [生成脚本](modules/bridge/light/generate_foods.py)只读固定版本的两个公开数据文件。构建 APK 使用提交的中文索引。程序内的「设置 → 中式食物库来源与授权」也可离线查看声明。
