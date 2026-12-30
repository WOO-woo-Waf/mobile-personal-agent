#!/usr/bin/env python3
"""Build the standalone, non-root Personal Bridge Android APK."""

from __future__ import annotations

import argparse
import os
import shutil
import struct
import subprocess
import sys
import zipfile
import zlib
from pathlib import Path


MODULE = Path(__file__).resolve().parent
PROJECT = MODULE.parents[1]
ANDROID_WORK = PROJECT / "artifacts" / "work" / "android"
BUILD = PROJECT / "artifacts" / "work" / "bridge-build"
OUTPUT = PROJECT / "artifacts" / "deliverables" / "health-bridge.apk"
PACKAGE = "com.personal.bridge"
MIN_API = "29"
PUBLIC_APK_EXCLUSIONS = {"china_food_composition.tsv.gz", "food_name_variants.txt"}


def fail(message: str) -> "NoReturn":
    raise SystemExit(f"bridge build: {message}")


def first_file(candidates: list[Path]) -> Path | None:
    return next((path for path in candidates if path.is_file()), None)


def configured_path(name: str, default: Path) -> Path:
    value = os.environ.get(name)
    return Path(value).expanduser().resolve() if value else default.resolve()


def locate_tool(name: str, build_tools: Path) -> Path | None:
    suffixes = (".bat", ".exe", "") if os.name == "nt" else ("", ".sh")
    return first_file([build_tools / f"{name}{suffix}" for suffix in suffixes])


def toolchain() -> dict[str, Path]:
    sdk_home = os.environ.get("ANDROID_HOME") or os.environ.get("SDK") or str(ANDROID_WORK / "sdk")
    sdk = configured_path("ANDROID_SDK_ROOT", Path(sdk_home))
    jdk = configured_path("JDK_HOME", Path(os.environ.get("JDK") or ANDROID_WORK / "jdk"))
    kotlin_root = configured_path("KOTLINC_HOME", ANDROID_WORK / "kotlinc")

    java = first_file([jdk / "bin" / "java.exe", jdk / "bin" / "java"])
    javac = first_file([jdk / "bin" / "javac.exe", jdk / "bin" / "javac"])
    jar = first_file([jdk / "bin" / "jar.exe", jdk / "bin" / "jar"])
    kotlinc = Path(os.environ["KOTLINC"]).expanduser().resolve() if os.environ.get("KOTLINC") else first_file(
        [
            kotlin_root / "bin" / "kotlinc.bat",
            kotlin_root / "bin" / "kotlinc",
            kotlin_root / "kotlinc" / "bin" / "kotlinc.bat",
            kotlin_root / "kotlinc" / "bin" / "kotlinc",
        ]
    )
    platforms = sdk / "platforms"
    android_jar = first_file(
        [platform / "android.jar" for platform in sorted(platforms.glob("android-*"), reverse=True)]
    )

    build_tools_dirs = sorted(
        (path for path in (sdk / "build-tools").glob("*") if path.is_dir()),
        reverse=True,
    )
    required = ("aapt2", "d8", "zipalign", "apksigner")
    build_tools = next(
        (
            directory
            for directory in build_tools_dirs
            if all(locate_tool(name, directory) for name in required)
        ),
        None,
    )
    missing = [
        label
        for label, path in (
            ("JDK java", java),
            ("JDK javac", javac),
            ("JDK jar", jar),
            ("Kotlin compiler", kotlinc),
            ("Android platform android.jar", android_jar),
            ("complete Android build-tools (aapt2, d8, zipalign, apksigner)", build_tools),
        )
        if path is None
    ]
    if missing:
        fail("toolchain incomplete: " + ", ".join(missing))

    assert java and javac and jar and kotlinc and android_jar and build_tools
    r8_jar = first_file(
        [
            Path(os.environ["R8_JAR"]).expanduser().resolve() if os.environ.get("R8_JAR") else ANDROID_WORK / "r8-8.10.21" / "r8-8.10.21.jar",
            ANDROID_WORK / "r8" / "r8.jar",
        ]
    )
    return {
        "java": java,
        "javac": javac,
        "jar": jar,
        "kotlinc": kotlinc,
        "android_jar": android_jar,
        "aapt2": locate_tool("aapt2", build_tools),
        "d8": locate_tool("d8", build_tools),
        "r8_jar": r8_jar,
        "zipalign": locate_tool("zipalign", build_tools),
        "apksigner": locate_tool("apksigner", build_tools),
    }  # type: ignore[dict-item]


