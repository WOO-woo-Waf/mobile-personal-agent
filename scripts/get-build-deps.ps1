param(
    [string]$OperitDirectory = (Join-Path $PSScriptRoot '..\vendor\operit'),
    [string]$R8Directory = (Join-Path $PSScriptRoot '..\artifacts\work\android\r8-8.10.21')
)

$ErrorActionPreference = 'Stop'
$operit = [System.IO.Path]::GetFullPath($OperitDirectory)
$r8Dir = [System.IO.Path]::GetFullPath($R8Directory)
$operitUrl = 'https://github.com/AAswordman/Operit.git'
$r8Url = 'https://dl.google.com/dl/android/maven2/com/android/tools/r8/8.10.21/r8-8.10.21.jar'

if (-not (Test-Path -LiteralPath (Join-Path $operit 'tools\toolpkg\debug_toolpkg.py'))) {
    if (Test-Path -LiteralPath $operit) {
        throw "Operit target already exists but is incomplete: $operit"
    }
    $parent = Split-Path -Parent $operit
    New-Item -ItemType Directory -Force -Path $parent | Out-Null
    git clone --branch v1.12.2 --filter=blob:none --sparse $operitUrl $operit
    if ($LASTEXITCODE -ne 0) { throw "Operit clone failed ($LASTEXITCODE)" }
    git -C $operit sparse-checkout set examples/types tools/toolpkg
    if ($LASTEXITCODE -ne 0) { throw "Operit sparse checkout failed ($LASTEXITCODE)" }
}

if (-not (Test-Path -LiteralPath (Join-Path $operit 'examples\types\toolpkg.d.ts'))) {
    throw "Expected Operit v1.12.2 ToolPkg declarations are missing: $operit"
}
if (-not (Test-Path -LiteralPath (Join-Path $operit 'tools\toolpkg\debug_toolpkg.py'))) {
    throw "Expected upstream ToolPkg packager is missing: $operit"
}

$revision = git -C $operit rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or $revision -ne 'dbf71916fae9750cfdc9f9a774f5a0fee56633fb') {
    throw 'The existing Operit checkout must match the v1.12.2 revision.'
}

$r8Jar = Join-Path $r8Dir 'r8-8.10.21.jar'
if (-not (Test-Path -LiteralPath $r8Jar -PathType Leaf)) {
    New-Item -ItemType Directory -Force -Path $r8Dir | Out-Null
    Invoke-WebRequest -Uri $r8Url -OutFile $r8Jar
}
if ((Get-FileHash -LiteralPath $r8Jar -Algorithm SHA256).Hash -ne 'BBDF3F6431AF895D72A5F4BED6FBDDE2B43241EC98B36992C554CE4A6DD7892B') {
    throw 'Unexpected R8 jar digest.'
}
Write-Output "Operit: $operit (v1.12.2 sparse checkout)"
Write-Output "R8: $r8Jar"
