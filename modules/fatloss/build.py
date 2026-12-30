"""Build the Operit extension with the pinned compiler and upstream ToolPkg packager."""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WORK = ROOT / "artifacts" / "work"
PACKAGE = WORK / "fatloss"
OUT = ROOT / "artifacts" / "deliverables" / "meal-preview.toolpkg"
OPERIT = Path(os.environ.get("OPERIT_ROOT", ROOT / "vendor" / "operit")).expanduser().resolve()
sys.dont_write_bytecode = True
sys.path.insert(0, str(OPERIT / "tools" / "toolpkg"))
import debug_toolpkg as packager


def build():
    temp = WORK / "tmp"
    temp.mkdir(parents=True, exist_ok=True)
    tempfile.tempdir = str(temp)
    for key in ("TEMP", "TMP", "TMPDIR"):
        os.environ[key] = str(temp)
    compiler = Path(os.environ.get("TSC", WORK / "toolchain" / "node_modules" / "typescript" / "bin" / "tsc")).expanduser().resolve()
    if not compiler.is_file():
        raise RuntimeError(f"TypeScript compiler not found: {compiler} (set TSC to the tsc entry point)")
    if not (OPERIT / "examples" / "types" / "toolpkg.d.ts").is_file():
        raise RuntimeError(f"Operit v1.12.2 type declarations not found under {OPERIT}; see docs/BUILD.md")
    if not (OPERIT / "tools" / "toolpkg" / "debug_toolpkg.py").is_file():
        raise RuntimeError(f"Operit ToolPkg packager not found under {OPERIT}; see docs/BUILD.md")
    version = subprocess.check_output(["node", compiler, "--version"], text=True).strip()
    if version != "Version 5.9.3":
        raise RuntimeError(f"Unexpected TypeScript compiler: {version}")
    config = json.loads((HERE / "tsconfig.json").read_text(encoding="utf-8"))
    config["compilerOptions"]["rootDir"] = str((HERE / "src").resolve())
    config["compilerOptions"]["outDir"] = str((PACKAGE / "dist").resolve())
    config["compilerOptions"]["paths"] = {"@operit/*": [(OPERIT / "examples" / "types" / "*").as_posix()]}
    config["include"] = [(HERE / "src" / "**" / "*.ts").as_posix(), (OPERIT / "examples" / "types" / "**" / "*.d.ts").as_posix()]
    generated_config = temp / "fatloss-tsconfig.json"
    generated_config.write_text(json.dumps(config, ensure_ascii=False, indent=2), encoding="utf-8")
    subprocess.run(["node", compiler, "-p", generated_config], cwd=ROOT, check=True)
    shutil.copyfile(HERE / "manifest.json", PACKAGE / "manifest.json")
    source = packager.resolve_source(str(PACKAGE))
    expected = {"manifest.json", "dist/tools.js", "dist/main.js", "dist/panel.ui.js", "dist/budget.js"}
    if {p.relative_to(PACKAGE).as_posix() for p in packager.iter_folder_files(PACKAGE)} != expected:
        raise RuntimeError("Unexpected file in the runtime directory")
    with tempfile.TemporaryDirectory(dir=temp) as staging:
        tempfile.tempdir = staging
        archive = packager.build_temp_archive(source)
        if packager.load_manifest_from_archive(archive) != ("com.personal.fatloss", "dist/main.js"):
            raise RuntimeError("Unexpected ToolPkg identity")
        with zipfile.ZipFile(archive) as pkg:
            if pkg.testzip() or set(pkg.namelist()) != expected:
                raise RuntimeError("ToolPkg contents failed verification")
            script = pkg.read("dist/tools.js").decode()
            metadata = json.loads(re.search(r"/\*\s*METADATA\s*(.*?)\*/", script, re.S)[1])
            expected_tools = {"preview_budget", "preview_label", "today", "week", "log", "update", "undo", "activity", "body", "goal", "lookup", "open"}
            if {tool["name"] for tool in metadata["tools"]} != expected_tools:
                raise RuntimeError("Incorrect tool registration")
        OUT.parent.mkdir(parents=True, exist_ok=True)
        os.replace(archive, OUT)
    print("ToolPkg", json.loads((HERE / "manifest.json").read_text(encoding="utf-8"))["version"], "·", version, "·", source.package_id, "·", OUT)


if __name__ == "__main__":
    build()