def run(command: list[str], *, cwd: Path | None = None) -> None:
    env = os.environ.copy()
    jdk_home = configured_path("JDK_HOME", Path(os.environ.get("JDK") or ANDROID_WORK / "jdk"))
    env["JAVA_HOME"] = str(jdk_home)
    env["PATH"] = str(jdk_home / "bin") + os.pathsep + env.get("PATH", "")
    subprocess.run(command, cwd=cwd, env=env, check=True)


def merge_assets(destination: Path) -> None:
    sources = (MODULE / "assets", MODULE / "light" / "assets")
    destination.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(MODULE / "fud" / "FUD_AI_NOTICE.txt", destination / "FUD_AI_NOTICE.txt")
    seen: dict[str, bytes] = {}
    for source in sources:
        if not source.is_dir():
            continue
        for path in sorted(source.rglob("*")):
            if not path.is_file():
                continue
            # Public builds omit these two large data assets by exact filename.
            if path.name in PUBLIC_APK_EXCLUSIONS:
                continue
            relative = path.relative_to(source).as_posix()
            if source == MODULE / "light" / "assets":
                relative = "light/" + relative
            data = path.read_bytes()
            if relative in seen and seen[relative] != data:
                fail(f"asset collision with different contents: {relative}")
            seen[relative] = data
    for relative, data in seen.items():
        path = destination.joinpath(*relative.split("/"))
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def read_zip_entry(source: zipfile.ZipFile, entry: zipfile.ZipInfo) -> bytes:
    """Read by central-directory offsets, tolerating Windows aapt2 name drift."""
    stream = source.fp
    if stream is None:
        fail("ZIP source is closed")
    stream.seek(entry.header_offset)
    header = stream.read(30)
    if len(header) != 30:
        fail(f"truncated ZIP local header: {entry.filename}")
    signature, _, _, _, _, _, _, _, _, name_size, extra_size = struct.unpack(
        "<IHHHHHIIIHH", header
    )
    if signature != 0x04034B50:
        fail(f"invalid ZIP local header: {entry.filename}")
    stream.seek(name_size + extra_size, os.SEEK_CUR)
    compressed = stream.read(entry.compress_size)
    if len(compressed) != entry.compress_size:
        fail(f"truncated ZIP entry: {entry.filename}")
    if entry.compress_type == zipfile.ZIP_STORED:
        data = compressed
    elif entry.compress_type == zipfile.ZIP_DEFLATED:
        try:
            data = zlib.decompress(compressed, -zlib.MAX_WBITS)
        except zlib.error as exc:
            fail(f"invalid deflate stream in {entry.filename}: {exc}")
    else:
        fail(f"unsupported ZIP compression method {entry.compress_type}: {entry.filename}")
    if len(data) != entry.file_size or (zlib.crc32(data) & 0xFFFFFFFF) != entry.CRC:
        fail(f"ZIP size or CRC mismatch: {entry.filename}")
    return data


