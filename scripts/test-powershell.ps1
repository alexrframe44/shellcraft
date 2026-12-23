$ErrorActionPreference = 'Stop'

Write-Host "Running ShellCraft real Windows PowerShell smoke tests..."
$tempRoot = Join-Path $env:TEMP ("shellcraft-smoke-" + [guid]::NewGuid().ToString("N"))
$inbox = Join-Path $tempRoot "Inbox With Spaces"
$sorted = Join-Path $tempRoot "Sorted Photos"

try {
    New-Item -ItemType Directory -Path $inbox -Force | Out-Null
    New-Item -ItemType Directory -Path $sorted -Force | Out-Null
    Set-Content -Path (Join-Path $inbox "photo1.jpg") -Value "demo1"
    Set-Content -Path (Join-Path $inbox "photo2.jpg") -Value "demo2"

    # 1. Verify -WhatIf does not move files
    Get-ChildItem -Path $inbox -Filter '*.jpg' -File | Move-Item -Destination $sorted -WhatIf
    if ((Get-ChildItem -Path $inbox -Filter '*.jpg').Count -ne 2) {
        throw "Dry-run unexpectedly moved files!"
    }

    # 2. Verify real move works on paths with spaces
    Get-ChildItem -Path $inbox -Filter '*.jpg' -File | Move-Item -Destination $sorted
    if ((Get-ChildItem -Path $sorted -Filter '*.jpg').Count -ne 2) {
        throw "Move-Item failed to move expected .jpg files!"
    }

    # 3. Verify read-only disk & service inspection commands work cleanly
    Get-PSDrive -PSProvider FileSystem | Out-Null
    Get-Service | Select-Object -First 3 | Out-Null

    Write-Host "All ShellCraft PowerShell smoke tests passed."
} finally {
    if (Test-Path $tempRoot) {
        Remove-Item -Path $tempRoot -Recurse -Force
    }
}
