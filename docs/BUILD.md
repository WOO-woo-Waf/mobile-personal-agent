# 外部构建

本文面向 Windows PowerShell 下的干净检出。构建产物写入 `artifacts/work` 和 `artifacts/deliverables`，这些目录由 `.gitignore` 排除。无需访问本机私有签名材料。

## 工具

- JDK 21（需要 `java`、`javac`、`jar`、`keytool`）。
- Android SDK Platform 35（含 `platforms/android-35/android.jar`）和 Build Tools 35.0.0（`aapt2`、`d8`、`zipalign`、`apksigner`）。
- Kotlin/JVM 编译器 2.2.20。
- Node.js、TypeScript 5.9.3、Python 3.10+。
- Git 用于获取固定版本的 Operit 依赖。

`JDK_HOME`（或 `JDK`）指向 JDK 根目录。SDK 可设 `ANDROID_SDK_ROOT`、`ANDROID_HOME` 或 `SDK`。Kotlin 可设 `KOTLINC_HOME`，或将 `KOTLINC` 设为编译器入口文件的完整路径。插件编译器可用 `TSC` 指向 `tsc` 入口。`OPERIT_ROOT` 可指定上游检出目录。默认路径沿用项目既有的 `artifacts/work` 布局。配置示例：

```powershell
$env:JDK_HOME = 'C:\Dev\jdk-21'
$env:ANDROID_SDK_ROOT = 'C:\Dev\Android\Sdk'
$env:KOTLINC_HOME = 'C:\Dev\kotlin-2.2.20'
$env:TSC = 'C:\Dev\node_modules\typescript\bin\tsc'
```

## 固定依赖

项目插件类型和打包逻辑取自 Operit 上游 `v1.12.2`：`examples/types` 与 `tools/toolpkg`。在仓库根目录运行可选脚本：

```powershell
./scripts/get-build-deps.ps1
```

脚本对 Operit 使用固定 tag 的 sparse clone，仅检出上述两个目录。另从 Google Maven 获取 `com.android.tools:r8:8.10.21`。也可以手动准备这些目录，或将 Operit 目录设为 `OPERIT_ROOT`，并将 R8 jar 路径设为 `R8_JAR`。脚本不会覆盖已存在但不完整的 Operit 目录。SDK Platform 35、Build Tools 35.0.0、JDK 和 Kotlin 需按各自官方分发渠道安装。

## 构建与测试

先完成下文的本地签名配置。插件可独立构建，无需签名材料。建议在项目根目录执行下列命令。

```powershell
npm install --prefix artifacts/work/toolchain --no-save typescript@5.9.3
python modules/bridge/build.py --check-toolchain
python modules/bridge/build.py
python modules/fatloss/build.py
node modules/fatloss/check.cjs
node --check modules/bridge/assets/app.js
```

APK 输出为 `artifacts/deliverables/health-bridge.apk`，ToolPkg 输出为 `artifacts/deliverables/meal-preview.toolpkg`。插件构建会编译 TypeScript 并打包。`check.cjs` 使用 Node.js 对编译产物运行现有逻辑检查。先运行插件构建再运行该检查。

APK 中会排除文件名恰为 `china_food_composition.tsv.gz` 或 `food_name_variants.txt` 的资源。其它资源名不受此规则影响。构建结束前还会核对 APK ZIP 条目，发现这两个文件名就失败。

## 本地 APK 签名

APK 需要本地签名才能安装。开发者可创建仅供个人测试的自签名密钥。不要提交或分享 keystore 与口令。PowerShell 示例使用环境变量传递口令，构建过程本身不会打印它们：

```powershell
$env:BRIDGE_KEYSTORE = Join-Path $PWD 'artifacts/work/android/local-bridge.keystore'
$env:BRIDGE_KEY_ALIAS = 'bridge'
$localSecret = Read-Host '输入本地密钥库口令' -AsSecureString
$env:BRIDGE_KEYSTORE_PASSWORD = [System.Net.NetworkCredential]::new('', $localSecret).Password
$env:BRIDGE_KEY_PASSWORD = $env:BRIDGE_KEYSTORE_PASSWORD
New-Item -ItemType Directory -Force (Split-Path $env:BRIDGE_KEYSTORE) | Out-Null
& "$env:JDK_HOME/bin/keytool.exe" -genkeypair -keystore $env:BRIDGE_KEYSTORE -alias $env:BRIDGE_KEY_ALIAS -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Local Development, O=Personal Agent, C=CN' '-storepass:env' BRIDGE_KEYSTORE_PASSWORD '-keypass:env' BRIDGE_KEY_PASSWORD
python modules/bridge/build.py
# 当本次构建全部完成后，再清除进程内的签名口令
Remove-Item Env:BRIDGE_KEYSTORE_PASSWORD, Env:BRIDGE_KEY_PASSWORD
```

自签名 APK 的更新身份只对持有同一密钥的人兼容。此示例适合本地安装验证。若未设置 `BRIDGE_KEYSTORE`，构建器沿用项目工作目录中的默认签名文件位置。若未提供口令，构建器会在签名前明确报错。

## 中式食物库回归

索引已经包含在项目内。可使用 JDK 直接运行 Android 应用所用的同一份查询代码，检查全表别名、能量和品牌误匹配。

```powershell
& "$env:JDK_HOME/bin/javac.exe" --release 11 -encoding UTF-8 -d artifacts/work/food-test modules/bridge/src/com/personal/bridge/ChineseFoodTable.java modules/bridge/tests/ChineseFoodTableTest.java
& "$env:JDK_HOME/bin/java.exe" -cp artifacts/work/food-test com.personal.bridge.ChineseFoodTableTest modules/bridge/light/assets/chinese_foods.tsv
```

只有修改食谱或映射表时才需重新生成。生成器固定上游版本，仅读取其中的 TFDA 和 USDA 两份公开数据。在独立 Python 环境下运行以下命令。若已检出相应标签，请跳过 clone。

```powershell
git clone --depth 1 --branch v2.0.1 --filter=blob:none --no-checkout https://github.com/Cclicking/lightmemo.git vendor/lightmemo
python -m pip install opencc-python-reimplemented==0.1.7
python modules/bridge/light/generate_foods.py
```

检查新索引差异，重跑上面的 Java 检查后再编译 APK。数据许可、参考值来源和配方字段见[第三方说明](../THIRD_PARTY_NOTICES.md)。