def build() -> None:
    tools = toolchain()
    manifest = MODULE / "AndroidManifest.xml"
    if not manifest.is_file():
        fail(f"manifest not found: {manifest}")

    java_sources = sorted((MODULE / "src").rglob("*.java")) if (MODULE / "src").is_dir() else []
    kotlin_root = MODULE / "fud"
    kotlin_sources = sorted(kotlin_root.rglob("*.kt")) if kotlin_root.is_dir() else []
    if not java_sources and not kotlin_sources:
        fail("no Java or Kotlin sources found")

    if BUILD.resolve() != (PROJECT.resolve() / "artifacts" / "work" / "bridge-build"):
        fail("unexpected build directory")
    if BUILD.exists():
        shutil.rmtree(BUILD)
    BUILD.mkdir(parents=True)
    generated = BUILD / "generated"
    classes = BUILD / "classes"
    dex = BUILD / "dex"
    merged_assets = BUILD / "assets"
    for directory in (generated, classes, dex):
        directory.mkdir(parents=True)

    kotlin_jar = BUILD / "kotlin.jar"
    if kotlin_sources:
        run(
            [
                str(tools["kotlinc"]),
                *map(str, kotlin_sources),
                "-jvm-target",
                "11",
                "-include-runtime",
                "-d",
                str(kotlin_jar),
            ],
            cwd=PROJECT,
        )

    if java_sources:
        classpath = [str(tools["android_jar"])]
        if kotlin_sources:
            classpath.append(str(kotlin_jar))
        run(
            [
                str(tools["javac"]),
                "--release",
                "11",
                "-encoding",
                "UTF-8",
                "-classpath",
                os.pathsep.join(classpath),
                "-d",
                str(classes),
                *map(str, java_sources),
            ],
            cwd=PROJECT,
        )

    java_jar = BUILD / "bridge-classes.jar"
    run([str(tools["jar"]), "cf", str(java_jar), "-C", str(classes), "."], cwd=PROJECT)
    d8_inputs = [str(java_jar)]
    if kotlin_sources:
        d8_inputs.append(str(kotlin_jar))
    d8_command = (
        [str(tools["java"]), "-cp", str(tools["r8_jar"]), "com.android.tools.r8.D8"]
        if tools["r8_jar"]
        else [str(tools["d8"])]
    )
    run(
        [
            *d8_command,
            "--release",
            "--min-api",
            MIN_API,
            "--lib",
            str(tools["android_jar"]),
            "--output",
            str(dex),
            *d8_inputs,
        ],
        cwd=PROJECT,
    )

    resources = MODULE / "res"
    compiled_resources = BUILD / "compiled-resources.zip"
    if resources.is_dir() and any(resources.iterdir()):
        run(
            [str(tools["aapt2"]), "compile", "--dir", str(resources), "-o", str(compiled_resources)],
            cwd=PROJECT,
        )

    merge_assets(merged_assets)
    unsigned = BUILD / "bridge-unsigned.apk"
    link = [
        str(tools["aapt2"]),
        "link",
        "-I",
        str(tools["android_jar"]),
        "--manifest",
        str(manifest),
        "--rename-manifest-package",
        PACKAGE,
        "--java",
        str(generated),
        "--min-sdk-version",
        MIN_API,
        "-o",
        str(unsigned),
    ]
    if compiled_resources.is_file():
        link.extend(["-R", str(compiled_resources)])
    if any(merged_assets.iterdir()):
        link.extend(["-A", str(merged_assets)])
    run(link, cwd=PROJECT)

    with_dex = BUILD / "bridge-with-dex.apk"
    with zipfile.ZipFile(unsigned, "r") as source_apk, zipfile.ZipFile(
        with_dex, "w", compression=zipfile.ZIP_DEFLATED, allowZip64=True
    ) as apk:
        for entry in source_apk.infolist():
            clean_entry = zipfile.ZipInfo(entry.filename, entry.date_time)
            clean_entry.compress_type = entry.compress_type
            clean_entry.create_system = entry.create_system
            clean_entry.external_attr = entry.external_attr
            clean_entry.internal_attr = entry.internal_attr
            clean_entry.comment = entry.comment
            apk.writestr(clean_entry, read_zip_entry(source_apk, entry))
        for path in sorted(dex.glob("classes*.dex")):
            apk.write(path, path.name)

    aligned = BUILD / "bridge-aligned.apk"
    run(
        [str(tools["zipalign"]), "-f", "-p", "4", str(with_dex), str(aligned)],
        cwd=PROJECT,
    )
    with zipfile.ZipFile(aligned) as apk:
        packaged_names = {Path(name).name for name in apk.namelist()}
    leaked = packaged_names & PUBLIC_APK_EXCLUSIONS
    if leaked:
        fail("public APK contains excluded data files: " + ", ".join(sorted(leaked)))

    keystore = configured_path("BRIDGE_KEYSTORE", ANDROID_WORK / "bridge-signing.keystore")
    if not keystore.is_file():
        fail(f"signing keystore not found: {keystore}; create a local self-signed key as described in docs/BUILD.md")
    keystore_password = os.environ.get("BRIDGE_KEYSTORE_PASSWORD")
    if not keystore_password:
        fail("BRIDGE_KEYSTORE_PASSWORD is not set")
    if not os.environ.get("BRIDGE_KEY_ALIAS", "bridge"):
        fail("BRIDGE_KEY_ALIAS is empty")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    if not os.environ.get("BRIDGE_KEY_PASSWORD"):
        # The usual fixed project keystore uses the same password for both.
        os.environ["BRIDGE_KEY_PASSWORD"] = keystore_password
    run(
        [
            str(tools["apksigner"]),
            "sign",
            "--v4-signing-enabled",
            "false",
            "--out",
            str(OUTPUT),
            "--ks",
            str(keystore),
            "--ks-key-alias",
            os.environ.get("BRIDGE_KEY_ALIAS", "bridge"),
            "--ks-pass",
            "env:BRIDGE_KEYSTORE_PASSWORD",
            "--key-pass",
            "env:BRIDGE_KEY_PASSWORD",
            str(aligned),
        ],
        cwd=PROJECT,
    )
    run([str(tools["apksigner"]), "verify", "--verbose", str(OUTPUT)], cwd=PROJECT)
    print(f"Built {OUTPUT}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check-toolchain",
        action="store_true",
        help="check required compiler and Android SDK command paths without building an APK",
    )
    args = parser.parse_args()
    if args.check_toolchain:
        tools = toolchain()
        for name, path in tools.items():
            print(f"{name}: {path}")
        return 0
    build()
    return 0


if __name__ == "__main__":
    sys.exit(main())
